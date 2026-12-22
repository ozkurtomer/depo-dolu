using DepoDolu.Collector;
using Xunit;

namespace DepoDolu.Collector.Tests;

public class EpdkSourceTests
{
    private static readonly DateOnly Today = new(2026, 12, 22);

    private static string Envelope(string result) =>
        $"""<S:Envelope xmlns:S="http://schemas.xmlsoap.org/soap/envelope/"><S:Body><ns2:genelSorguResponse xmlns:ns2="http://genel.service.ws.epvys.g222.tubitak.gov.tr/"><return>{result}</return></ns2:genelSorguResponse></S:Body></S:Envelope>""";

    private static string Row(string fuel, string brand, string price, string date = "2026-12-21") =>
        $"<PetrolPiyasasiIllereGoreAkaryakitFiyatlari><Tarih>{date} 00:00:00.0</Tarih><YakitTipi>{fuel}</YakitTipi><Il>BURSA</Il><FirmaMarkasi>{brand}</FirmaMarkasi><Fiyat>{price}</Fiyat></PetrolPiyasasiIllereGoreAkaryakitFiyatlari>";

    private static string Petrol(string date = "2026-12-21") => Envelope("<PetrolPiyasasiIllereGoreAkaryakitFiyatlariResult>"
        + Row("Kurşunsuz Benzin 95 Oktan", "OPET", "76.14")
        + Row("Kurşunsuz Benzin 95 Oktan", "PO", "76.1", date)
        + Row("Motorin", "PO", "90.2", date)
        + "</PetrolPiyasasiIllereGoreAkaryakitFiyatlariResult>");

    private static readonly string Lpg = Envelope("<Results><Table>"
        + "<Row><c1>Otogaz</c1><c2>AYGAZ ANONİM ŞİRKETİ</c2><c3>48.99</c3></Row>"
        + "<Row><c1>Otogaz</c1><c2>PETROL OFİSİ ANONİM ŞİRKETİ</c2><c3>45.9052</c3></Row>"
        + "</Table></Results>");

    [Fact]
    public void Petrol_Ofisi_fiyatlari_okunur()
    {
        var bursa = EpdkSource.ParseCity("BURSA", Petrol(), Lpg, Today);

        Assert.Equal("bursa", bursa.Slug);
        Assert.Equal(76.10m, bursa.Benzin);
        Assert.Equal(90.20m, bursa.Motorin);
        Assert.Equal(45.91m, bursa.Lpg);
    }

    [Fact]
    public void Metin_olarak_gelen_sonuc_da_okunur()
    {
        var inner = Petrol();
        var start = inner.IndexOf("<return>", StringComparison.Ordinal) + "<return>".Length;
        var end = inner.IndexOf("</return>", StringComparison.Ordinal);
        var escaped = Envelope(System.Security.SecurityElement.Escape(inner[start..end])!);

        Assert.Equal(76.10m, EpdkSource.ParseCity("BURSA", escaped, Lpg, Today).Benzin);
    }

    [Fact]
    public void Eski_ya_da_eksik_veri_reddedilir()
    {
        Assert.Throws<ParseException>(() => EpdkSource.ParseCity("BURSA", Petrol("2026-11-01"), Lpg, Today));
        Assert.Throws<ParseException>(() => EpdkSource.ParseCity("BURSA", Petrol(), Envelope("<Results/>"), Today));
        Assert.Throws<ParseException>(() => EpdkSource.ParseCity("BURSA", "<html>bakım</html>", Lpg, Today));
    }

    [Fact]
    public void Il_kodlari_tum_bolgeleri_kapsar()
    {
        var codes = EpdkSource.CityCodes;

        Assert.Equal(Cities.ExpectedCount, codes.Count);
        Assert.All(codes, c => Assert.True(Cities.IsKnown(c.City)));
        Assert.Equal("BURSA", codes.Single(c => c.Code == "16").City);
        Assert.Equal("DUZCE", codes.Single(c => c.Code == "81").City);
        Assert.Equal("ISTANBUL (ANADOLU)", codes.Single(c => c.Code == "341").City);
    }
}
