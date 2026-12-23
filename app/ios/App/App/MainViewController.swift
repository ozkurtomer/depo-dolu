import Capacitor
import UIKit
import WidgetKit

/// Uygulamanın kendi yerel eklentisini Capacitor'a tanıtır.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(DepoDoluWidgetPlugin())
    }
}

/// widget.service.ts ayar değişince bunu çağırır: kayıt ortak alana kopyalanır, kutu yenilenir.
@objc(DepoDoluWidgetPlugin)
public class DepoDoluWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DepoDoluWidgetPlugin"
    public let jsName = "DepoDoluWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "refresh", returnType: CAPPluginReturnPromise)
    ]

    @objc func refresh(_ call: CAPPluginCall) {
        // Capacitor Preferences kaydı; anahtar web tarafındaki settings.service.ts ile aynı.
        let settings = UserDefaults.standard.string(forKey: "CapacitorStorage.depodolu.settings.v1")
        UserDefaults(suiteName: "group.com.omerozkurt.depodolu")?.set(settings, forKey: "settings")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
