using System.Globalization;
using System.Text;
using System.Xml.Linq;

namespace DepoDolu.Collector;

/// <summary>
/// Fiyat kaynağı: EPDK'nın (Enerji Piyasası Düzenleme Kurumu) herkese açık XML web servisleri.
/// Kayıt ve anahtar gerektirmez. Firmaların EPDK'ya bildirdiği il fiyatlarından Petrol Ofisi'ninkiler alınır.
/// </summary>
public static class EpdkSource
{
    public const string SourceName = "EPDK (Petrol Ofisi fiyatları)";
    public const string SourceUrl = "https://www.epdk.gov.tr/Detay/Icerik/3-0-158/akaryak%C4%B1tfiyat";

    private const string Base = "https://lisansws.epdk.gov.tr/services/";
    private const string PetrolService = "bildirimPetrolAkaryakitFiyatlari";
    private const string LpgService = "bildirimLPGTarife";
    private const int PetrolQuery = 72, LpgQuery = 54;
    private const string Benzin = "Kurşunsuz Benzin 95 Oktan", Motorin = "Motorin";
    private const string PoBrand = "PO", PoLpgTitle = "PETROL OFİSİ ANONİM ŞİRKETİ";
    private const int MaxAgeDays = 7;
    private const int Parallel = 6;

    private static readonly string[] Plates =
    [
        "ADANA", "ADIYAMAN", "AFYON", "AGRI", "AMASYA", "ANKARA", "ANTALYA", "ARTVIN", "AYDIN", "BALIKESIR",
        "BILECIK", "BINGOL", "BITLIS", "BOLU", "BURDUR", "BURSA", "CANAKKALE", "CANKIRI", "CORUM", "DENIZLI",
        "DIYARBAKIR", "EDIRNE", "ELAZIG", "ERZINCAN", "ERZURUM", "ESKISEHIR", "GAZIANTEP", "GIRESUN", "GUMUSHANE", "HAKKARI",
        "HATAY", "ISPARTA", "MERSIN", "ISTANBUL", "IZMIR", "KARS", "KASTAMONU", "KAYSERI", "KIRKLARELI", "KIRSEHIR",
        "KOCAELI", "KONYA", "KUTAHYA", "MALATYA", "MANISA", "KAHRAMANMARAS", "MARDIN", "MUGLA", "MUS", "NEVSEHIR",
        "NIGDE", "ORDU", "RIZE", "SAKARYA", "SAMSUN", "SIIRT", "SINOP", "SIVAS", "TEKIRDAG", "TOKAT",
        "TRABZON", "TUNCELI", "SANLIURFA", "USAK", "VAN", "YOZGAT", "ZONGULDAK", "AKSARAY", "BAYBURT", "KARAMAN",
        "KIRIKKALE", "BATMAN", "SIRNAK", "BARTIN", "ARDAHAN", "IGDIR", "YALOVA", "KARABUK", "KILIS", "OSMANIYE", "DUZCE",
    ];

    /// <summary>EPDK il parametresi: plaka kodu; İstanbul için 341 (Anadolu) ve 342 (Avrupa).</summary>
    public static IReadOnlyList<(string Code, string City)> CityCodes { get; } = Plates
        .SelectMany((city, i) => city == "ISTANBUL"
            ? [("341", "ISTANBUL (ANADOLU)"), ("342", "ISTANBUL (AVRUPA)")]
            : new[] { ((i + 1).ToString(CultureInfo.InvariantCulture), city) })
        .ToList();

    public static async Task<IReadOnlyList<CityPrices>> FetchAsync(HttpClient http, DateOnly today, CancellationToken ct = default)
    {
        using var gate = new SemaphoreSlim(Parallel);
        var date = today.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
        var tasks = CityCodes.Select(async city =>
        {
            await gate.WaitAsync(ct);
            try
            {
                var petrol = await QueryAsync(http, PetrolService, PetrolQuery, [city.Code], ct);
                var lpg = await QueryAsync(http, LpgService, LpgQuery, [date, city.Code], ct);
                return ParseCity(city.City, petrol, lpg, today);
            }
            finally { gate.Release(); }
        });
        return await Task.WhenAll(tasks);
    }

