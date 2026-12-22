# Mağaza yayını

## Android (Google Play)

1. **İmza anahtarı** (bir kez, kendi bilgisayarında). Dosyayı ve şifreyi yedekle, repoya koyma:
   ```bash
   keytool -genkeypair -v -keystore depodolu.jks -alias depodolu -keyalg RSA -keysize 2048 -validity 10000
   base64 -w0 depodolu.jks > depodolu.b64     # macOS: base64 -i depodolu.jks -o depodolu.b64
   ```
2. GitHub → Settings → Secrets and variables → Actions:
   `ANDROID_KEYSTORE_BASE64` (depodolu.b64 içeriği), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`depodolu`),
   `ANDROID_KEY_PASSWORD`, `GOOGLE_SERVICES_JSON`.
3. Actions → **Android yayın paketi** → Run workflow → `depo-dolu-play` dosyasını indir.
4. Play Console → uygulama oluştur → metinler [listing.md](listing.md), görseller `screenshots/play/`,
   `icon-512.png`, `feature-graphic.png`.
5. Kişisel hesap (13.11.2023 sonrası açıldıysa): önce **kapalı test**, en az 12 kişi, kesintisiz 14 gün;
   sonra "production access" başvurusu.

## iOS (App Store)

Mac ve Apple Developer hesabıyla [docs/IOS.md](../docs/IOS.md) adımları. Görseller: `screenshots/ios/` (6,9 inç).
App Privacy formu: veri toplanmıyor / izleme yok (bildirim için Firebase kimliği kullanılır; formdaki güncel
soruları Firebase'in yönergesine göre yanıtla).
