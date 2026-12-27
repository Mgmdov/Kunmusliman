import Foundation
import XCTest
final class PrayerSnapshotTests: XCTestCase {
    let now = Date(timeIntervalSince1970: 1780000000)
    func sample() -> PrayerSnapshot { .init(city: "Грозный", district: "", source: "Расписание", timezone: "Europe/Moscow", events: [.init(key: "Fajr", name: "Фаджр", at: (now.timeIntervalSince1970+600)*1000, time: "05:00"),.init(key: "Dhuhr", name: "Зухр", at: (now.timeIntervalSince1970+3600)*1000, time: "12:30")]) }
    func testScheduling() { let s = sample(); XCTAssertNotNil(s.checked(now: now)); XCTAssertEqual(s.next(after: now)?.key, "Fajr"); XCTAssertEqual(s.upcoming(after: now.addingTimeInterval(400), lead: 5).map(\.key), ["Dhuhr"]); XCTAssertNil(s.next(after: now.addingTimeInterval(4000))) }
    func testInvalidSchedule() { let s = sample(); XCTAssertNil(PrayerSnapshot(city: s.city, district: s.district, source: s.source, timezone: "invalid", events: s.events).checked(now: now)); XCTAssertNil(PrayerSnapshot(city: s.city, district: s.district, source: s.source, timezone: s.timezone, events: Array(s.events.reversed())).checked(now: now)); XCTAssertNil(s.checked(now: now.addingTimeInterval(10*86400))) }
}
