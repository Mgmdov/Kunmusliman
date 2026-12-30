const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const geo=fs.readFileSync(path.join(__dirname,'../js/modules/prayer-geo.js'),'utf8'),code=fs.readFileSync(path.join(__dirname,'../js/modules/prayer.js'),'utf8');
const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'../data',f)));
const boundary=read('prayer-geo/moscow-pilot.geojson');
const chechnya=read('prayer-geo/chechnya-pilot.geojson');
// Historical deterministic observation; daily public JSON is refreshed independently.
const official=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/moscow-official-2026-12-27.json'),'utf8'));
function app(start='2026-12-27T09:00:00+03:00', regional=false){
 const elements={},storage=new Map(),requests=[],events=[],geoCalls=[];
 const el=id=>elements[id] ||= {addEventListener(){}};
 const ctx=vm.createContext({AbortController,URLSearchParams,CustomEvent:class{constructor(type,opts){Object.assign(this,{type,...opts})}},window:{addEventListener(){}},document:{getElementById:el,addEventListener(){},dispatchEvent(e){events.push(e)}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},setTimeout(){},clearTimeout(){},Date:class extends Date{static now(){return Date.parse(ctx.time)}},time:start,navigator:{geolocation:{getCurrentPosition(ok,err,opts){geoCalls.push({ok,err,opts})}}},async fetch(url){
  requests.push(url);
  if(url.includes('moscow-pilot.geojson'))return {ok:true,json:async()=>boundary};
  if(url.includes('chechnya-pilot.geojson'))return {ok:true,json:async()=>chechnya};
  if(regional&&url.includes('regional-official.json'))return {ok:true,json:async()=>read('prayer-geo/regional-official.json')};
  if(url.includes('moscow-official.json'))return {ok:true,json:async()=>official};
  if(url.startsWith('./data/prayer-cities-compact/')){try{const data=read(url.slice('./data/'.length));return {ok:true,json:async()=>data};}catch{return {ok:false,status:404};}}
  if(url.startsWith('https://assolat.ru/')){
   const u=new URL(url),city=u.searchParams.get('city'),part=u.pathname.split('/');
   const year=+part.at(-2),month=+part.at(-1),d=month===5?'01':'27';
   const row={date:`${year}-${String(month).padStart(2,'0')}-${d}`,fajr:'06:07',sunrise:'07:26',dhuhr:month===5?'13:10':'12:30',asr:'14:20',maghrib:'16:30',isha:'17:59'};
   return {ok:true,json:async()=>({city,year,month,data:[row]})};
  }
  assert.ok(url.startsWith('https://api.aladhan.com/v1/timings/'),url);
  const u=new URL(url),day=u.pathname.split('/').at(-1),iso=day.split('-').reverse().join('-'),isMoscow=+u.searchParams.get('latitude')>50;
  const times=isMoscow?['06:45','08:58','12:35','13:58','16:01','18:10']:['05:56','07:28','11:56','14:07','16:24','17:51'];
  const timings=Object.fromEntries(['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map((k,i)=>[k,`${iso}T${times[i]}:00+03:00`]));
  return {ok:true,json:async()=>({code:200,data:{timings,date:{gregorian:{date:day}},meta:{timezone:'Europe/Moscow',latitude:u.searchParams.get('latitude'),longitude:u.searchParams.get('longitude')}}})};
 }});
 vm.runInContext(geo,ctx);if(regional)vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/modules/prayer-regional-snapshots.js'),'utf8'),ctx);vm.runInContext(code,ctx);
 return {ctx,el,storage,requests,events,geoCalls,snapshot:()=>ctx.window.KunPrayerScheduleUI.snapshot()};
}
test('real OSM pilot geometry: municipal published public landmarks, no outside assumption',()=>{
 const g=require('../js/modules/prayer-geo.js');
 for(const [district,latitude,longitude] of [['Кузьминки',55.7055754,37.7657487],['Кузьминки',55.7063137635252,37.7859849566947],['Выхино-Жулебино',55.7053629041765,37.8117717350268],['Рязанский',55.7168714385756,37.7790878235089],['Люблино',55.673830,37.801820]]){
  assert.equal(g.matchLocation({latitude,longitude,accuracy:20},boundary.features)?.district,district);
 }
 assert.equal(g.matchLocation({latitude:55.75204,longitude:37.61781,accuracy:20},boundary.features),null);
 assert.equal(g.matchLocation({latitude:55.7055754,longitude:37.7657487,accuracy:5000},boundary.features),null);
});
test('explicit GPS only, district label and verified Moscow day; no precise point in requests, storage, snapshot or event',async()=>{
 const a=app();await a.ctx.loadSavedLocation();assert.equal(a.geoCalls.length,0);assert.equal(a.requests.length,0);
 a.ctx.autoLocate();assert.equal(a.geoCalls.length,1);
 await a.geoCalls[0].ok({coords:{latitude:55.7055754,longitude:37.7657487,accuracy:20}});
 const s=a.snapshot();assert.equal(s.place.city,'Москва');assert.equal(s.place.district,'Кузьминки');assert.equal(s.source.kind,'official');assert.equal(s.source.date,'2026-12-27');assert.equal(s.source.url,'https://www.mihrab.ru/');assert.equal(s.timings.Dhuhr,'12:36');assert.equal(a.el('homeDhuhr').textContent,'12:36');assert.equal(a.ctx.nextPrayerAt().time,'12:36');assert.equal(a.ctx.window.kunPrayerPushCity(),null);
 const everything=JSON.stringify([a.requests,[...a.storage],a.events,s]);assert.ok(!everything.includes('55.7055754'));assert.ok(!everything.includes('37.7657487'));assert.ok(!everything.includes('nominatim'));assert.ok(!('lat' in s.place));
});
test('next date does not reuse Moscow official snapshot, unknown region and denied GPS do not overwrite chosen city',async()=>{
 const a=app('2026-12-28T09:00:00+03:00');await a.ctx.fetchPrayerByCoords(55.75204,37.61781,'Москва','Россия',false,'RU-MOW');assert.equal(a.snapshot().source.kind,'calculated');assert.equal(a.snapshot().source.date,'2026-12-28');
 a.ctx.autoLocate();await a.geoCalls[0].ok({coords:{latitude:55.75204,longitude:37.61781,accuracy:20}});assert.equal(a.snapshot().place.city,'Москва');assert.match(a.el('locationText').textContent,/Район не определён/);
 a.ctx.autoLocate();await a.geoCalls[1].err({code:1});assert.equal(a.snapshot().place.city,'Москва');assert.match(a.el('locationText').textContent,/вручную/);
});
test('legacy private coordinate cache never leaves device; supported auto restored only from public dataset',async()=>{
 const a=app();a.storage.set('prayerLocation',JSON.stringify({auto:true,city:'Москва',lat:55.7055754,lng:37.7657487,regionCode:'RU-MOW'}));a.storage.set('prayer_last_response','legacy');await a.ctx.loadSavedLocation();assert.equal(a.storage.has('prayerLocation'),false);assert.equal(a.storage.has('prayer_last_response'),false);assert.ok(!JSON.stringify(a.requests).includes('55.7055754'));assert.equal(a.geoCalls.length,0);
 const b=app();b.ctx.autoLocate();await b.geoCalls[0].ok({coords:{latitude:55.7055754,longitude:37.7657487,accuracy:20}});const c=app();for(const [k,v] of b.storage)c.storage.set(k,v);await c.ctx.loadSavedLocation();assert.equal(c.snapshot().place.district,'Кузьминки');assert.equal(c.geoCalls.length,0);
});
test('manual geonames search, Grozny/Beno and nonregional calculated source',async()=>{
 const a=app();
 for(const [q,region] of [['Грозный','RU-CE'],['Бено-Юрт','RU-CE'],['Москва','RU-MOW'],['Казань','OTHER']]){
  const list=await a.ctx.searchPlaces(q,'ru',8);assert.ok(list.length,q);const p=list[0];assert.equal(p.name,q);assert.equal(p.regionCode,region);
  await a.ctx.fetchPrayerByCoords(p.lat,p.lng,p.name,p.country,false,p.regionCode);
  const s=a.snapshot();assert.equal(s.source.date,'2026-12-27');
  if(q==='Грозный'){assert.equal(s.source.kind,'official');assert.equal(s.timings.Dhuhr,'12:30');assert.equal(a.ctx.window.kunPrayerPushCity(),'grozny');}
  else if(q==='Бено-Юрт'){assert.equal(s.source.kind,'mixed');assert.equal(s.timings.Dhuhr,'12:30');assert.equal(a.ctx.window.kunPrayerPushCity(),null);}
  else if(q==='Москва'){assert.equal(s.source.kind,'official');assert.equal(s.timings.Dhuhr,'12:36');assert.equal(a.ctx.window.kunPrayerPushCity(),null);}
  else {assert.equal(s.source.kind,'calculated');assert.equal(a.ctx.window.kunPrayerPushCity(),null);}
  assert.equal(a.el('homeDhuhr').textContent,s.timings.Dhuhr);
 }
 assert.ok(!JSON.stringify(a.requests).includes('nominatim'));
});
test('bad Assolat row rejected, fallback clearly mixed; push does not claim Moscow',async()=>{
 const a=app('2026-05-01T10:00:00+03:00');await a.ctx.fetchPrayerByCoords(43.318,45.698,'Грозный','Россия',false,'RU-CE');const s=a.snapshot();assert.equal(s.source.kind,'mixed');assert.equal(s.timings.Dhuhr,'12:30');assert.equal(s.timings.Fajr,'05:56');
});
test('late GPS cannot override a manual choice',async()=>{
 const a=app();a.ctx.autoLocate();await a.ctx.fetchPrayerByCoords(55.75204,37.61781,'Москва','Россия',false,'RU-MOW');await a.geoCalls[0].ok({coords:{latitude:55.7055754,longitude:37.7657487,accuracy:20}});assert.equal(a.snapshot().place.city,'Москва');assert.equal(a.snapshot().place.district,'');
});
test('forged auto policy cannot submit raw location to calculation service',async()=>{
 const a=app();const result=await a.ctx.fetchPrayerByCoords(55.7055754,37.7657487,'Москва','Россия',true,'RU-MOW',{id:'osm-r444812',district:'Кузьминки',geoPolicy:'public-centroid-v1'});
 assert.equal(result,false);assert.ok(!a.requests.some(v=>v.includes('api.aladhan.com')));assert.equal(a.storage.has('prayerLocation'),false);
});
test('Chechnya public settlement footprints: Grozny mosque and Beno verified public point, no guessed Grozny district',async()=>{
 const a=app();a.ctx.autoLocate();await a.geoCalls[0].ok({coords:{latitude:43.31792385,longitude:45.6940185,accuracy:20}});
 assert.equal(a.snapshot().place.city,'Грозный');assert.equal(a.snapshot().place.district,'');assert.equal(a.snapshot().source.kind,'official');assert.equal(a.snapshot().timings.Dhuhr,'12:30');
 a.ctx.autoLocate();await a.geoCalls[1].ok({coords:{latitude:43.69305,longitude:45.05025,accuracy:20}});
 assert.equal(a.snapshot().place.city,'Бено-Юрт');assert.equal(a.snapshot().place.district,'Надтеречный район');assert.equal(a.snapshot().source.kind,'mixed');assert.equal(a.snapshot().timings.Dhuhr,'12:30');
 const output=JSON.stringify([a.requests,[...a.storage],a.events]);
 assert.ok(!output.includes('43.31792385'));assert.ok(!output.includes('45.6940185'));assert.ok(!output.includes('43.69305'));
});

test('Kuzminki official Council date 28.12 with new resolver and no private GPS anywhere',async()=>{
 const a=app('2026-12-28T09:00:00+03:00',true);
 a.ctx.autoLocate();await a.geoCalls[0].ok({coords:{latitude:55.7055754,longitude:37.7657487,accuracy:20}});
 const s=a.snapshot();assert.equal(s.place.city,'Москва');assert.equal(s.place.district,'Кузьминки');
 assert.equal(s.source.kind,'official');assert.equal(s.source.date,'2026-12-28');assert.equal(s.source.url,'https://www.muslim.ru/hayat/');assert.equal(s.timings.Dhuhr,'12:36');
 const everything=JSON.stringify([a.requests,[...a.storage],a.events,s]);assert.ok(!everything.includes('55.7055754'));assert.ok(!everything.includes('37.7657487'));assert.ok(!everything.includes('nominatim'));assert.ok(!('lat' in s.place));
});
test('old cathedral official snapshot is also blocked while failed revocation keeps local delivery risk',async()=>{
 const a=app();a.storage.set('__kun_prayer_push_v2',JSON.stringify({active:false,deliveryMayContinue:true,installation:'a'.repeat(40),revision:1,until:Date.parse('2027-01-01T00:00:00+03:00')}));
 await a.ctx.fetchPrayerByCoords(55.75204,37.61781,'Москва','Россия',false,'RU-MOW');assert.equal(a.snapshot().source.kind,'calculated');
});

test('an explicit successful GPS selection automatically switches from calculated to local timetable; later explicit calculation persists',async()=>{
 const a=app();
 a.storage.set('kunPrayerSourceModeV120','calculated');
 await a.ctx.fetchPrayerByCoords(55.75204,37.61781,'Москва','Россия',false,'RU-MOW');
 assert.equal(a.snapshot().source.kind,'calculated');
 a.ctx.autoLocate();await a.geoCalls[0].ok({coords:{latitude:55.7055754,longitude:37.7657487,accuracy:20}});
 assert.equal(a.snapshot().place.district,'Кузьминки');
 assert.equal(a.snapshot().source.kind,'official');
 assert.equal(a.snapshot().timings.Fajr,'06:39');
 assert.equal(a.el('homeFajr').textContent,'06:39');assert.equal(a.el('fajrTime').textContent,'06:39');
 assert.equal(a.snapshot().availableSources[0].selected,true);
 await a.ctx.window.KunPrayerScheduleUI.selectSource('calculated');assert.equal(a.snapshot().source.kind,'calculated');
 const b=app();for(const [k,v] of a.storage)b.storage.set(k,v);await b.ctx.loadSavedLocation();
 assert.equal(b.snapshot().source.kind,'calculated');assert.equal(b.geoCalls.length,0);
 b.ctx.autoLocate();await b.geoCalls[0].err({code:1});assert.equal(b.snapshot().availableSources[1].selected,true);
 b.ctx.autoLocate();await b.geoCalls[1].ok({coords:{latitude:55.75204,longitude:37.61781,accuracy:20}});assert.equal(b.snapshot().availableSources[1].selected,true);
 b.ctx.autoLocate();await b.geoCalls[2].ok({coords:{latitude:55.7055754,longitude:37.7657487,accuracy:20}});assert.equal(b.snapshot().source.kind,'official');
});
test('migration of a previously selected GPS location starts automatically with the local source once; manual city retains deliberate previous mode',async()=>{
 const old=app();old.ctx.autoLocate();await old.geoCalls[0].ok({coords:{latitude:55.7055754,longitude:37.7657487,accuracy:20}});
 old.storage.set('kunPrayerSourceModeV120','calculated');
 const next=app();for(const [k,v] of old.storage)if(k!=='kunPrayerSourceModeV133')next.storage.set(k,v);await next.ctx.loadSavedLocation();
 assert.equal(next.snapshot().source.kind,'official');assert.equal(next.snapshot().availableSources[0].selected,true);
 await next.ctx.window.KunPrayerScheduleUI.selectSource('calculated');
 const again=app();for(const [k,v] of next.storage)again.storage.set(k,v);await again.ctx.loadSavedLocation();assert.equal(again.snapshot().source.kind,'calculated');
 const manual=app();manual.storage.set('kunPrayerSourceModeV120','calculated');manual.storage.set('prayerLocation',JSON.stringify({auto:false,city:'Москва',country:'Россия',lat:55.75204,lng:37.61781,regionCode:'RU-MOW',method:'14',school:'0'}));await manual.ctx.loadSavedLocation();assert.equal(manual.snapshot().source.kind,'calculated');
});
