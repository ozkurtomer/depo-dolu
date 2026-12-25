# Mağaza yayını: kaldığımız yer (25 Aralık 2026)

Uygulama ücretsiz, reklamsız. Uygulama kimliği: **`com.depodolu.app`**. Commit'ler doğrudan `main`'e, ayrı dal yok.

## Android: yapıldı
- İmza anahtarı ve GitHub sırları eklendi (`~/depodolu.jks` yedeklenmeli).
- Telefonda test APK'sında zam bildirimi çalıştı.
- AAB, Play Console'da (yeni e-posta ile açılan hesap) **kapalı testte incelemeye gönderildi**.
- Kalan: onaydan sonra katılım bağlantısını 12+ kişiye göndermek, 14 gün sonra üretim erişimi başvurusu.

## iOS: App Store incelemesinde (25 Aralık 2026)
- Firebase'de iOS uygulaması ve APNs anahtarı ayarlandı. App Group ve widget kimliği Apple'da elle oluşturuldu.
- Gerçek iPhone'da denendi, çalıştı.
- **1.0 (build 1)** Xcode'dan yüklendi ve incelemeye gönderildi.
- Kalan:
  - Onay gelirse sürüm sayfasında **Release This Version** (elle yayın seçildiyse).
  - iPhone'a bildirimin gerçekten geldiğini doğrula: Actions → **Test bildirimi gönder**.
  - App Store Connect → Xcode Cloud'da yanlışlıkla açılan **Default** iş akışını kapat (kapatılmadıysa).

## iOS'ta yeni sürüm yüklemek
`GoogleService-Info.plist` repoda yok; Xcode'da `App` hedefine ekli olmalı. Her yüklemede build numarasını artır
(`app` klasöründen):

```bash
npm ci && npm run build && npx cap sync ios
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath ~/Desktop/DepoDolu.xcarchive -allowProvisioningUpdates CURRENT_PROJECT_VERSION=2 archive
open ~/Desktop/DepoDolu.xcarchive   # Distribute App → App Store Connect
```

App Store görselleri: repodakiler 1290×2796. Yükleme sırasında 6,5" için 1284×2778, 6,3" için 1179×2556
boyutları da istendi; bunlar aynı görsellerin küçültülmüş hali.
