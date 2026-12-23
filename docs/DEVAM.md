# Mağaza yayını: kaldığımız yer (23 Aralık 2026)

Hedef: hafta sonu yayın. Uygulama ücretsiz, reklamsız.

## Durum
- Alt menü, il sıralaması, bakım hatırlatıcısı, kullanıcı tercihleri, iPhone ve Android ana ekran kutusu `main`'de.
- CI (Android ve iOS simülatör derlemesi dahil) geçti. Android APK telefonda bir kez denendi (sonraki özelliklerden önce).
- Mağaza metinleri, görseller ve form cevapları hazır: [store/](../store/KONTROL_LISTESI.md).
- **Zam bildirimi henüz çalışmıyor:** `GOOGLE_SERVICES_JSON` eklenmedi.
- iOS yükleme iş akışı gerçek Apple anahtarlarıyla denenmedi; iPhone'da cihaz denemesi yapılmadı.

Commit'ler doğrudan `main`'e, ayrı dal açılmadan.

## Mac'te ilk kurulum
Xcode 26+ (App Store'dan) ve [Homebrew](https://brew.sh) gerekir.
```bash
brew install node gh openjdk@21
export PATH="$(brew --prefix openjdk@21)/bin:$PATH"   # keytool için
gh auth login
git clone https://github.com/ozkurtomer/depo-dolu.git && cd depo-dolu/app
npm ci
npm run ios        # derler, iOS projesine kopyalar ve Xcode'u açar
```

## Sırayla yapılacaklar
1. Google Play ve Apple Developer hesapları.
2. Firebase'de Android ve iOS uygulaması ekle (`com.omerozkurt.depodolu`), iki yapılandırma dosyasını indir, APNs anahtarını yükle.
3. Android sırları: `bash store/android-sirlar.sh ~/Downloads/google-services.json`
4. iPhone'da dene ([IOS.md](IOS.md)), sonra App Store'a gönder.
5. Actions → **Android yayın paketi** → Play Console'a yükle.

Ayrıntılar ve form cevapları: [store/KONTROL_LISTESI.md](../store/KONTROL_LISTESI.md).

## Yayından sonraya
Angular 19 → 22 yükseltmesi (`npm audit` uyarıları), EPDK'ya veri kullanımı için e-posta, istenirse "Geliştirici" bölümü.
