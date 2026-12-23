# Mağaza yayını: kaldığımız yer (24 Aralık 2026)

Uygulama ücretsiz, reklamsız. Uygulama kimliği: **`com.depodolu.app`**. Commit'ler doğrudan `main`'e, ayrı dal yok.

## Android: yapıldı
- İmza anahtarı ve GitHub sırları eklendi (`~/depodolu.jks` yedeklenmeli).
- Telefonda test APK'sında zam bildirimi çalıştı.
- AAB, Play Console'da (yeni e-posta ile açılan hesap) **kapalı testte incelemeye gönderildi**.
- Kalan: onaydan sonra katılım bağlantısını 12+ kişiye göndermek, 14 gün sonra üretim erişimi başvurusu.

## iOS: sırada (bu Mac'te, Xcode ile)
1. Firebase'e iOS uygulaması ekle (`com.depodolu.app`) → `GoogleService-Info.plist` indir. APNs anahtarını (.p8) Firebase'e yükle.
2. `cd app && npm ci && npm run ios` (Node 22, Xcode 26+).
3. Plist'i Xcode'da `App` hedefine ekle. `App` ve `DepoDoluWidget` hedeflerinde Signing → Team seç.
4. Gerçek iPhone'da dene: il seçimi, bildirim, ana ekran kutusu, bakım hatırlatıcısı.
5. App Store Connect'te uygulamayı oluştur; Product → Archive → Distribute → yükle.
6. Metin, görsel ve form cevapları: [store/KONTROL_LISTESI.md](../store/KONTROL_LISTESI.md). İncelemeye gönder.

iOS yeni kimlikle henüz derlenmedi (GitHub'da Mac makinesi bulunamadı) ve gerçek iPhone'da hiç denenmedi.
App Group imza hatası olursa: kontrol listesindeki nota bak.
