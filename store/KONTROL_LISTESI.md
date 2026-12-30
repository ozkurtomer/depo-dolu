# Hafta sonu yayın kontrol listesi

## Önceden (çarşamba–cuma)
- [ ] Google Play Console hesabı (25 $) ve kimlik doğrulaması
- [ ] Apple Developer üyeliği (99 $/yıl). Onay 1–2 gün sürebilir.
- [ ] Firebase: Android ve iOS uygulaması ekle (`com.depodolu.app`), iki yapılandırma dosyasını indir
- [ ] iOS bildirimi için APNs anahtarını Firebase'e yükle ([docs/IOS.md](../docs/IOS.md))
- [ ] Android sırları: `bash store/android-sirlar.sh google-services.json`
- [ ] iOS sırları (aşağıda)
- [ ] CI'daki test APK'sını telefona kur ve dene: il seçimi, konum, bildirim, dört sekme, bakım hatırlatıcısı, ana ekran kutusu, koyu tema, geri tuşu, paylaşım

## iOS sırları (GitHub → Settings → Secrets and variables → Actions)
| Sır | Nereden |
|---|---|
| `APPLE_TEAM_ID` | developer.apple.com → Membership |
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` | App Store Connect → Users and Access → Integrations → yeni API anahtarı (Admin); `.p8` dosyasının tüm içeriği |
| `GOOGLE_SERVICE_INFO_PLIST` | Firebase'den indirdiğin dosyanın tüm içeriği |

Önce App Store Connect'te uygulamayı oluştur (bundle ID `com.depodolu.app`), sonra
Actions → **iOS yayın paketi**. Bu iş akışı gerçek anahtarlarla henüz denenmedi; ilk çalıştırmayı hafta sonundan önce yap.

iPhone ana ekran kutusu için App Group gerekir. İlk yükleme imzalama hatası verirse developer.apple.com →
Identifiers → App Groups altında `group.com.depodolu.app` oluştur, `com.depodolu.app` ve
`com.depodolu.app.widget` kimliklerine bağla, iş akışını yeniden çalıştır.

## Google Play
- [ ] Actions → **Android yayın paketi** → AAB'yi indir
- [ ] Mağaza girişi: [listing.md](listing.md), `screenshots/play/`, `icon-512.png`, `feature-graphic.png`
- [ ] App content formları:
  - Gizlilik politikası: https://github.com/ozkurtomer/depo-dolu/blob/main/docs/PRIVACY.md
  - Reklam: **yok**. Uygulama erişimi: **tüm özellikler girişsiz**.
  - İçerik derecelendirme: şiddet, cinsellik, kumar, kullanıcı içeriği vb. tümü **hayır**
  - Hedef kitle: **18 ve üzeri**
  - Haber uygulaması: hayır. Devlet uygulaması: **hayır**. Finans özelliği: yok.
  - Veri güvenliği: **Cihaz veya diğer kimlikler** toplanıyor (Firebase bildirim kimliği), amaç: uygulama işlevi,
    paylaşılmıyor, aktarımda şifreli. Konum cihazda işlenir, toplanmaz.
    Göndermeden önce [Firebase'in açıklamasıyla](https://firebase.google.com/docs/android/play-data-disclosure) karşılaştır.
- [ ] Kapalı test kanalı oluştur, AAB'yi yükle, test kullanıcılarını ekle (yeni kişisel hesap: 12 kişi, 14 gün)

## App Store
- [ ] Metinler [listing.md](listing.md), görseller `screenshots/ios/` (yalnızca iPhone)
- [ ] App Privacy: **Identifiers → Device ID**, amaç App Functionality, kimlikle ilişkilendirilmiyor, izleme yok
- [ ] App Privacy (1.0.3 ile): **Identifiers → Device ID**, **Usage Data → Product Interaction** ve **Location → Coarse Location**, amaç Analytics, kimlikle ilişkilendirilmiyor, izleme yok
- [ ] Play Veri güvenliği (1.0.3 ile): uygulama etkinliği, cihaz kimliği ve yaklaşık konum toplanıyor, amaç analiz; reklam kimliği kullanılmıyor
- [ ] Yaş derecelendirme: tüm sorular hayır. Fiyat: ücretsiz.
- [ ] Review notu: "No account needed. Pick any province on first launch."
- [ ] TestFlight'ta telefonda dene, sonra **Submit for Review**

## Sürüm notu
İlk sürüm: 81 ilde benzin, motorin ve LPG fiyatları, fiyat bildirimi, il sıralaması, ana ekran kutusu,
bakım hatırlatıcısı, depo ve yolculuk hesabı.

## Test kullanıcısı daveti (kopyala-gönder)
> Depo Dolu diye bir akaryakıt fiyatı uygulaması yaptım. Google Play yayını için 14 gün test edecek kişilere
> ihtiyacım var. Gmail adresini gönderirsen davet edeyim; linkten katılıp uygulamayı yüklemen ve 14 gün
> testten çıkmaman yeterli.
