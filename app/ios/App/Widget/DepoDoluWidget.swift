import SwiftUI
import WidgetKit

private let appGroup = "group.com.omerozkurt.depodolu"
private let dataURL = "https://raw.githubusercontent.com/ozkurtomer/depo-dolu/main/data/latest.json"

struct PriceEntry: TimelineEntry {
    let date: Date
    let title: String
    let price: String
    let note: String
}

private struct Selection: Decodable {
    let city: String?
    let fuel: String?
}

private struct Latest: Decodable {
    struct City: Decodable {
        let name: String
        let benzin: Double?
        let motorin: Double?
        let lpg: Double?
    }
    let prices: [String: City]
}

private func fuelLabel(_ fuel: String) -> String {
    switch fuel {
    case "motorin": return "Motorin"
    case "lpg": return "LPG"
    default: return "Benzin"
    }
}

private func money(_ value: Double) -> String {
    let format = NumberFormatter()
    format.locale = Locale(identifier: "tr_TR")
    format.minimumFractionDigits = 2
    format.maximumFractionDigits = 2
    return (format.string(from: NSNumber(value: value)) ?? "\(value)") + " ₺"
}

/// Seçili ilin fiyatını getirir; internet yoksa son bilinen fiyatı "son veri" saatiyle gösterir.
private func load(completion: @escaping (PriceEntry) -> Void) {
    let store = UserDefaults(suiteName: appGroup)
    let raw = store?.string(forKey: "settings")?.data(using: .utf8)
    let selection = raw.flatMap { try? JSONDecoder().decode(Selection.self, from: $0) }
    guard let city = selection?.city else {
        completion(PriceEntry(date: Date(), title: "Depo Dolu", price: "–", note: "İl seçmek için dokun"))
        return
    }
    let fuel = selection?.fuel ?? "benzin"
    let key = "last.\(city).\(fuel)"

    func entry(_ name: String, _ price: Double, _ fetched: Date, fresh: Bool) -> PriceEntry {
        let time = DateFormatter.localizedString(from: fetched, dateStyle: .none, timeStyle: .short)
        return PriceEntry(date: Date(), title: "\(name) · \(fuelLabel(fuel))", price: money(price),
                          note: (fresh ? "Kontrol " : "Son veri ") + time)
    }

    func cached() -> PriceEntry {
        if let saved = store?.dictionary(forKey: key), let name = saved["name"] as? String,
           let price = saved["price"] as? Double, let at = saved["at"] as? Date {
            return entry(name, price, at, fresh: false)
        }
        return PriceEntry(date: Date(), title: "Depo Dolu", price: "–", note: "Fiyat alınamadı")
    }

    var request = URLRequest(url: URL(string: dataURL)!)
    request.cachePolicy = .reloadIgnoringLocalCacheData
    request.timeoutInterval = 15
    URLSession.shared.dataTask(with: request) { data, response, _ in
        guard (response as? HTTPURLResponse)?.statusCode == 200, let data = data,
              let found = (try? JSONDecoder().decode(Latest.self, from: data))?.prices[city],
              let price = fuel == "motorin" ? found.motorin : fuel == "lpg" ? found.lpg : found.benzin
        else {
            completion(cached())
            return
        }
        store?.set(["name": found.name, "price": price, "at": Date()] as [String: Any], forKey: key)
        completion(entry(found.name, price, Date(), fresh: true))
    }.resume()
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> PriceEntry {
        PriceEntry(date: Date(), title: "Depo Dolu", price: "–,–– ₺", note: "")
    }

    func getSnapshot(in context: Context, completion: @escaping (PriceEntry) -> Void) {
        load(completion: completion)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PriceEntry>) -> Void) {
        load { entry in
            let next = Date().addingTimeInterval(60 * 60)
            completion(Timeline(entries: [entry], policy: .after(next)))
        }
    }
}

struct PriceView: View {
    let entry: PriceEntry
    private let brand = Color(red: 14 / 255, green: 59 / 255, blue: 74 / 255)
    private let accent = Color(red: 242 / 255, green: 183 / 255, blue: 5 / 255)

    private var content: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(entry.title).font(.caption).fontWeight(.semibold).lineLimit(2).foregroundColor(.white.opacity(0.8))
            Text(entry.price).font(.system(size: 30, weight: .bold)).minimumScaleFactor(0.6).lineLimit(1).foregroundColor(accent)
            Text(entry.note).font(.caption2).foregroundColor(.white.opacity(0.7))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    var body: some View {
        if #available(iOSApplicationExtension 17.0, *) {
            content.containerBackground(brand, for: .widget)
        } else {
            content.padding().background(brand)
        }
    }
}

@main
struct DepoDoluWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "DepoDoluWidget", provider: Provider()) { entry in
            PriceView(entry: entry)
        }
        .configurationDisplayName("Depo Dolu")
        .description("Seçili ilin yakıt fiyatı.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
