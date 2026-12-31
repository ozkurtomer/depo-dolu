using DepoDolu.Collector;
using Xunit;

namespace DepoDolu.Collector.Tests;

public class NewsDetectorTests
{
    // 28 Aralık 2026 Pazartesi 16:00 (Türkiye).
    private static readonly DateTimeOffset Now = new(2026, 12, 28, 16, 0, 0, TimeSpan.FromHours(3));
    private static readonly DateTimeOffset Midnight = new(2026, 12, 29, 0, 0, 0, TimeSpan.FromHours(3));

    private static NewsItem Item(string publisher, string title, string description = "", int hoursAgo = 1) =>
        new(publisher, title, description, $"https://example.com/{publisher}", Now.AddHours(-hoursAgo));

    private static List<Announcement> Detect(params NewsItem[] items) => NewsDetector.Detect(items, Now);

    [Fact]
    public void Iki_yayin_ayni_seyi_soylerse_duyuru_olur()
    {
        var found = Detect(
            Item("A", "Motorine bu gece 3,15 TL zam bekleniyor"),
            Item("B", "Depoyu dolduran kazanacak", "Motorinin litre fiyatına gece yarısından itibaren 3 lira 15 kuruş zam yapılacak."));

        var a = Assert.Single(found);
        Assert.Equal("motorin", a.Fuel);
        Assert.Equal(3.15m, a.Change);
        Assert.Equal(Midnight, a.EffectiveAt);
        Assert.Equal("A, B", a.Source);
    }

