using System.Globalization;
using System.Net;
using System.Text.RegularExpressions;
using System.Xml.Linq;

namespace DepoDolu.Collector;

public sealed record NewsItem(string Publisher, string Title, string Description, string Link, DateTimeOffset PublishedAt)
{
    /// <summary>Haber sayfasının paragrafları; yalnız akış özetinde tutar olmayan akaryakıt haberlerinde doldurulur.</summary>
    public string Body { get; init; } = "";
}

/// <summary>
/// Haber akışlarından yaklaşan zam/indirimi çıkarır. Yanlış bildirim, kaçan bildirimden kötüdür:
/// aynı yakıt, tutar ve tarihi en az iki ayrı yayın söylemedikçe hiçbir şey üretilmez.
/// </summary>
public static partial class NewsDetector
{
    public const int MinPublishers = 2;
    private static readonly TimeSpan Turkey = TimeSpan.FromHours(3);
    private static readonly TimeSpan MaxAge = TimeSpan.FromHours(30);

    public static readonly (string Publisher, string Url)[] Feeds =
    [
        ("NTV", "https://www.ntv.com.tr/ekonomi.rss"),
        ("Habertürk", "https://www.haberturk.com/rss/ekonomi.xml"),
        ("Hürriyet", "https://www.hurriyet.com.tr/rss/ekonomi"),
        ("Milliyet", "https://www.milliyet.com.tr/rss/rssnew/ekonomirss.xml"),
        ("TRT Haber", "https://www.trthaber.com/ekonomi_articles.rss"),
        ("Anadolu Ajansı", "https://www.aa.com.tr/tr/rss/default?cat=ekonomi"),
        ("Cumhuriyet", "https://www.cumhuriyet.com.tr/rss/2"),
        ("Sözcü", "https://www.sozcu.com.tr/feeds-rss-category-ekonomi"),
        ("Sabah", "https://www.sabah.com.tr/rss/ekonomi.xml"),
        ("Bloomberg HT", "https://www.bloomberght.com/rss"),
        ("Dünya", "https://www.dunya.com/rss"),
        ("A Haber", "https://www.ahaber.com.tr/rss/ekonomi.xml"),
        ("Takvim", "https://www.takvim.com.tr/rss/ekonomi.xml"),
        ("BirGün", "https://www.birgun.net/rss/home"),
        ("Yeni Şafak", "https://www.yenisafak.com/rss?xml=ekonomi"),
        ("Gazete Duvar", "https://www.gazeteduvar.com.tr/export/rss"),
        ("CNN Türk", "https://www.cnnturk.com/feed/rss/ekonomi/news"),
        ("Paratic", "https://paratic.com/feed/"),
    ];

    /// <summary>Ulaşılamayan ya da bozuk akış atlanır; diğerleri okunur.</summary>
    public static async Task<List<NewsItem>> FetchAsync(HttpClient http, CancellationToken ct = default)
    {
        var tasks = Feeds.Select(async feed =>
        {
            try
            {
                return ParseRss(await http.GetStringAsync(feed.Url, ct), feed.Publisher);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or System.Xml.XmlException)
            {
                Console.Error.WriteLine($"  ! {feed.Publisher}: {ex.Message}");
                return new List<NewsItem>();
            }
        });
        var items = (await Task.WhenAll(tasks)).SelectMany(x => x).ToList();
        return await ReadBodiesAsync(http, items, DateTimeOffset.UtcNow, ct);
    }

    private const int MaxBodies = 40;

    /// <summary>Akış özeti çoğu zaman tutarı yazmadan kesilir; böyle akaryakıt haberlerinin sayfası da okunur.</summary>
    private static async Task<List<NewsItem>> ReadBodiesAsync(HttpClient http, List<NewsItem> items, DateTimeOffset now, CancellationToken ct)
    {
        var wanted = items.Where(i => i.PublishedAt > now - MaxAge && NeedsBody(i))
            .OrderByDescending(i => i.PublishedAt).Take(MaxBodies).ToHashSet();
        var tasks = items.Select(async item =>
        {
            if (!wanted.Contains(item)) return item;
            try
            {
                return item with { Body = Paragraphs(await http.GetStringAsync(item.Link, ct)) };
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or InvalidOperationException or UriFormatException)
            {
                Console.Error.WriteLine($"  ! {item.Publisher} sayfası: {ex.Message}");
                return item;
            }
        });
        return (await Task.WhenAll(tasks)).ToList();
    }

