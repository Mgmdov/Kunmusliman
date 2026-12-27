const test=require('node:test');
const assert=require('node:assert/strict');
const {officialDay,matchLocation,sanitizeCalculatedDay}=require('../js/modules/prayer-geo.js');
// Synthetic geometry ONLY: this fixture is not official geographic data.
const example={type:'Feature',bbox:[37.7,55.69,37.8,55.76],
properties:{id:'test-kuzminki',city:'Москва',district:'Кузьминки',country:'Россия',regionCode:'RU-MOW',center:{lat:55.72,lng:37.75},boundaryMarginMeters:100},
geometry:{type:'Polygon',coordinates:[[[37.7,55.69],[37.8,55.69],[37.8,55.76],[37.7,55.76],[37.7,55.69]],[[37.72,55.7],[37.73,55.7],[37.73,55.71],[37.72,55.71],[37.72,55.7]]]}};
const pos={latitude:55.73511,longitude:37.75511,accuracy:20};
test('offline district resolves public centroid, not private GPS',()=>{let x=matchLocation(pos,[example]);assert.equal(x.district,'Кузьминки');assert.equal(x.lat,55.72);assert.equal(x.lng,37.75);assert.equal(x.geoPolicy,'public-centroid-v1');assert.ok(!JSON.stringify(x).includes('55.73511'));});
test('unknown, border, hole, poor accuracy, ambiguous overlapping data: no claim',()=>{for(const p of [{latitude:55.8,longitude:37.8,accuracy:1},{latitude:55.76,longitude:37.75,accuracy:20},{latitude:55.705,longitude:37.725,accuracy:20},{...pos,accuracy:50000},{...pos,accuracy:undefined},{...pos,latitude:NaN}])assert.equal(matchLocation(p,[example]),null);assert.equal(matchLocation(pos,[example,example]),null);});
const row={source:'assolat',city:'grozny',date:'2026-12-27',fajr:'06:07',sunrise:'07:26',dhuhr:'12:30',asr:'14:20',maghrib:'16:30',isha:'17:59'};
const settings={method:14,school:0};
test('official DUM CR validated date and six ordered times',()=>assert.equal(officialDay(row,row.date,row.city,row.source,settings).timings.Dhuhr,'2026-12-27T12:30:00+03:00'));
test('reject whole anomalous May schedule, missing year, wrong source/method',()=>{assert.equal(officialDay({...row,date:'2026-05-01',dhuhr:'13:10'},'2026-05-01','grozny','assolat',settings),null);assert.equal(officialDay(row,'2027-01-01','grozny','assolat',settings),null);assert.equal(officialDay({...row,asr:'07:00'},row.date,row.city,row.source,settings),null);assert.equal(officialDay(row,row.date,row.city,'moscow-cathedral',settings),null);assert.equal(officialDay(row,row.date,row.city,row.source,{method:14,school:1}),null);});
test('verified Moscow row not reused on another date or by custom method',()=>{const r={...row,source:'moscow-cathedral',city:'moscow',fajr:'06:39',sunrise:'08:54',dhuhr:'12:36',asr:'13:49',maghrib:'16:07',isha:'18:00'};assert.equal(officialDay(r,r.date,r.city,r.source,settings).timings.Dhuhr,'2026-12-27T12:36:00+03:00');assert.equal(officialDay(r,'2026-12-28',r.city,r.source,settings),null);assert.equal(officialDay(r,r.date,r.city,r.source,{method:3,school:0}),null);});
test('sanitized calculated metadata never persists service coordinates or method metadata',()=>{const source=officialDay(row,row.date,row.city,row.source,settings);source.meta.latitude=55.73511;source.meta.longitude=37.75511;source.meta.foo='private';let x=sanitizeCalculatedDay(source);assert.deepEqual(x.meta,{timezone:'Europe/Moscow'});assert.equal(x.timings.Fajr,source.timings.Fajr);});
