<div align="center">

<img src="docs/social-preview.png" alt="Depo Dolu — Türkiye akaryakıt fiyatları, açık veri ve daha kolay takip" width="100%">

# Depo Dolu

**Türkçe** · [English](README.en.md)

**81 ilde akaryakıt fiyatları. Fiyatı gör, depo maliyetini hesapla, paylaş veya açık JSON API ile kendi uygulamanı geliştir.**

[Web'de dene](https://ozkurtomer.github.io/depo-dolu/) · [Android](#android-uygulaması) · [Chrome eklentisi](#chrome-eklentisi) · [API'yi kullan](data/README.md) · [Kod örnekleri](examples/README.md) · [Telegram bildirimleri](https://t.me/depodolu_bot) · [Katkı ver](CONTRIBUTING.md)

[![Testler](https://img.shields.io/github/actions/workflow/status/ozkurtomer/depo-dolu/ci.yml?label=testler)](https://github.com/ozkurtomer/depo-dolu/actions/workflows/ci.yml)
[![Toplayıcı](https://img.shields.io/github/actions/workflow/status/ozkurtomer/depo-dolu/collect.yml?label=toplayici)](https://github.com/ozkurtomer/depo-dolu/actions/workflows/collect.yml)
[![MIT](https://img.shields.io/badge/lisans-MIT-0e3b4a)](LICENSE)
[![Yıldız](https://img.shields.io/github/stars/ozkurtomer/depo-dolu?style=social)](https://github.com/ozkurtomer/depo-dolu/stargazers)

</div>

<p align="center"><img src="docs/demo.gif" alt="Depo Dolu web uygulaması: il ve yakıt değiştirme, ardından depo maliyeti, yakıt defteri, yolculuk, aylık bütçe ve fiyat geçmişi" width="300"></p>
<p align="center"><sub>Canlı web uygulaması: il ve yakıtı seç, depo maliyeti, yolculuk, bütçe ve fiyat geçmişine bak.</sub></p>

Litre fiyatının kendi depomuz için ne anlama geldiğini görmek daha faydalı. Depo Dolu; il fiyatını, karşılaştırmayı, geçmişi ve bildirimleri küçük, açık kaynak bir projede birleştirir. Uygulamada hesap açma ve reklam yok.

## Bir dakikada dene

1. [Uygulamayı aç](https://ozkurtomer.github.io/depo-dolu/), ilini ve yakıtını seç.
2. Fiyatı diğer bölgelerle karşılaştır, depo litresini seç.
3. **“Bu fiyatı paylaş”** düğmesiyle fiyatı ve aynı il/yakıtı açan bağlantıyı paylaş.

Örnek: [Bursa · motorin](https://ozkurtomer.github.io/depo-dolu/bursa/motorin/) · [81 ilin fiyat tablosu](https://ozkurtomer.github.io/depo-dolu/fiyatlar/). Uygulama kurmadan bildirim almak için Telegram'da [@depodolu_bot](https://t.me/depodolu_bot) botunu aç ve ilini yaz: sadece kendi ilin ve yakıtın için mesaj alırsın. [@depodolu](https://t.me/depodolu) kanalı ise Türkiye geneli özeti paylaşır.

<p align="center"><img src="docs/ekranlar.png" alt="İl seçimi, yakıt seçimi, depo maliyeti ve fiyat geçmişi" width="100%"></p>
<p align="center"><sub>Uygulamanın örnek görünümü; görseldeki fiyat geçmişi örnek veridir. Gerçek birikmiş geçmiş web demosundadır.</sub></p>

## Neler var?

| Sürücüler için | Geliştiriciler için |
| --- | --- |
| 81 il, 82 bölge için benzin, motorin ve LPG | Anahtarsız, hesapsız, herkese açık JSON |
| Depo maliyeti, bölge karşılaştırması ve fiyat geçmişi | Üretimde NuGet bağımlılığı olmayan .NET toplayıcı |
| İl ve yakıt seçimini taşıyan paylaşım bağlantıları | Angular + Ionic web uygulaması |
| Yolculuk maliyeti (km, tüketim, gidiş-dönüş, kişi başı) ve nerede doldurmalı | Her il ve yakıt için arama motorlarına açık statik sayfa ve sitemap |
| Aylık yakıt bütçesi ve 1 ₺ zamın aylık etkisi | Haber siteleri ve bloglar için [gömülebilir fiyat kutusu](docs/WIDGET.md) |
| Kaynağı belli "zam bekleniyor" duyuruları, gözlenen fiyattan ayrı | Tipli JS istemcisi ([packages/depodolu](packages/depodolu/README.md)) ve [Home Assistant sensörü](examples/home-assistant.yaml) |
| Türkçe ve İngilizce arayüz (başlıktaki düğmeyle), ana ekrana eklenebilen web uygulaması (çevrimdışı açılır) | Telegram ve FCM'nin yanında isteğe bağlı X (Twitter) özeti |
| Yakıt defteri: gerçek tüketim, aylık harcama, birden fazla araç, CSV | Her il için güncel fiyatlı paylaşım görseli ve [fiyat haritası](https://ozkurtomer.github.io/depo-dolu/harita/) |
| Fiyat alarmı ve Android ana ekran kutusu | Saatlik veri sağlığı kontrolü, isteğe bağlı çerezsiz ziyaret sayacı |
| İline özel Telegram bildirimi ([@depodolu_bot](https://t.me/depodolu_bot)); gruplarda `/fiyat izmir` | FCM konuları, Cloudflare Workers + D1 üzerinde Telegram botu ([bot/](bot/README.md)), kalıcı kuyruk ve testler |

**Mevcut kapsam:** fiyatlar Petrol Ofisi'nin il listesinden alınır. Kontroller 15 dakikalık aralıklarla planlanır; gecikebilir, anlık bildirim garantisi yoktur. [Chrome eklentisi](#chrome-eklentisi) Chrome Web Store'a hazır. [Android uygulaması](#android-uygulaması) bu repodan derlenir; Google Play yayını hazırlanıyor. Web sürümü push bildirimi almaz.

## Android uygulaması

Web uygulamasıyla aynı Angular + Ionic kod, Capacitor 8 ile telefonda (Android 16 / API 36 hedefli). İlini ve yakıtını seç, bildirimi aç; o fiyat değişince telefonuna bildirim gelir. Bildirimler Firebase konu aboneliğiyle (`bursa_motorin`) çalışır: hesap yok, sunucu kimin abone olduğunu bilmez.

- **Hemen dene:** `main` dalındaki her CI çalıştırması bir test APK'sı üretir. [Actions → CI](https://github.com/ozkurtomer/depo-dolu/actions/workflows/ci.yml) → son çalıştırma → `depo-dolu-android-debug` dosyasını indir.
- **Kendin derle:** `cd app && npm install && npm run android` projeyi Android Studio'da açar. [Android rehberi](docs/ANDROID.md) · [Gizlilik](docs/PRIVACY.md)
- **Google Play:** önce kapalı test; mağaza bağlantısı buraya eklenecek.

## Chrome eklentisi

<p align="center"><img src="extension/store/screenshot-1.png" alt="Depo Dolu Chrome eklentisi: Bursa motorin fiyatı, Türkiye ortalamasıyla karşılaştırma ve araç çubuğundaki fiyat" width="100%"></p>

İlinin fiyatı araç çubuğunda, tek tık uzağında. İl ve yakıtı seçersin, litre fiyatı simgenin üstünde görünür. Açılan pencerede depo maliyeti (30–70 L), Türkiye ortalamasıyla karşılaştırma, fiyat geçmişi ve Telegram botu bağlantısı var. İstersen seçtiğin fiyat değişince masaüstü bildirimi gelir.

Hesap yok, reklam yok, analiz yok, sayfalara kod eklenmez. Seçimlerin `chrome.storage.local` içinde kalır; tek ağ isteği bu repodaki herkese açık JSON dosyalarıdır. Manifest V3, derleme yok, npm bağımlılığı yok.

- **Chrome Web Store:** mağaza sayfası incelemede. Yayınlanınca bağlantısı buraya eklenecek.
- **Şimdi kaynaktan kur:** `chrome://extensions` → Geliştirici modu → **Paketlenmemiş öğe yükle** → `extension/` klasörünü seç.
- [Eklenti rehberi ve yerel test senaryoları](extension/README.md) · [Gizlilik](extension/PRIVACY.md) · [Mağaza yayın rehberi](extension/STORE.md)

## Son kaydedilen fiyatlar

Bu tabloyu toplayıcı günceller. Tarih, son veri güncellemesini gösterir; son başarılı kontrolü göstermez.

<!-- FIYATLAR:BASLA -->
| İl | Benzin | Motorin | LPG |
|:---|---:|---:|---:|
| **İstanbul (Avrupa)** | 🔺 75,00 | 🔺 86,00 | 46,50 |
| **İstanbul (Anadolu)** | 🔺 74,80 | 🔺 85,80 | 45,90 |
| **Ankara** | 🔺 76,00 | 🔺 87,10 | 46,59 |
| **İzmir** | 🔺 76,20 | 87,30 | 46,50 |
| **Bursa** | 🔺 76,10 | 🔺 87,00 | 45,90 |
| **Antalya** | 🔺 77,20 | 🔺 88,40 | 46,70 |
| **Adana** | 🔺 76,80 | 🔺 87,90 | 46,91 |
| **Konya** | 🔺 77,00 | 🔺 88,20 | 46,59 |
| **Gaziantep** | 🔺 76,90 | 🔺 88,00 | 46,71 |
| **Kocaeli** | 🔺 75,40 | 🔺 86,30 | 45,70 |

<sub>Litre fiyatı, KDV dahil, ₺. 🔺 zam / 🔻 indirim: son 36 saat. Son güncelleme: 18 Aralık 2026, 01:29. [81 ilin tamamı](data/latest.json)</sub>

**Son fiyat değişiklikleri**

- 🔺 18 Aralık 2026, 01:29: **İstanbul (Avrupa)** benzin 74,90 → 75,00 ₺ (+0,10)
- 🔺 18 Aralık 2026, 01:29: **İstanbul (Avrupa)** motorin 85,90 → 86,00 ₺ (+0,10)
- 🔺 18 Aralık 2026, 01:29: **İstanbul (Anadolu)** benzin 74,70 → 74,80 ₺ (+0,10)
- 🔺 18 Aralık 2026, 01:29: **İstanbul (Anadolu)** motorin 85,70 → 85,80 ₺ (+0,10)
- 🔺 18 Aralık 2026, 01:29: **Ankara** benzin 75,90 → 76,00 ₺ (+0,10)
<!-- FIYATLAR:BITIR -->

## Veriyi kendi projende kullan

```js
const url = 'https://raw.githubusercontent.com/ozkurtomer/depo-dolu/main/data/latest.json';
const response = await fetch(url);
if (!response.ok) throw new Error(`Fiyat verisi alınamadı: ${response.status}`);
const { prices, updatedAt } = await response.json();
console.log(prices.bursa.motorin, updatedAt); // TL/litre, son veri güncellemesi
```

| Dosya | İçerik |
| --- | --- |
| [`latest.json`](data/latest.json) | Tüm bölgelerin son fiyatları |
| [`history/bursa.json`](data/history/bursa.json) | Bir ilin fiyat geçmişi |
| [`changes.json`](data/changes.json) | Son fiyat değişiklikleri; ilk değişikliğe kadar boş liste |

Fiyatlar TL/litre ve KDV dahildir. GitHub'ın erişilebilirlik, önbellek ve kullanım sınırları geçerlidir. [Türkçe veri rehberi](data/README.md) · [English API reference](docs/API.md).

**Hazır kullanım örnekleri:** [Python ve Node.js](examples/README.md). Ek paket gerektirmez; yerel JSON dosyasıyla internete çıkmadan da çalışır.

Bu veriyle bir şey geliştirdiysen [issue açıp anlat](https://github.com/ozkurtomer/depo-dolu/issues/new); başkaları da keşfetsin.

## Yerel çalıştırma

**Node.js 22.18+** ve **.NET 8 SDK** gerekir. Repo kökünden:

```bash
git clone https://github.com/ozkurtomer/depo-dolu.git
cd depo-dolu
cd app
npm ci
npm start
```

`http://localhost:4200` adresini aç. Geliştirme sürümü yerel `data/` klasörünü kullanır; Firebase hesabı gerekmez.

Başka bir terminalde, repo kökünden:

```bash
dotnet test collector/DepoDolu.sln
dotnet run --project collector/DepoDolu.Collector -- --data .local-data --html collector/DepoDolu.Collector.Tests/Fixtures/po-2026-10-25.html --dry-run
```

Uygulama kontrolleri, `app/` klasöründen:

```bash
npm test
npm run build
```

## Nasıl çalışır?

```mermaid
flowchart LR
    PO[Petrol Ofisi il listesi] --> C[.NET toplayıcı / GitHub Actions]
    C --> D[Açık JSON ve fiyat geçmişi]
    C --> Q[Kalıcı bildirim kuyruğu]
    D --> W[Angular / Ionic web uygulaması]
    D --> E[Chrome eklentisi: rozet + yerel bildirim]
    Q --> T[Telegram kanalı: Türkiye özeti]
    Q --> B[Telegram botu: sadece abonenin ili]
    B <--> S[(Cloudflare D1: sohbet kimliği, il, yakıt)]
    Q --> F[Mobil istemciler için FCM konuları]
```

Eksik yakıt fiyatı, tekrarlanan veya tanınmayan il satırı, az sayıda satır ve mantıksız mutlak fiyatlar reddedilir. Gerçek zam ve indirimler olabildiği için büyük fiyat değişimleri kabul edilir; %20 üzerindekiler `data/anomalies.json`'a işlenir ve inceleme için bir issue açılır. Ayarlanmış kanallarda başarısız olan bildirimler sonraki çalıştırmada tekrar denenir. Bu önlemler fiyat doğruluğunu veya bir mesajın yalnızca bir kez teslimini garanti etmez. [İşletim ve fork kurulumu](docs/OPERATIONS.md).

Seçimler ve son fiyat önbelleği cihazda tutulur. Bu repo kullanıcı hesabı toplamaz; Firebase ve Telegram kendi hizmet verilerini işler. Telegram botu yalnızca sohbet kimliğini ve seçilen il ile yakıtı Cloudflare D1'de tutar, bu repoya asla yazmaz; `/durdur` kaydı siler. [Güvenlik notları](SECURITY.md).

## Birlikte büyütelim

Uygulamayı dene, bir ilin fiyat bağlantısını paylaş, tekrarlanabilir bir hata bildir veya API örneği yaz. İşine yaradıysa vereceğin ⭐ başka geliştiricilerin projeyi keşfetmesine yardımcı olur.

- [Katkı rehberi](CONTRIBUTING.md) — Türkçe ve İngilizce başlangıç bilgileri.
- [Yol haritası ve ilk katkı fikirleri](docs/ROADMAP.md) — iOS, Google Play yayını ve yeni kaynaklar.
- [Yardım](SUPPORT.md) · [Topluluk ilkeleri](CODE_OF_CONDUCT.md) · [Değişiklikler](CHANGELOG.md).
- Bakımcılar: [GitHub ayarları](docs/GITHUB_SETUP.md) · [Tanıtım kontrol listesi](docs/LAUNCH.md).

---

Veri, Petrol Ofisi il liste fiyatlarıdır; tüm istasyonların piyasa ortalaması değildir. Pompa fiyatları farklı olabilir. Proje Petrol Ofisi ile bağlantılı değildir. Kod lisansı: [MIT](LICENSE). Geliştiren: [Ömer Özkurt](https://github.com/ozkurtomer).