    internal static bool NeedsBody(NewsItem item)
    {
        var text = Lower($"{item.Title}. {item.Description}");
        return item.Link.StartsWith("https://", StringComparison.Ordinal)
            && (FuelsIn(text).Count > 0 || text.Contains("akaryakıt", StringComparison.Ordinal))
            && (Up().IsMatch(text) || Down().IsMatch(text))
            && Amounts(text).Count == 0;
    }

    internal static string Paragraphs(string html)
    {
        var text = string.Join("\n", Paragraph().Matches(Scripts().Replace(html, " ")).Select(m => Clean(m.Groups[1].Value))
            .Where(p => p.Length > 0));
        return text.Length > 4000 ? text[..4000] : text;
    }

    public static List<NewsItem> ParseRss(string xml, string publisher)
    {
        var items = new List<NewsItem>();
        foreach (var node in XDocument.Parse(xml.Trim()).Descendants().Where(e => e.Name.LocalName is "item" or "entry"))
        {
            string Child(params string[] names) =>
                node.Elements().FirstOrDefault(e => names.Contains(e.Name.LocalName))?.Value ?? "";
            var link = Child("link").Trim();
            if (link.Length == 0)
                link = node.Elements().FirstOrDefault(e => e.Name.LocalName == "link")?.Attribute("href")?.Value ?? "";
            if (!DateTimeOffset.TryParse(Child("pubDate", "published", "updated"), CultureInfo.InvariantCulture,
                    DateTimeStyles.AssumeUniversal, out var published)) continue;
            items.Add(new NewsItem(publisher, Clean(Child("title")), Clean(Child("description", "summary")), link, published));
        }
        return items;
    }

    private static string Clean(string s) => Tags().Replace(WebUtility.HtmlDecode(s), " ").Trim();

    private sealed record Claim(Fuel Fuel, decimal Change, DateTimeOffset EffectiveAt, NewsItem Item);

    public static List<Announcement> Detect(IEnumerable<NewsItem> items, DateTimeOffset now)
    {
        var claims = new List<Claim>();
        var vetoes = new List<(Fuel Fuel, DateTimeOffset At)>();

        foreach (var item in items.Where(i => i.PublishedAt > now - MaxAge && i.PublishedAt <= now.AddMinutes(15)))
        {
            var whole = Lower($"{item.Title}. {item.Description}");
            // Sayfa metninde eski haberlerin kalıntıları olabilir: iddia üretir ama iptal (susturma) sayılmaz.
            var sentences = Sentences().Split(whole).Select(s => (Text: s, FromBody: false))
                .Concat(Sentences().Split(Lower(item.Body)).Select(s => (Text: s, FromBody: true)));
            foreach (var (sentence, fromBody) in sentences)
            {
                var fuels = FuelsIn(sentence);
                if (Negation().IsMatch(sentence))
                {
                    if (!fromBody) foreach (var f in fuels) vetoes.Add((f, item.PublishedAt));
                    continue;
                }
                if (Past().IsMatch(sentence) || !Expectation().IsMatch(sentence)) continue;
                var effective = EffectiveAt(sentence, item.PublishedAt) ?? EffectiveAt(whole, item.PublishedAt);
                if (effective is null || effective <= now || effective > now.AddDays(7)) continue;

                foreach (var clause in Clauses().Split(sentence))
                {
                    var amounts = Amounts(clause);
                    var inClause = FuelsIn(clause);
                    var named = inClause.Count > 0 ? inClause : fuels;
                    var direction = Direction(clause) ?? Direction(sentence);
                    if (amounts.Count != 1 || named.Count != 1 || direction is null) continue;
                    claims.Add(new Claim(named[0], direction.Value * amounts[0], effective.Value, item));
                }
            }
        }

        var result = new List<Announcement>();
        foreach (var group in claims.GroupBy(c => (c.Fuel, Up: c.Change > 0, c.EffectiveAt)))
        {
            var ranked = group.Select(c => c.Change).Distinct()
                .Select(amount => (Amount: amount, Support: group.Where(c => Math.Abs(c.Change - amount) <= 0.05m)
                    .Select(c => c.Item).ToList()))
                .Select(x => (x.Amount, x.Support, Count: x.Support.Select(i => i.Publisher).Distinct().Count(),
                    Exact: group.Count(c => c.Change == x.Amount)))
                .OrderByDescending(x => x.Count).ThenByDescending(x => x.Exact).ToList();
            var best = ranked[0];
            if (best.Count < MinPublishers) continue;
            // Yayınlar iki ayrı tutarda eşit bölünmüşse hangisinin doğru olduğu bilinmez.
            if (ranked.Any(x => Math.Abs(x.Amount - best.Amount) > 0.05m && x.Count >= best.Count)) continue;
            // Destekleyen haberlerden daha yeni bir "iptal / beklenti yok" haberi varsa susulur.
            var firstSeen = best.Support.Min(i => i.PublishedAt);
            if (vetoes.Any(v => v.Fuel == group.Key.Fuel && v.At > firstSeen)) continue;

            var publishers = best.Support.Select(i => i.Publisher).Distinct().Take(3);
            var link = best.Support.Select(i => i.Link).FirstOrDefault(l => l.StartsWith("https://", StringComparison.Ordinal));
            result.Add(Announcement.Create(group.Key.Fuel, best.Amount, group.Key.EffectiveAt,
                string.Join(", ", publishers), link, now));
        }
        return result.OrderBy(a => a.EffectiveAt).ToList();
    }

