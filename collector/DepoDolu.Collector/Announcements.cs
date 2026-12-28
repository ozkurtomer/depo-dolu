using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace DepoDolu.Collector;

/// <summary>data/announcements.json içindeki tek kayıt. Alanlar tools/add_announcement.mjs ile aynıdır.</summary>
public sealed class Announcement
{
    [JsonPropertyName("id")] public string Id { get; set; } = "";
    [JsonPropertyName("fuel")] public string Fuel { get; set; } = "";
    /// <summary>Litre başına beklenen değişim, ₺. Zam pozitif, indirim negatif.</summary>
    [JsonPropertyName("change")] public decimal Change { get; set; }
    [JsonPropertyName("effectiveAt")] public DateTimeOffset EffectiveAt { get; set; }
    [JsonPropertyName("source")] public string Source { get; set; } = "";
    [JsonPropertyName("sourceUrl"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public string? SourceUrl { get; set; }
    [JsonPropertyName("publishedAt")] public DateTimeOffset PublishedAt { get; set; }

    public static Announcement Create(Fuel fuel, decimal change, DateTimeOffset effectiveAt, string source, string? sourceUrl, DateTimeOffset now) => new()
    {
        Id = $"{fuel.Key()}-{effectiveAt.UtcDateTime:yyyyMMddHHmm}",
        Fuel = fuel.Key(),
        Change = Math.Round(change, 2),
        EffectiveAt = effectiveAt.ToUniversalTime(),
        Source = source,
        SourceUrl = sourceUrl,
        PublishedAt = DateTimeOffset.FromUnixTimeSeconds(now.ToUnixTimeSeconds()),
    };
}

public sealed class AnnouncementsFile
{
    [JsonPropertyName("items")] public List<Announcement> Items { get; set; } = [];
}

/// <summary>Bildirimi henüz bütün konulara ulaşmamış duyuru.</summary>
public sealed class PendingAnnouncement
{
    [JsonPropertyName("announcement")] public Announcement Announcement { get; set; } = new();
    [JsonPropertyName("delivered")] public HashSet<string> Delivered { get; set; } = [];
}

public static class AnnouncementStore
{
    private static readonly JsonSerializerOptions Json = new()
    {
        WriteIndented = true,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
    };

    private static T Read<T>(string path) where T : new() =>
        File.Exists(path) ? JsonSerializer.Deserialize<T>(File.ReadAllText(path), Json) ?? new T() : new T();

    private static void Write<T>(string path, T value) => File.WriteAllText(path, JsonSerializer.Serialize(value, Json) + "\n");

    /// <summary>
    /// Yalnız yeni duyuruları ekler ve döndürür: aynı yakıt için aynı saatte duyuru varsa (elle girilmiş de olsa)
    /// ona dokunulmaz, böylece aynı zam için ikinci bildirim gitmez.
    /// </summary>
    public static List<Announcement> AddNew(string path, IEnumerable<Announcement> found, DateTimeOffset now)
    {
        var file = Read<AnnouncementsFile>(path);
        var added = found.Where(a => !file.Items.Any(x => x.Fuel == a.Fuel && x.EffectiveAt == a.EffectiveAt)).ToList();
        if (added.Count == 0) return added;
        file.Items = file.Items.Where(x => x.EffectiveAt > now.AddDays(-1)).Concat(added).OrderBy(x => x.EffectiveAt).ToList();
        Write(path, file);
        return added;
    }

    public static List<PendingAnnouncement> LoadPending(string path) => Read<List<PendingAnnouncement>>(path);

    public static void Enqueue(string path, IEnumerable<Announcement> added)
    {
        var pending = LoadPending(path);
        pending.AddRange(added.Select(a => new PendingAnnouncement { Announcement = a }));
        Write(path, pending);
    }

    /// <summary>
    /// Her konuya bir kez gönderir; başarısız konular sonraki çalıştırmaya kalır.
    /// Yürürlük saati geçmiş duyurunun bildirimi atılır.
    /// </summary>
    public static async Task<bool> DispatchAsync(string path, IReadOnlyList<string> topics, DateTimeOffset now,
        Func<Announcement, string, Task> send)
    {
        var pending = LoadPending(path);
        pending.RemoveAll(p => p.Announcement.EffectiveAt <= now);
        bool succeeded = true;
        foreach (var item in pending)
        {
            foreach (var topic in topics.Where(t => t.EndsWith("_" + item.Announcement.Fuel, StringComparison.Ordinal)
                         && !item.Delivered.Contains(t)))
            {
                try
                {
                    await send(item.Announcement, topic);
                    item.Delivered.Add(topic);
                    Write(path, pending);
                }
                catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
                {
                    Console.Error.WriteLine($"  ! {topic}: {ex.Message}");
                    succeeded = false;
                }
            }
        }
        pending.RemoveAll(p => topics.Where(t => t.EndsWith("_" + p.Announcement.Fuel, StringComparison.Ordinal))
            .All(p.Delivered.Contains));
        Write(path, pending);
        return succeeded;
    }
}
