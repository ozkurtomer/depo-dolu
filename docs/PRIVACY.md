# Gizlilik / Privacy — Depo Dolu (web, Android ve iOS)

Son güncelleme: 30 Aralık 2026

## Türkçe

Depo Dolu hesap ve reklam kullanmaz. Mobil uygulamalar isimsiz kullanım istatistiği toplar (aşağıda); Ayarlar'dan kapatabilirsin.

- **Seçimlerin cihazında kalır.** İl, yakıt, depo büyüklüğü, bildirim tercihi, fiyat alarmı, araçların ve yakıt defterindeki dolumlar cihazın yerel depolamasında saklanır; geliştiriciye gönderilmez (istisna: aşağıdaki istatistikte il ve yakıt seçimi). Yakıt defterini "Dışa aktar" ile kendin paylaşabilirsin.
- **Ana ekran kutusu (Android ve iOS) ve fiyat alarmı (Android):** Kutu eklediysen ya da alarm kurduysan telefon saatte bir herkese açık fiyat dosyasını indirir ve karşılaştırmayı cihazda yapar. Alarm bildirimi telefonun kendisi tarafından gösterilir; hiçbir sunucuya alarm bilgisi gitmez.
- **Bakım hatırlatıcısı:** Girdiğin muayene, sigorta, kasko ve yağ değişimi tarihleri yalnızca cihazında saklanır; bildirimleri telefonun kendisi kurar.
- **Web ziyaret sayacı (sadece web sitesi):** Web sayfalarında [GoatCounter](https://www.goatcounter.com/help/privacy) ile çerezsiz, toplu ziyaret sayımı yapılabilir: hangi sayfanın açıldığı, yönlendiren site, tarayıcı türü ve ülke. Kişiyi tanımlayan veri ya da çerez tutulmaz. Android uygulamasında bu sayaç yoktur.
- **Kullanım istatistiği (Android ve iOS):** Kaç kişinin uygulamayı açtığını ve geri döndüğünü görmek için Google Analytics for Firebase kullanılır. Google'a rastgele bir uygulama kimliği, açılış ve oturum bilgisi, cihaz modeli, işletim sistemi, dil, yaklaşık bölge (IP adresinden) ve seçtiğin il ile yakıt gider. Ad, e-posta, telefon, kesin konum ve reklam kimliği toplanmaz; veriler reklam için kullanılmaz. Veriler Google'ın yurt dışındaki sunucularında, Google'ın [gizlilik koşullarına](https://firebase.google.com/support/privacy) göre işlenir. Ayarlar → "İsimsiz kullanım istatistiği" ile kapatabilirsin.
- **Konum (isteğe bağlı):** "Konumumu kullan"a basarsan yaklaşık konumun bir kez okunur ve en yakın il cihazda bulunur. Konum saklanmaz ve gönderilmez. "Yakındaki istasyonlar" düğmesi telefonun harita uygulamasını açar; orada o uygulamanın gizlilik koşulları geçerlidir.
- **Fiyat verisi:** Uygulama herkese açık fiyat dosyalarını `raw.githubusercontent.com/ozkurtomer/depo-dolu` adresinden indirir. GitHub, normal ağ bağlantısı bilgilerini (IP adresi gibi) kendi koşullarına göre işler.
- **Bildirimler (Android ve iOS, isteğe bağlı):** Bildirimi açarsan uygulama Google Firebase Cloud Messaging'de `bursa_motorin` gibi bir konuya abone olur. Firebase, uygulama ilk açıldığında cihaza özel bir bildirim kimliği oluşturur ve Google'ın [gizlilik koşullarına](https://firebase.google.com/support/privacy) göre işler. Depo Dolu bu kimliği görmez ve saklamaz; fiyat değişince sadece konuya mesaj gönderir. Bildirimi kapatınca abonelik kaldırılır.
- **Telegram botu (isteğe bağlı):** [@depodolu_bot](https://t.me/depodolu_bot) kullanırsan, sana mesaj gönderebilmek için Telegram sohbet kimliğin ve seçtiğin il/yakıt Cloudflare D1 veritabanında saklanır. Bu bilgi bu repoya yazılmaz. `/durdur` kaydı siler.
- **Paylaşım:** "Paylaş" düğmesi telefonun paylaşım menüsünü açar; nereye gönderileceğini sen seçersin.
- Uygulamayı silmek cihazdaki tüm Depo Dolu verilerini siler.

Chrome eklentisinin gizlilik metni: [extension/PRIVACY.md](../extension/PRIVACY.md).

İletişim: [GitHub Issues](https://github.com/ozkurtomer/depo-dolu/issues)

## English

Depo Dolu has no accounts or ads. The mobile apps collect anonymous usage statistics with Google Analytics for Firebase: a random app instance ID, app opens and sessions, device model, operating system, language, approximate region (from the IP address) and your chosen province and fuel. No name, e-mail, phone number, precise location or advertising ID is collected, and the data is not used for ads. It is processed on Google's servers abroad under its [privacy terms](https://firebase.google.com/support/privacy). You can turn it off in Settings. Your province, fuel, tank size, notification choice, price alarm, vehicles and fuel log stay in local storage on your device. A home screen widget (Android and iOS) or price alarm (Android) downloads the public price file periodically and compares on the device; alarm notifications are shown locally. The website may count visits with cookie-free, aggregate [GoatCounter](https://www.goatcounter.com/help/privacy) analytics (page, referrer, browser type, country); no cookies or personal identifiers are stored, and the mobile apps do not include it. Public price files are downloaded from `raw.githubusercontent.com/ozkurtomer/depo-dolu`; GitHub processes ordinary connection data under its own terms.

Maintenance reminder dates (inspection, insurance, oil change) stay on your device and the notifications are scheduled locally.

If you tap "Use my location", your approximate location is read once and matched to the nearest province on the device; it is not stored or sent. "Stations nearby" opens your maps app, under that app's privacy terms.

If you turn on notifications in the mobile app, the app subscribes to a Firebase Cloud Messaging topic such as `bursa_motorin`. Firebase creates a device-specific messaging token when the app first starts and processes it under Google's [privacy terms](https://firebase.google.com/support/privacy). Depo Dolu never receives or stores that token; it only sends messages to the topic. Turning notifications off removes the subscription.

If you use the optional Telegram bot, your Telegram chat ID and chosen province/fuel are stored in Cloudflare D1 so the bot can message you. They are never written to this repository, and `/durdur` deletes them. Uninstalling the app deletes all of its local data.

Contact: [GitHub Issues](https://github.com/ozkurtomer/depo-dolu/issues)
