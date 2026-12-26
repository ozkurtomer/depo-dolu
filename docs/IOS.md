# iOS uygulaması

Android ile aynı Angular + Ionic kod, Capacitor 8 ile (`app/ios`). Uygulama kimliği: `com.depodolu.app`, en düşük iOS 15.

Android'den farkı: arka planda fiyat alarmı yok. Ana ekran kutusu var (`app/ios/App/Widget`, App Group
`group.com.depodolu.app` kullanır). Konu bildirimleri aşağıdaki kurulumdan sonra çalışır.

## Gerekenler
- Mac ve Xcode 26 veya daha yeni
- Apple Developer üyeliği (yıllık 99 $)

## Çalıştırma
```bash
cd app
npm install
npm run ios
```

## Bildirimler
1. Firebase Console → aynı proje → **iOS uygulaması ekle**, bundle ID `com.depodolu.app`.
2. İndirdiğin `GoogleService-Info.plist` dosyasını Xcode'da `App` klasörüne sürükle ("Add to target: App" işaretli). Dosya `.gitignore` içinde; proje onu beklediği için bu dosya olmadan derlenmez. Depoyu yeni klonladıysan önce `cd app && npm ci && npm run build && npx cap sync ios` çalıştır.
3. Apple Developer → **Keys** → APNs anahtarı (.p8) oluştur, Firebase → Project settings → Cloud Messaging'e yükle.
4. Xcode → **Signing & Capabilities**: `App` ve `DepoDoluWidget` hedeflerinin ikisinde de ekibini seç. Bildirim ve App Group
   ayarları projede hazır.
5. Bildirimleri gerçek iPhone'da dene.

## App Store
1. Xcode → **Product → Archive** → **Distribute App**.
2. App Store Connect'te gizlilik politikası adresi: `https://github.com/ozkurtomer/depo-dolu/blob/main/docs/PRIVACY.md`.
3. Her yüklemede **Build** numarasını artır.
