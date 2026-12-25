const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const load=p=>fs.readFileSync(path.join(__dirname,'..',p));
const loc={lat:43.318,lng:45.698,tz:'Europe/Moscow'};
test('real local SunCalc produces five visual phases during an actual winter day',async()=>{
 const {getSolarVisualState}=await import('../js/modules/sun-scene-v95.mjs');
 for(const [clock,phase] of [['04:00','night'],['07:15','dawn'],['12:00','day'],['16:14','sunset'],['17:07','twilight']]){
  const state=getSolarVisualState(Date.parse('2026-12-25T'+clock+':00+03:00'),loc);
  assert.equal(state.phase,phase);
  assert.ok(state.x>=6&&state.x<=94);assert.ok(state.y>=8&&state.y<=90);
  assert.equal(state.visible,state.altitude>=-.7);
 }
 const state=getSolarVisualState(Date.parse('2026-12-25T12:00:00+03:00'),loc);
 assert.ok(state.altitude>20&&state.altitude<25);
 assert.equal(getSolarVisualState(Date.now(),null),null);
 assert.equal(getSolarVisualState(Date.now(),{...loc,lat:120}),null);
 assert.equal(getSolarVisualState(Date.now(),{...loc,tz:'not/real'}),null);
 assert.equal(getSolarVisualState('bad',loc),null);
});
test('opt-in sunset scene is local, pauses and falls back without writing prayer state',()=>{
 const source=load('js/vendor/sun-scene-v95/source.mjs').toString();
 assert.match(source,/getPosition\(date,context.lat,context.lng\)/);
 assert.match(source,/new Granim\(/);
 assert.match(source,/hero.dataset.scene!==['"]live-gradient['"]/);
 assert.match(source,/d.hidden/);assert.match(source,/granim\?\.pause/);
 assert.doesNotMatch(source,/fetch\(|localStorage|fetchPrayerByCoords|Date\.now\s*=/);
 assert.match(load('css/sun-scene-v95.css').toString(),/data-scene=live-gradient.*data-sun-scene-active/);
 assert.ok(load('images/emerald/sun-gradient-v95.svg').length>0);
});
test('Quran hub has no live illustration entry, depth script, stylesheet or cached depth asset',()=>{
 const html=load('index.html').toString(),sw=load('sw.js').toString();
 for(const f of ['reading-scene-v95.js','reading-scene-v95.css','scene-v95-depth.png']){
  assert.ok(!html.includes(f));assert.ok(!sw.includes(f));
 }
 assert.doesNotMatch(html,/Живая иллюстрация/);
 assert.equal(crypto.createHash('sha256').update(load('images/emerald/quran-player-cover.jpg')).digest('hex'),'c4b2324621708cc872a57d5921c3c9115863bf98db4475e98fec40f9445ca450');
});

test('deferred sun module retries mounting after classic Emerald boot on DOMContentLoaded',()=>{const source=load('js/vendor/sun-scene-v95/source.mjs').toString();assert.match(source,/readyState!==['"]complete['"]/);assert.match(source,/hero\.querySelector\(['"]\.kun-sun-scene['"]\)/);});