    /// <summary>Kültür verisi kapalı (InvariantGlobalization) olduğu için Türkçe I/İ elle çevrilir.</summary>
    private static string Lower(string s) => s.Replace('I', 'ı').Replace('İ', 'i').ToLowerInvariant();

    private static List<Fuel> FuelsIn(string s)
    {
        var fuels = new List<Fuel>();
        if (Benzin().IsMatch(s)) fuels.Add(Fuel.Benzin);
        if (Motorin().IsMatch(s)) fuels.Add(Fuel.Motorin);
        if (Lpg().IsMatch(s)) fuels.Add(Fuel.Lpg);
        return fuels;
    }

    private static int? Direction(string s)
    {
        bool up = Up().IsMatch(s), down = Down().IsMatch(s);
        return up == down ? null : up ? 1 : -1;
    }

    /// <summary>Litre başına değişim tutarları. 15 ₺ ve üstü pompa fiyatı sayılıp atlanır.</summary>
    internal static List<decimal> Amounts(string s)
    {
        var found = new List<decimal>();
        foreach (Match m in Amount().Matches(s))
        {
            decimal Number(string g) => decimal.Parse(m.Groups[g].Value, CultureInfo.InvariantCulture);
            decimal value =
                m.Groups["l"].Success ? Number("l") + Number("k") / 100m :
                m.Groups["w"].Success ? Number("w") + (m.Groups["f"].Success
                    ? decimal.Parse("0." + m.Groups["f"].Value, CultureInfo.InvariantCulture) : 0m) :
                Number("only") / 100m;
            if (value is >= 0.05m and < 15m) found.Add(value);
        }
        return found.Distinct().ToList();
    }

    private static readonly string[] Months =
        ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
    private static readonly string[] Days = ["pazar", "pazartesi", "salı", "çarşamba", "perşembe", "cuma", "cumartesi"];

    /// <summary>Metindeki zaman ifadesinden yürürlük anını (Türkiye gece yarısı) bulur.</summary>
    internal static DateTimeOffset? EffectiveAt(string s, DateTimeOffset publishedAt)
    {
        var local = publishedAt.ToOffset(Turkey);
        DateTimeOffset Midnight(DateTime day) => new(day.Date, Turkey);

        DateTime? latest = null;
        foreach (Match m in CalendarDate().Matches(s))
        {
            int day = int.Parse(m.Groups[1].Value, CultureInfo.InvariantCulture);
            int month = Array.IndexOf(Months, m.Groups[2].Value) + 1;
            int year = month < local.Month - 6 ? local.Year + 1 : local.Year;
            if (day < 1 || day > DateTime.DaysInMonth(year, month)) continue;
            var date = new DateTime(year, month, day);
            if (latest is null || date > latest) latest = date;
        }
        if (latest > local.Date) return Midnight(latest.Value);
        if (local.Month == 12 && FirstDayOfYear().IsMatch(s)) return Midnight(new DateTime(local.Year + 1, 1, 1));

        if (TomorrowNight().IsMatch(s)) return Midnight(local.Date.AddDays(2));
        // Gece yarısından sonra yazılan "bu gece" hangi geceyi kastettiği belirsiz.
        if (Tonight().IsMatch(s)) return local.Hour < 6 ? null : Midnight(local.Date.AddDays(1));

        var weekday = Weekday().Match(s);
        if (weekday.Success)
        {
            int ahead = (Array.IndexOf(Days, weekday.Groups[1].Value) - (int)local.DayOfWeek + 7) % 7;
            // "salı gecesi" salıyı çarşambaya bağlayan gecedir.
            if (weekday.Groups[2].Value.StartsWith("gece", StringComparison.Ordinal)) return Midnight(local.Date.AddDays(ahead + 1));
            return Midnight(local.Date.AddDays(ahead == 0 ? 7 : ahead));
        }
        return Tomorrow().IsMatch(s) ? Midnight(local.Date.AddDays(1)) : null;
    }

