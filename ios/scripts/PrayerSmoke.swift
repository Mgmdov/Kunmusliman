import Foundation
@main struct PrayerSmoke {
    static func main() {
        let now = Date(timeIntervalSince1970: 1780000000)
        let first = PrayerEvent(key:"Fajr",name:"Фаджр",at:(now.timeIntervalSince1970+600)*1000,time:"05:00")
        let second = PrayerEvent(key:"Dhuhr",name:"Зухр",at:(now.timeIntervalSince1970+3600)*1000,time:"12:30")
        let s = PrayerSnapshot(city:"Грозный",district:"",source:"Расписание",timezone:"Europe/Moscow",events:[first,second])
        precondition(s.checked(now:now) != nil)
        precondition(s.next(after:now)?.key == "Fajr")
        precondition(s.upcoming(after:now.addingTimeInterval(400),lead:5).map(\.key) == ["Dhuhr"])
        precondition(s.next(after:now.addingTimeInterval(4000)) == nil)
        precondition(s.checked(now:now.addingTimeInterval(10*86400)) == nil)
        precondition(PrayerSnapshot(city:s.city,district:s.district,source:s.source,timezone:"not-a-zone",events:s.events).checked(now:now) == nil)
        precondition(PrayerSnapshot(city:s.city,district:s.district,source:s.source,timezone:s.timezone,events:[second,first]).checked(now:now) == nil)
        let data = try! JSONEncoder().encode(s); precondition((try! JSONDecoder().decode(PrayerSnapshot.self,from:data)) == s)
        print("8 prayer scheduling and validation checks passed")
    }
}
