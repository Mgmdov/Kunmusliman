const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(dir,'data/prayer-geo/regional-official.json')));
const resolver=fs.readFileSync(path.join(dir,'js/modules/prayer-regional-snapshots.js'),'utf8'),code=fs.readFileSync(path.join(dir,'js/modules/prayer.js'),'utf8');
const mos={city:'Москва',regionCode:'RU-MOW',lat:55.75204,lng:37.61781,method:'14',school:'0'},makh={city:'Махачкала',regionCode:'OTHER',lat:42.97782,lng:47.50027,method:'14',school:'0'},groz={city:'Грозный',regionCode:'RU-CE',lat:43.31195,lng:45.68895,method:'14',school:'0'};
function app(start='2026-12-28T10:00:00+03:00'){
 const els={},store=new Map(),fetches=[];const el=id=>els[id]||=( {addEventListener(){}} );
 let c=vm.createContext({AbortController,URLSearchParams,CustomEvent:class{},window:{addEventListener(){}},document:{getElementById:el,addEventListener(){},dispatchEvent(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},setTimeout(){},clearTimeout(){},Date:class extends Date{static now(){return Date.parse(c.time)}},time:start,fetch:async(url)=>{
  fetches.push(url);if(url.includes('regional-official'))return {ok:true,json:async()=>data};if(url.includes('assolat.ru')||url.includes('moscow-official'))return {ok:false};
  const day=new URL(url).pathname.split('/').pop(),iso=day.split('-').reverse().join('-'),timings={Fajr:'05:01',Sunrise:'07:00',Dhuhr:'11:01',Asr:'14:00',Maghrib:'16:00',Isha:'18:00'};
  for(const k in timings)timings[k]=iso+'T'+timings[k]+':00+03:00';return {ok:true,json:async()=>({code:200,data:{date:{gregorian:{date:day}},meta:{timezone:'Europe/Moscow'},timings}})};
 }});
 vm.runInContext(resolver,c);vm.runInContext(code,c);return {c,el,store,fetches,set:(p)=>c.fetchPrayerByCoords(p.lat,p.lng,p.city,'Россия',false,p.regionCode),snap:()=>c.window.KunPrayerScheduleUI.snapshot()};
}
test('exact dates, identity, all six regional cities, invalid times, and overrides',()=>{
 const {c}=app(),r=c.KunRegionalPrayerSnapshots;for(const name of ['Грозный','Ачхой-Мартан','Гудермес','Наурская','Шали','Урус-Мартан'])a.equal(r.resolve(data,{...groz,city:name},'28-12-2026').timings.Dhuhr,'2026-12-28T12:30:00+03:00');
 a.equal(r.resolve(data,mos,'28-12-2026').meta.regionalSnapshot,'moscow-council');a.equal(r.resolve(data,mos,'29-12-2026')?.timings.Fajr,'2026-12-29T06:39:00+03:00');a.equal(r.resolve(data,mos,'01-01-2027'),null);
 a.ok(r.resolve(data,makh,'31-12-2026'));a.equal(r.resolve(data,makh,'01-01-2027'),null);a.equal(r.resolve(data,{...makh,lat:40},'28-12-2026'),null);
 for(const p of [groz,makh,mos])for(const override of [{school:'1'},{method:'3'},{sourceMode:'calculated'}])a.equal(r.resolve(data,{...p,...override},'28-12-2026'),null);
 const broken=structuredClone(data);broken.datasets[0].rows[27].times.dhuhr='11:00';a.equal(r.resolve(broken,groz,'28-12-2026'),null);
});
test('Moscow uses dated official today and published local tomorrow, no new push support',async()=>{
 const x=app();await x.set(mos);const s=x.snap();a.match(s.source.name,/Совет муфтиев/);a.equal(s.source.date,'2026-12-28');a.equal(s.source.backgroundUnavailable,true);a.equal(x.c.window.kunPrayerPushCity(),null);a.match(x.el('locationText').textContent,/завтра — местное расписание/);a.equal(s.timings.Dhuhr,data.datasets[2].rows[0].times.dhuhr);
});
test('Makhachkala month stays available offline after cache, January is not invented',async()=>{
 const x=app();await x.set(makh);a.match(x.snap().source.name,/Махачкалы/);a.equal(x.c.window.kunPrayerPushCity(),null);x.c.fetch=async()=>{throw Error('offline')};x.c.time='2026-12-30T10:00:00+03:00';await x.set(makh);a.equal(x.snap().source.date,'2026-12-30');a.equal(x.snap().timings.Dhuhr,data.datasets[1].rows[29].times.dhuhr);x.c.time='2027-01-01T10:00:00+03:00';await x.set(makh);a.equal(x.snap().source.kind,'unavailable');
});
test('active previous background grant cannot select frontend-only snapshot even with cached record',async()=>{
 const x=app();await x.set(makh);a.equal(x.snap().source.kind,'official');x.store.set('__kun_prayer_push_v2',JSON.stringify({active:true,until:Date.parse('2027-01-01T00:00:00+03:00')}));await x.set(makh);a.equal(x.snap().source.kind,'calculated');a.equal(x.snap().timings.Dhuhr,'11:01');x.store.delete('__kun_prayer_push_v2');await x.set(makh);a.equal(x.snap().source.kind,'official');
});
test('existing 5 city online Assolat is unchanged; explicit calculation does not force Dhuhr',async()=>{
 const x=app(),old=x.c.fetch;let enabled=true;x.c.fetch=async url=>url.includes('assolat.ru')&&enabled?{ok:true,json:async()=>({city:'grozny',year:2026,month:12,data:data.datasets[0].rows.map(r=>({date:r.date,...r.times}))})}:old(url);
 await x.set(groz);a.equal(x.snap().source.kind,'official');a.equal(x.c.window.kunPrayerPushCity(),'grozny');
 x.el('asrSchoolSelect').value='1';await x.set(groz);a.equal(x.snap().source.kind,'calculated');a.equal(x.snap().timings.Dhuhr,'11:01');
 x.el('asrSchoolSelect').value='0';x.store.set('kunPrayerSourceModeV120','calculated');await x.set(groz);a.equal(x.snap().timings.Dhuhr,'11:01');
});
test('five-city saved snapshot is local-only without implying matching backend schedule',async()=>{
 const x=app();await x.set(groz);a.equal(x.snap().source.kind,'official');a.match(x.snap().source.name,/региональный календарь/);a.equal(x.snap().source.backgroundUnavailable,true);a.equal(x.c.window.kunPrayerPushCity(),null);
});
test('uncertain stop retains guard; only locally cleared consent permits new local schedule',async()=>{
 const x=app();const rec={active:false,deliveryMayContinue:true,installation:'a'.repeat(40),revision:1,until:Date.parse('2027-01-01T00:00:00+03:00')};
 for(const p of [mos,makh]){x.store.set('__kun_prayer_push_v2',JSON.stringify(rec));await x.set(p);a.equal(x.snap().source.kind,'calculated');a.equal(x.snap().timings.Dhuhr,'11:01');}
 const old={...rec};delete old.deliveryMayContinue;x.store.set('__kun_prayer_push_v2',JSON.stringify(old));await x.set(mos);a.equal(x.snap().source.kind,'calculated');
 x.store.set('__kun_prayer_push_v2',JSON.stringify({...rec,deliveryMayContinue:false}));await x.set(mos);a.equal(x.snap().source.kind,'official');a.match(x.snap().source.name,/Совет муфтиев/);
});
test('existing five live Assolat slots are exactly equal to backend scheduler',async()=>{
 const backend=require('../_prayer-push-backend/lib/regional.cjs');
 for(const city of ['grozny','achkhoy','gudermes','shali','urus_martan']){
   const payload={city,year:2026,month:12,data:data.datasets[0].rows.map(r=>({date:r.date,...r.times}))};
   const slots=backend.regionalPrayerEvents(payload,city,'2026-12-28');
   a.equal(slots.length,5);for(const slot of slots)a.equal(slot.at,Date.parse('2026-12-28T'+data.datasets[0].rows[27].times[slot.key.toLowerCase()]+':00+03:00'));
 }
 for(const city of ['moscow','makhachkala','naursky'])a.equal(backend.regionalPrayerEvents({city,year:2026,month:12,data:[]},city,'2026-12-28'),null);
});

test('Moscow at 23:12: tomorrow Fajr is 06:39 everywhere, with date label and source',async()=>{const x=app('2026-12-28T23:12:46+03:00');await x.set(mos);const s=x.snap();a.equal(s.next.time,'06:39');a.equal(s.next.at,Date.parse('2026-12-29T06:39:00+03:00'));a.equal(x.el('nextPrayerTime').textContent,'06:39');a.match(x.el('nextPrayerName').textContent,/завтра/i);a.equal(x.el('homeFajr').textContent,'06:39');a.equal(x.el('homeDhuhr').textContent,'12:37');a.equal(x.el('dhuhrTime').textContent,'12:37');a.equal(s.timings.Dhuhr,'12:36');a.equal(s.display.timings.Dhuhr,'12:37');a.equal(s.display.source.date,'2026-12-29');a.equal(x.c.window.kunPrayerPushCity(),null);});

test('Moscow local timetable is labelled local, not a confirmed official source; January fallback is labelled calculated',async()=>{const x=app('2026-12-31T23:12:46+03:00');await x.set(mos);const s=x.snap();a.equal(s.source.kind,'local');a.match(s.source.name,/Umma/);a.equal(s.source.date,'2026-12-31');a.equal(s.next.time,'05:01');a.equal(x.el('homeFajr').textContent,'05:01');a.equal(x.el('fajrTime').textContent,'05:01');a.match(x.el('nextPrayerName').textContent,/завтра/);a.match(x.el('locationText').textContent,/01\.01\.2027/);a.equal(s.display.source.kind,'calculated');});
