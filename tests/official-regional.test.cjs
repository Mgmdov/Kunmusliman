const test=require('node:test');
const assert=require('node:assert/strict');
const {regionalPrayerEvents}=require('../_prayer-push-backend/lib/regional.cjs');
const day='2026-12-27',row={date:day,fajr:'06:07',sunrise:'07:26',dhuhr:'12:30',asr:'14:20',maghrib:'16:30',isha:'17:59'};
const payload={city:'grozny',year:2026,month:12,data:[row]};
test('push event timestamps equal exact verified Grozny day, Sunrise excluded',()=>{
 const events=regionalPrayerEvents(payload,'grozny',day);assert.equal(events.length,5);
 assert.equal(events.find(x=>x.key==='Dhuhr').at,Date.parse(day+'T12:30:00+03:00'));
 assert.equal(events.find(x=>x.key==='Fajr').at,Date.parse(day+'T06:07:00+03:00'));
 assert.equal(events.some(x=>x.key==='Sunrise'),false);
});
test('bad Assolat day is entirely rejected, unsupported cities and stale dates do not send push',()=>{
 const bad={...payload,year:2026,month:5,data:[{...row,date:'2026-05-01',dhuhr:'13:10'}]};
 assert.equal(regionalPrayerEvents(bad,'grozny','2026-05-01'),null);
 for(const city of ['moscow','beno_yurt','naursky'])assert.equal(regionalPrayerEvents({...payload,city},city,day),null);
 assert.equal(regionalPrayerEvents(payload,'grozny','2027-01-01'),null);
});
