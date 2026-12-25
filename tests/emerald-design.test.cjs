const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('hero phase follows actual timetable in the selected timezone',()=>{
 const {phaseForPrayerTimes}=require('../js/modules/emerald-mountains.js');
 const t={Fajr:'06:00',Sunrise:'08:00',Dhuhr:'12:30',Asr:'14:15',Maghrib:'16:30',Isha:'18:00'};
 for(const [h,p] of [['02:59','isha'],['03:00','fajr'],['05:00','sunrise'],['11:15','asr'],['13:30','maghrib'],['15:00','isha']]) assert.equal(phaseForPrayerTimes(t,'Europe/Moscow',Date.parse('2026-12-23T'+h+':00Z')),p);
 assert.equal(phaseForPrayerTimes(null,'Europe/Moscow'),'isha');
 assert.equal(phaseForPrayerTimes({...t,Sunrise:'99:99'},'Europe/Moscow'),'isha');
 assert.equal(phaseForPrayerTimes(t,'Not/AZone'),'isha');
});
test('all module routes have a single logical tab',()=>{
 const source=fs.readFileSync('js/modules/nav-globals.js','utf8');
 const f=vm.runInNewContext('('+source.match(/function getPrimaryTabForScreen\(id\) \{[\s\S]*?\n\}/)[0]+')');
 const html=fs.readFileSync('index.html','utf8');
 const ids=[...html.matchAll(/class="module-screen[^"]*" id="module-([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,24); assert.ok(!ids.includes("stars")); for(const id of ids) assert.ok(['home','hub-quran','azkar','collection','settings'].includes(f(id)),id);
 assert.equal(f('zikr'),'home'); assert.equal(f('treasure-vault'),'home');
});
test('design assets and logic are offline shell resources',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 for(const p of ['css/emerald-mountains.css','css/emerald-art.css','js/modules/emerald-mountains.js']){assert.ok(html.includes(p));assert.ok(sw.includes(p));assert.ok(fs.existsSync(p));}
});
