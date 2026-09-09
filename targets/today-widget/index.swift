import WidgetKit
import SwiftUI

// MARK: - Datos compartidos (los escribe la app con ExtensionStorage)

private let appGroup = "group.com.comandpos.manager"
private let storageKey = "today"

struct TodaySnapshot: Decodable {
  let sales: Double
  let invoices: Int
  let avgTicket: Double
  let deltaPct: Double?
  let openBoxes: Int
  let label: String
  let date: String
  let updatedAt: String

  static let sample = TodaySnapshot(
    sales: 184_320, invoices: 96, avgTicket: 1_920, deltaPct: 12.4,
    openBoxes: 2, label: "E&L Food Service", date: "2026-09-09", updatedAt: "2026-09-09T14:05:00Z"
  )

  static func load() -> TodaySnapshot? {
    guard
      let raw = UserDefaults(suiteName: appGroup)?.string(forKey: storageKey),
      let data = raw.data(using: .utf8)
    else { return nil }
    return try? JSONDecoder().decode(TodaySnapshot.self, from: data)
  }
}

struct TodayEntry: TimelineEntry {
  let date: Date
  let snapshot: TodaySnapshot?
}

struct TodayProvider: TimelineProvider {
  func placeholder(in context: Context) -> TodayEntry {
    TodayEntry(date: Date(), snapshot: .sample)
  }
  func getSnapshot(in context: Context, completion: @escaping (TodayEntry) -> Void) {
    completion(TodayEntry(date: Date(), snapshot: context.isPreview ? .sample : TodaySnapshot.load()))
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<TodayEntry>) -> Void) {
    // Sin red: la app recarga el widget al publicar datos. Re-render cada 15 min
    // solo para refrescar la hora relativa.
    let entry = TodayEntry(date: Date(), snapshot: TodaySnapshot.load())
    completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(15 * 60))))
  }
}

// MARK: - Formato

private func money(_ value: Double) -> String {
  let f = NumberFormatter()
  f.numberStyle = .currency
  f.locale = Locale(identifier: "es_DO")
  f.currencyCode = "DOP"
  f.maximumFractionDigits = 0
  return f.string(from: NSNumber(value: value)) ?? "RD$\(Int(value))"
}

private func compact(_ value: Double) -> String {
  if value >= 1_000_000 { return String(format: "RD$%.1fM", value / 1_000_000) }
  if value >= 1_000 { return String(format: "RD$%.0fK", value / 1_000) }
  return money(value)
}

private func timeLabel(_ iso: String) -> String {
  let parser = ISO8601DateFormatter()
  parser.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
  let date = parser.date(from: iso) ?? ISO8601DateFormatter().date(from: iso)
  guard let date else { return "" }
  let f = DateFormatter()
  f.dateFormat = "h:mm a"
  f.locale = Locale(identifier: "es_DO")
  return f.string(from: date)
}

// Paleta del theme de la app (colors.ts).
private extension Color {
  static let cpText = Color(red: 0.039, green: 0.039, blue: 0.043)     // #0A0A0B
  static let cpDim = Color(red: 0.361, green: 0.361, blue: 0.400)      // #5C5C66
  static let cpMuted = Color(red: 0.443, green: 0.443, blue: 0.478)    // #71717A
  static let cpPrimary = Color(red: 0.063, green: 0.725, blue: 0.506)  // #10B981
  static let cpDanger = Color(red: 0.937, green: 0.267, blue: 0.267)   // #EF4444
  static let cpSurface = Color.white
}

// MARK: - Vista

struct TodayWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: TodayEntry

  var body: some View {
    Group {
      if let s = entry.snapshot {
        content(s)
      } else {
        empty
      }
    }
    .containerBackground(for: .widget) { Color.cpSurface }
    .widgetURL(URL(string: "comandposmanager://today"))
  }

  private var empty: some View {
    VStack(spacing: 4) {
      Text("ComandPOS").font(.caption).fontWeight(.bold).foregroundStyle(Color.cpMuted)
      Text("Abre la app para cargar el día").font(.caption2).foregroundStyle(Color.cpDim).multilineTextAlignment(.center)
    }
  }

  @ViewBuilder
  private func content(_ s: TodaySnapshot) -> some View {
    VStack(alignment: .leading, spacing: family == .systemSmall ? 4 : 6) {
      HStack {
        Text("VENTAS HOY").font(.system(size: 10, weight: .bold)).foregroundStyle(Color.cpMuted).kerning(0.6)
        Spacer(minLength: 4)
        if family != .systemSmall {
          Text(s.label).font(.system(size: 10)).foregroundStyle(Color.cpMuted).lineLimit(1)
        }
      }
      Text(family == .systemSmall ? compact(s.sales) : money(s.sales))
        .font(.system(size: family == .systemSmall ? 24 : 28, weight: .heavy))
        .foregroundStyle(Color.cpText)
        .minimumScaleFactor(0.7)
        .lineLimit(1)
      if let d = s.deltaPct {
        HStack(spacing: 3) {
          Image(systemName: d >= 0 ? "arrow.up.right" : "arrow.down.right").font(.system(size: 10, weight: .bold))
          Text(String(format: "%.1f%% vs ayer", abs(d))).font(.system(size: 11, weight: .bold))
        }
        .foregroundStyle(d >= 0 ? Color.cpPrimary : Color.cpDanger)
      }
      Spacer(minLength: 0)
      if family == .systemSmall {
        Text("\(s.invoices) fact. · \(s.openBoxes) cajas").font(.system(size: 10)).foregroundStyle(Color.cpDim).lineLimit(1)
      } else {
        HStack {
          Text("\(s.invoices) facturas · ticket \(money(s.avgTicket))").font(.system(size: 11)).foregroundStyle(Color.cpDim).lineLimit(1)
          Spacer(minLength: 4)
          Text("\(s.openBoxes) cajas · \(timeLabel(s.updatedAt))").font(.system(size: 10)).foregroundStyle(Color.cpMuted).lineLimit(1)
        }
      }
    }
  }
}

// MARK: - Widget

struct TodayWidget: Widget {
  let kind = "ComandPOSTodayWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: TodayProvider()) { entry in
      TodayWidgetView(entry: entry)
    }
    .configurationDisplayName("Hoy")
    .description("Ventas del día, facturas y cajas abiertas.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

@main
struct ComandPOSWidgetBundle: WidgetBundle {
  var body: some Widget {
    TodayWidget()
  }
}
