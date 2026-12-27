import Foundation

struct PrayerEvent: Codable, Equatable, Identifiable {
    let key: String
    let name: String
    let at: Double
    let time: String
    var date: Date { Date(timeIntervalSince1970: at / 1000) }
    var id: String { "\(key)-\(Int64(at))" }
}
struct PrayerSnapshot: Codable, Equatable {
    let city: String
    let district: String
    let source: String
    let timezone: String
    let events: [PrayerEvent]
    static let keys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]
    var location: String { [city, district].filter { !$0.isEmpty }.joined(separator: " · ") }
    func checked(now: Date = Date()) -> PrayerSnapshot? {
        guard !city.isEmpty, city.count <= 120, district.count <= 120, !source.isEmpty, source.count <= 250,
              TimeZone(identifier: timezone) != nil, !events.isEmpty, events.count <= 10 else { return nil }
        var ids = Set<String>(), previous = -Double.infinity
        for e in events {
            guard Self.keys.contains(e.key), e.name.count <= 30, !e.name.isEmpty, e.at.isFinite, e.at > 0,
                  e.at > previous, abs(e.date.timeIntervalSince(now)) <= 3 * 86400,
                  e.time.range(of: #"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$"#, options: .regularExpression) != nil,
                  ids.insert(e.id).inserted else { return nil }
            previous = e.at
        }
        return self
    }
    func next(after date: Date) -> PrayerEvent? { events.first { $0.date > date } }
    func upcoming(after date: Date, lead: Int) -> [PrayerEvent] {
        events.filter { $0.date.addingTimeInterval(-Double(lead * 60)) > date }
    }
}
struct PrayerStore {
    static let group = "group.com.kunmusliman.app"
    static let key = "kunPrayerSnapshotV1"
    static var defaults: UserDefaults { UserDefaults(suiteName: group) ?? .standard }
    static func read() -> PrayerSnapshot? {
        guard let data = defaults.data(forKey: key) else { return nil }
        return (try? JSONDecoder().decode(PrayerSnapshot.self, from: data))?.checked()
    }
    static func save(_ value: PrayerSnapshot) { if let data = try? JSONEncoder().encode(value) { defaults.set(data, forKey: key) } }
    static func clear() { defaults.removeObject(forKey: key) }
}
