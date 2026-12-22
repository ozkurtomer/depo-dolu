# Depo Dolu veri klasörü

Bu klasör herkese açık, ücretsiz bir akaryakıt fiyat API'si gibi çalışır. Toplayıcı, Petrol Ofisi'nin il fiyatlarını EPDK'nın web servisinden günde iki kez kontrol eder ve fiyat değiştiğinde buradaki dosyaları günceller.

Temel adres:

```
https://raw.githubusercontent.com/ozkurtomer/depo-dolu/main/data/
```

Tüm fiyatlar **TL/litre, KDV dahildir**. Tarihler ISO 8601 biçiminde ve UTC'dir.

## `latest.json`: güncel fiyatlar

```json
{
  "source": "EPDK (Petrol Ofisi fiyatları)",
  "sourceUrl": "https://www.epdk.gov.tr/Detay/Icerik/3-0-158/akaryak%C4%B1tfiyat",
  "updatedAt": "2026-10-25T18:20:00+00:00",
  "prices": {
    "bursa": {
      "name": "Bursa",
      "benzin": 77.40,
      "motorin": 97.80,
      "lpg": 40.60,
      "changedAt": "2026-10-25T18:20:00+00:00"
    }
  }
}
```

| Alan | Açıklama |
|---|---|
| `updatedAt` | Bu dosyanın en son yazıldığı an, yani herhangi bir ilde fiyatın son değiştiği an |
| `prices` | İl anahtarı → fiyatlar. 82 kayıt: 81 il, İstanbul Avrupa ve Anadolu ayrı |
| `name` | İlin Türkçe adı |
| `benzin` | Kurşunsuz 95 |
| `motorin` | Dizel |
| `lpg` | Otogaz. Eski kayıtlardaki `null` değerlerini istemci tarafında ele al; yeni eksik fiyatlar reddedilir |
| `changedAt` | O ilde herhangi bir yakıtın en son değiştiği an |

İl anahtarları küçük harftir ve Türkçe karakter içermez: `istanbul-avrupa`, `istanbul-anadolu`, `ankara`, `izmir`, `sanliurfa`, `canakkale`, `afyon` (Afyonkarahisar)… Anahtarlar kalıcıdır, değişmez.

## `history/{il}.json`: fiyat geçmişi

Sadece fiyatın değiştiği anlar kaydedilir. Her il için en fazla 400 kayıt tutulur.

```json
[
  { "at": "2026-10-24T21:00:00+00:00", "benzin": 77.40, "motorin": 96.10, "lpg": 40.60 },
  { "at": "2026-10-25T21:00:00+00:00", "benzin": 77.40, "motorin": 97.80, "lpg": 40.60 }
]
```

## `changes.json`: Türkiye geneli son değişiklikler

En yeni değişiklik en üstte, en fazla 300 kayıt. Henüz hiç değişiklik olmadıysa boş liste (`[]`) döner.

```json
[
  { "at": "2026-10-25T21:00:00+00:00", "city": "bursa", "name": "Bursa", "fuel": "motorin", "old": 96.10, "new": 97.80 }
]
```

## `announcements.json`: beklenen zam/indirim duyuruları

Bakımcının kaynağıyla eklediği yaklaşan değişiklikler. **Gözlenen fiyat değildir**; asıl fiyat her zaman `latest.json`'dadır. Genellikle boş listedir.

```json
{ "items": [
  { "id": "motorin-202611012100", "fuel": "motorin", "change": 1.2,
    "effectiveAt": "2026-11-01T21:00:00+00:00", "source": "EPDK", "sourceUrl": "https://…",
    "publishedAt": "2026-10-31T18:00:00+00:00" }
] }
```

`change` litre başına beklenen değişimdir (₺; indirimde eksi). İl bazında tutar farklı olabilir.

## Kullanım notları

- `raw.githubusercontent.com` dosyaları birkaç dakika önbellekte tutar. Daha taze veri için adrese `?t=<zaman>` ekleyebilirsin.
- CORS açıktır, tarayıcıdan doğrudan `fetch` edebilirsin.
- Geçmişin tamamına bu klasörün git geçmişinden de ulaşabilirsin: fiyat commitleri değişiklikleri, bildirim commitleri teslim durumlarını kaydeder.
- Fiyatlar il liste fiyatıdır, istasyonlar arasında küçük farklar olabilir.

## Güncellik ve kapsam

Kontroller 15 dakikalık aralıklarla planlanır, gecikebilir. `updatedAt` son veri yazımını gösterir; son başarılı kontrolü göstermez. GitHub'ın kullanılabilirlik, önbellek ve kullanım sınırları geçerlidir; sınırsız servis veya anlık teslim garantisi yoktur.

Fiyatlar tek dağıtıcının il liste fiyatlarıdır. Uygulamadaki Türkiye ortalaması, bu veri kümesindeki bölgelerin ağırlıksız ortalamasıdır; tüm istasyonların piyasa ortalaması değildir.

`notifications.pending.json` dosyası varsa iç bildirim kuyruğudur; API sözleşmesine dahil değildir. [English API reference](../docs/API.md).