    [GeneratedRegex("<[^>]+>")] private static partial Regex Tags();
    [GeneratedRegex(@"<(script|style)\b.*?</\1>", RegexOptions.Singleline | RegexOptions.IgnoreCase)] private static partial Regex Scripts();
    [GeneratedRegex(@"<p\b[^>]*>(.*?)</p>", RegexOptions.Singleline | RegexOptions.IgnoreCase)] private static partial Regex Paragraph();
    [GeneratedRegex(@"\b(yılın|yılbaşının) ilk (günü|gününde|gününden)")] private static partial Regex FirstDayOfYear();
    [GeneratedRegex(@"(?<=[.!?…])\s+|[\r\n]+")] private static partial Regex Sentences();
    [GeneratedRegex(@", |; | ise | ancak | ama | fakat ")] private static partial Regex Clauses();
    [GeneratedRegex(@"\bbenzin(?!lik|ci)")] private static partial Regex Benzin();
    [GeneratedRegex(@"\b(motorin|mazot)")] private static partial Regex Motorin();
    [GeneratedRegex(@"\b(lpg|otogaz)")] private static partial Regex Lpg();
    [GeneratedRegex(@"\b(zam(?!an)|artış)")] private static partial Regex Up();
    [GeneratedRegex(@"\b(indirim|düşüş)")] private static partial Regex Down();
    [GeneratedRegex(@"\b(bekleniyor|beklentisi|beklenen|gelecek|geliyor|yansıyacak|yapılacak|yapılacağ|geleceğ|öngörül|uygulanacak|olacak|zamlanacak|zamlanıyor|yolda)")]
    private static partial Regex Expectation();
    [GeneratedRegex(@"beklentisi (yok|bulunmuyor)|beklenmiyor|iptal|ertelen|gelmeyecek|yapılmayacak|yansımayacak|yansıtılmayacak|rafa kalk|vazgeç")]
    private static partial Regex Negation();
    [GeneratedRegex(@"\b(geldi\b|gelmişti|yapıldı|yapılmıştı|yansıdı|yansımıştı|olmuştu|geçen|dün\b)")] private static partial Regex Past();
    [GeneratedRegex(@"(?<![\d.,])(?:(?<l>\d{1,2}) (?:lira|tl) (?<k>\d{1,2})(?: kuruş|(?=[,;!]|\.(?!\d)|$))|(?<w>\d{1,2})(?:[.,](?<f>\d{1,2}))? ?(?:tl|lira|₺)|(?<only>\d{1,2}) kuruş)")]
    private static partial Regex Amount();
    [GeneratedRegex(@"(?<!\d)(\d{1,2}) (ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)")]
    private static partial Regex CalendarDate();
    [GeneratedRegex(@"\byarın (gece|akşam)")] private static partial Regex TomorrowNight();
    [GeneratedRegex(@"\bbu gece|\bgece yarısı|\bbu akşam|\bgeceden itibaren")] private static partial Regex Tonight();
    [GeneratedRegex(@"\b(pazartesi|pazar|salı|çarşamba|perşembe|cumartesi|cuma) (gecesi|gece|günü|gününden)")] private static partial Regex Weekday();
    [GeneratedRegex(@"\byarın(dan)?\b")] private static partial Regex Tomorrow();
}