    /// <summary>Bir ilin iki servis cevabından Petrol Ofisi fiyatlarını okur.</summary>
    public static CityPrices ParseCity(string cityKey, string petrolResponse, string lpgResponse, DateOnly today)
    {
        var (slug, name) = Cities.Resolve(cityKey);

        var petrol = Payload(petrolResponse).Descendants("PetrolPiyasasiIllereGoreAkaryakitFiyatlari")
            .Where(r => (string?)r.Element("FirmaMarkasi") == PoBrand)
            .ToList();

        decimal Liquid(string fuel)
        {
            var row = petrol.Where(r => (string?)r.Element("YakitTipi") == fuel)
                .OrderByDescending(r => (string?)r.Element("Tarih"), StringComparer.Ordinal)
                .FirstOrDefault() ?? throw new ParseException($"{name}: EPDK cevabında Petrol Ofisi {fuel} fiyatı yok.");

            var text = (string?)row.Element("Tarih") ?? "";
            if (text.Length < 10 || !DateOnly.TryParseExact(text[..10], "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var at)
                || today.DayNumber - at.DayNumber > MaxAgeDays)
                throw new ParseException($"{name}: EPDK'daki {fuel} fiyatı güncel değil ({text}).");
            return Price((string?)row.Element("Fiyat"), name);
        }

        var otogaz = Payload(lpgResponse).Descendants("Row")
            .FirstOrDefault(r => (string?)r.Element("c1") == "Otogaz" && (string?)r.Element("c2") == PoLpgTitle)
            ?? throw new ParseException($"{name}: EPDK cevabında Petrol Ofisi otogaz fiyatı yok.");

        return new CityPrices(slug, name, Liquid(Benzin), Liquid(Motorin), Price((string?)otogaz.Element("c3"), name));
    }

    private static decimal Price(string? text, string city) =>
        decimal.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out var value)
            ? Math.Round(value, 2, MidpointRounding.AwayFromZero)
            : throw new ParseException($"{city}: okunamayan fiyat '{text}'.");

    /// <summary>SOAP zarfının `return` alanı: sonuç XML'i ya doğrudan ya da metin olarak gelir.</summary>
    private static XElement Payload(string response)
    {
        try
        {
            var result = XDocument.Parse(response).Descendants("return").FirstOrDefault()
                ?? throw new ParseException("EPDK cevabında sonuç alanı yok.");
            return result.HasElements ? result : XElement.Parse(result.Value);
        }
        catch (System.Xml.XmlException e)
        {
            throw new ParseException($"EPDK cevabı okunamadı: {e.Message}");
        }
    }

    private static async Task<string> QueryAsync(HttpClient http, string service, int query, string[] args, CancellationToken ct)
    {
        var body = new XDocument(
            new XElement(Soap + "Envelope",
                new XElement(Soap + "Body",
                    new XElement(Gen + "genelSorgu",
                        new XElement("sorguNo", query),
                        args.Select(a => new XElement("parametreler", a))))));

        for (int attempt = 1; ; attempt++)
        {
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, $"{Base}{service}.{service}HttpSoap11Endpoint")
                {
                    Content = new StringContent(body.ToString(SaveOptions.DisableFormatting), Encoding.UTF8, "text/xml"),
                };
                request.Headers.Add("SOAPAction", "\"genelSorgu\"");
                using var response = await http.SendAsync(request, ct);
                response.EnsureSuccessStatusCode();
                return await response.Content.ReadAsStringAsync(ct);
            }
            catch (Exception ex) when (attempt < 4 && ex is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
            {
                Console.WriteLine($"  {service} {args[^1]}: deneme {attempt} başarısız ({ex.Message}), tekrar deneniyor…");
                await Task.Delay(TimeSpan.FromSeconds(10 * attempt), ct);
            }
        }
    }

    private static readonly XNamespace Soap = "http://schemas.xmlsoap.org/soap/envelope/";
    private static readonly XNamespace Gen = "http://genel.service.ws.epvys.g222.tubitak.gov.tr/";
}

public sealed class ParseException(string message) : Exception(message);