    [Fact]
    public void Yilin_ilk_gunu_1_ocak_sayilir()
    {
        var found = Detect(
            Item("A", "Tabelalar yılın ilk günü yine değişecek", "Motorine yapılacak 1,80 liralık indirim bekleniyor."),
            Item("B", "Motorine 1 Ocak'tan itibaren 1,80 TL indirim bekleniyor"));

        var a = Assert.Single(found);
        Assert.Equal(-1.80m, a.Change);
        Assert.Equal(new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.FromHours(3)), a.EffectiveAt);
    }

    [Fact]
    public void Tutar_haber_metninde_yaziyorsa_okunur()
    {
        var short_ = Item("A", "Motorinde yeni indirim", "Bu gece tabelalar değişecek...");
        var body = NewsDetector.Paragraphs("<script>x</script><p>Motorine bu gece 1,80 TL indirim bekleniyor.</p><p>Benzin zammı iptal.</p>");

        Assert.True(NewsDetector.NeedsBody(short_));
        var found = Detect(short_ with { Body = body }, Item("B", "Motorine bu gece 1,80 TL indirim bekleniyor"));
        Assert.Equal(-1.80m, Assert.Single(found).Change);
    }

    [Fact]
    public void Tek_yayin_yetmez()
    {
        Assert.Empty(Detect(
            Item("A", "Motorine bu gece 3,15 TL zam bekleniyor"),
            Item("A", "Motorine bu gece yarısı 3,15 TL zam geliyor")));
    }

    [Fact]
    public void Ayni_cumlede_zam_ve_indirim_ayrilir()
    {
        var text = "Motorine 6,39 TL zam, benzine 96 kuruş indirim bekleniyor: bu gece yarısından itibaren";
        var found = Detect(Item("A", text), Item("B", text));

        Assert.Equal(6.39m, found.Single(a => a.Fuel == "motorin").Change);
        Assert.Equal(-0.96m, found.Single(a => a.Fuel == "benzin").Change);
    }

    [Fact]
    public void Tarih_yazilmissa_o_gun_alinir()
    {
        var text = "Benzine 30 Aralık Çarşamba gününden itibaren 2,11 TL zam bekleniyor";
        var a = Assert.Single(Detect(Item("A", text), Item("B", text)));
        Assert.Equal(new DateTimeOffset(2026, 12, 30, 0, 0, 0, TimeSpan.FromHours(3)), a.EffectiveAt);
    }

    [Theory]
    [InlineData("Motorine gece yarısı 3,15 TL zam geldi")]
    [InlineData("Geçen hafta motorine 3,15 TL zam yapılmıştı, bu gece gözler benzinde olacak")]
    [InlineData("Motorine zam bekleniyor mu? İşte güncel fiyatlar")]
    [InlineData("Motorinde litre fiyatı bu gece 90,20 TL olacak")]
    [InlineData("Motorine 3,15 TL zam gelebilir")]
    [InlineData("Motorine 3,15 TL zam bekleniyor")]
    public void Kesin_olmayan_ya_da_gecmis_haberler_sayilmaz(string title)
    {
        Assert.Empty(Detect(Item("A", title), Item("B", title)));
    }

    [Fact]
    public void Daha_yeni_iptal_haberi_susturur()
    {
        Assert.Empty(Detect(
            Item("A", "Motorine bu gece 3,15 TL zam bekleniyor", hoursAgo: 5),
            Item("B", "Motorine bu gece 3,15 TL zam bekleniyor", hoursAgo: 4),
            Item("C", "Motorine beklenen zam iptal edildi", hoursAgo: 1)));
    }

    [Fact]
    public void Tutarlar_esit_bolunmusse_susulur()
    {
        Assert.Empty(Detect(
            Item("A", "Motorine bu gece 3,15 TL zam bekleniyor"),
            Item("B", "Motorine bu gece 3,15 TL zam bekleniyor"),
            Item("C", "Motorine bu gece 2,40 TL zam bekleniyor"),
            Item("D", "Motorine bu gece 2,40 TL zam bekleniyor")));
    }

    [Theory]
    [InlineData("benzine 4 tl 15, motorine", "4.15")]
    [InlineData("motorine 3 tl 60 kuruş zam", "3.60")]
    [InlineData("3 lira 19 kuruş zam", "3.19")]
    [InlineData("96 kuruş indirim", "0.96")]
    [InlineData("2,11 tl zam, litre 90,20 tl", "2.11")]
    public void Tutar_okunur(string text, string expected)
    {
        Assert.Equal(decimal.Parse(expected, System.Globalization.CultureInfo.InvariantCulture), NewsDetector.Amounts(text)[0]);
    }

    [Fact]
    public void Rss_okunur()
    {
        var item = Assert.Single(NewsDetector.ParseRss("""
            <rss version="2.0"><channel><item>
              <title><![CDATA[Motorine zam]]></title>
              <link>https://example.com/haber</link>
              <description>&lt;p&gt;Ayrıntılar&lt;/p&gt;</description>
              <pubDate>Mon, 28 Dec 2026 12:00:00 +0300</pubDate>
            </item></channel></rss>
            """, "A"));
        Assert.Equal("Motorine zam", item.Title);
        Assert.Equal("Ayrıntılar", item.Description);
    }

    [Fact]
    public async Task Bildirim_her_konuya_bir_kez_gider_ve_ayni_zam_ikinci_kez_eklenmez()
    {
        var dir = Directory.CreateTempSubdirectory().FullName;
        var file = Path.Combine(dir, "announcements.json");
        var pending = Path.Combine(dir, "pending.json");
        var a = Announcement.Create(Fuel.Motorin, 3.15m, Midnight, "A, B", null, Now);

        AnnouncementStore.Enqueue(pending, AnnouncementStore.AddNew(file, [a], Now));
        Assert.Empty(AnnouncementStore.AddNew(file, [a], Now));

        var sent = new List<string>();
        var topics = new[] { "bursa_motorin", "bursa_benzin", "van_motorin" };
        Task Send(Announcement _, string topic) { sent.Add(topic); return Task.CompletedTask; }
        Assert.True(await AnnouncementStore.DispatchAsync(pending, topics, Now, Send));
        Assert.True(await AnnouncementStore.DispatchAsync(pending, topics, Now, Send));

        Assert.Equal(["bursa_motorin", "van_motorin"], sent);
        Assert.Empty(AnnouncementStore.LoadPending(pending));
        Directory.Delete(dir, true);
    }

    [Fact]
    public void Bildirim_metni()
    {
        var a = Announcement.Create(Fuel.Motorin, 3.15m, Midnight, "A, B", null, Now);
        var (title, body) = FcmNotifier.BuildAnnouncementMessage(a, Now);

        Assert.Equal("⏰ Motorine zam bekleniyor", title);
        Assert.Equal("Bu gece yarısından itibaren litreye 3,15 ₺ zam. 50 litrelik depoda 158 ₺ fark eder.", body);
    }
}
