import SwiftUI
import WidgetKit
struct PrayerEntry: TimelineEntry {
    let date: Date
    let location: String
    let event: PrayerEvent?
}
struct PrayerProvider: TimelineProvider {
    func placeholder(in context: Context) -> PrayerEntry { .init(date: .now, location: "KunMusliman", event: nil) }
    func getSnapshot(in context: Context, completion: @escaping (PrayerEntry) -> Void) { completion(entry(at: .now, schedule: PrayerStore.read())) }
    private func entry(at date: Date, schedule: PrayerSnapshot?) -> PrayerEntry { .init(date: date, location: schedule?.location ?? "KunMusliman", event: schedule?.next(after: date)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<PrayerEntry>) -> Void) {
        let now = Date(), schedule = PrayerStore.read()
        var entries = [entry(at: now, schedule: schedule)]
        for event in schedule?.events.filter({ $0.date > now }) ?? [] { entries.append(entry(at: event.date.addingTimeInterval(1), schedule: schedule)) }
        completion(Timeline(entries: entries, policy: .after(entries.last!.date.addingTimeInterval(900))))
    }
}
struct PrayerWidgetView: View {
    let entry: PrayerEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Label("KunMusliman", systemImage: "moon.stars").font(.caption2.bold()).foregroundStyle(.yellow)
            Text(entry.location).font(.caption).lineLimit(1)
            if let e = entry.event { Text(e.name).font(.headline); Text(e.time).font(.system(size: 31, weight: .semibold, design: .rounded)).monospacedDigit(); Text(e.date, style: .relative).font(.caption2).foregroundStyle(.secondary) }
            else { Text("Обновите время намаза в приложении").font(.caption).foregroundStyle(.secondary) }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).containerBackground(for: .widget) { Color(red: 0.05, green: 0.10, blue: 0.08) }.foregroundStyle(.white)
    }
}
@main struct PrayerWidget: Widget {
    var body: some WidgetConfiguration { StaticConfiguration(kind: "KunMuslimanPrayer", provider: PrayerProvider()) { PrayerWidgetView(entry: $0) }.configurationDisplayName("Ближайший намаз").description("Время и место из вашего KunMusliman").supportedFamilies([.systemSmall, .systemMedium]) }
}
