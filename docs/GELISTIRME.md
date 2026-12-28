# Depo Dolu

Türkiye'nin il bazında akaryakıt fiyatları (Petrol Ofisi, kaynak: EPDK). Web, Android, iOS, Chrome eklentisi, Telegram botu ve açık JSON verisi tek depoda. Uygulama kimliği `com.depodolu.app`. Depo herkese açık: anahtar, şifre ve kişisel bilgi commit'leme.

## Yapı

| Klasör | İçerik |
| --- | --- |
| `app/` | Angular 19 + Ionic + Capacitor 8. Web ve mobil ortak kod `src/`; yerel projeler `android/`, `ios/` |
| `collector/` | .NET 8 fiyat toplayıcı ve bildirim gönderici (üretimde NuGet bağımlılığı yok) |
| `data/` | Toplayıcının ürettiği JSON; web uygulaması bunu canlı okur |
| `bot/` | Telegram botu (Cloudflare Worker + D1) |
| `extension/` | Chrome eklentisi (Manifest V3, derleme yok) |
| `packages/depodolu/` | JS istemci paketi |
| `store/` | Mağaza metinleri, görselleri ve tanıtım |
| `tools/` | Depo yardımcı betikleri |

Ayrıntı: `docs/ANDROID.md`, `docs/IOS.md`, `docs/OPERATIONS.md`, `docs/API.md`.

## Komutlar

```bash
# app/ içinde (Node 22.18+)
npm ci
npm start            # http://localhost:4200, yerel data/ kullanır
npm test
npm run build
npm run android      # derle, eşitle, Android Studio'yu aç
npm run ios          # derle, eşitle, Xcode'u aç

# depo kökünde
dotnet test collector/DepoDolu.sln
dotnet run --project collector/DepoDolu.Collector -- --data .local-data --dry-run
node --test bot/test/*.test.js
node --test packages/depodolu/test/*.test.mjs
node --test tools/health_check.test.mjs

# extension/ içinde
npm test && npm run check
```

Yalnız .NET 10 kurulu bir makinede toplayıcı komutlarının başına `DOTNET_ROLL_FORWARD=Major` ekle (proje `net8.0`).

## Dikkat

- **Push etmeden önce `git pull --rebase`.** GitHub Actions günde iki kez `data/`, `README.md` ve `README.en.md` dosyalarına commit atar.
- `data/` içindeki fiyatları ve README'deki `FIYATLAR` işaretleri arasını elle değiştirme.
- `main`'e giden `app/**` değişikliği web sürümünü kendiliğinden yayınlar (`pages.yml`).
- Toplayıcıyı yerelde `--dry-run` ile çalıştır. `--test`, `collect.yml` ve `detect.yml` gerçek kullanıcılara mesaj gönderebilir.
- `google-services.json` ve `GoogleService-Info.plist` depoda yok. iOS projesi plist olmadan derlenmez; Android derlenir ama bildirim çalışmaz.
- İl anahtarlarını (slug) ve açık API alanlarını değiştirme; web, mobil, eklenti ve dış kullanıcılar bunlara bağlı.
- `app/package.json` içindeki `schema-utils` override'ını kaldırma (nedeni `docs/OPERATIONS.md`).
- Simge gibi adı değişmeyen bir web dosyası güncellenirse `app/public/sw.js` içindeki `CACHE` değerini artır.
- `docs/DEVAM.md` tarihli bir nottur; oradaki durum ve derleme numarası eski olabilir.

## Kurallar

- Arayüz Türkçe ve İngilizce; yeni metin eklerken `app/src/app/i18n.ts` dosyasını da güncelle.
- Commit'ler doğrudan `main`'e; mesaj Türkçe ve başında emoji. Yalnız belge ya da görsel değişikliğinde `[skip ci]`.
- Sürüm `ANA.ALT.YAMA+DERLEME` (ör. `1.0.1+4`), Android ve iOS'ta aynı. DERLEME her mağaza yüklemesinde 1 artar, sıfırlanmaz. Güncellenecek yerler: `app/android/app/build.gradle`, `app/ios/App/App.xcodeproj` (uygulama ve widget), `app/package.json`.
- Mağaza paketleri GitHub Actions'tan elle üretilir: `release-android.yml` (imzalı AAB). iOS GitHub'da derlenmez (CI işi kaldırıldı, `release-ios.yml` devre dışı); iOS paketi Mac'ten `xcodebuild` ile yüklenir.
