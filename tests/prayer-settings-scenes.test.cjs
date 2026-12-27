const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const m=require('../js/modules/emerald-mountains');
const read=p=>fs.readFileSync(p,'utf8');

test('home background choice accepts the two local pictures, automatic and opt-in gradient',()=>{
 for(const s of ['auto','constellation','mosque-night','live-gradient'])assert.equal(m.normalizePrayerScene(s),s);
 for(const s of [null,undefined,'','sunrise','url(https://example.net/a)','toString',{},123])assert.equal(m.normalizePrayerScene(s),'auto');
});
test('background selection persists through storage failures without changing the timetable',()=>{
 const values=new Map();
 const store={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 assert.equal(m.readPrayerScene(store),'auto');
 const hero={dataset:{phase:'fajr'}};
 assert.equal(m.applyPrayerScene(hero,'mosque-night',store),'mosque-night');
 assert.equal(hero.dataset.scene,'mosque-night');
 assert.equal(hero.dataset.phase,'fajr');
 assert.equal(m.readPrayerScene(store),'mosque-night');
 assert.equal(m.applyPrayerScene(hero,'garbage',store),'auto');
 assert.equal(m.readPrayerScene(store),'auto');
 const denied={getItem(){throw Error('Not allowed')},setItem(){throw Error('Not allowed')}};
 assert.equal(m.readPrayerScene(denied),'auto');
 assert.equal(m.applyPrayerScene(hero,'constellation',denied),'constellation');
 assert.equal(hero.dataset.scene,'constellation');
});
test('vertical scrolling is permitted inside the sheet only when it can actually move',()=>{
 assert.equal(m.canPrayerSheetScroll(0,1000,500,-1),false);
 assert.equal(m.canPrayerSheetScroll(0,1000,500,1),true);
 assert.equal(m.canPrayerSheetScroll(250,1000,500,-150),true);
 assert.equal(m.canPrayerSheetScroll(250,1000,500,150),true);
 assert.equal(m.canPrayerSheetScroll(500,1000,500,1),false);
 assert.equal(m.canPrayerSheetScroll(500,1000,500,-1),true);
 assert.equal(m.canPrayerSheetScroll(0,500,500,1),false);
 assert.equal(m.canPrayerSheetScroll(499.6,1000,500,1),false);
});
test('the approved exact background assets are local offline shell resources',()=>{
 for(const [path,hash] of [
  ['images/emerald/user-constellation.jpeg','2aba6510faa5a1c4427f09188da8bde0b17f3681ee25176a648fc913bf38db0c'],
  ['images/emerald/user-mosque-night.jpeg','d486117c8577c4056da07efab894fedaa1da09425c280ec1faebf09ebc7d1a53']
 ]) {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex'),hash);
  assert.ok(read('sw.js').includes(path));
  assert.ok(read('css/emerald-mountains.css').includes(path));
 }
});
test('static scene styles suppress day overlay and apply a readable tint; modal uses an explicit scroll lock',()=>{
 const c=read('css/emerald-mountains.css'),s=read('js/modules/emerald-mountains.js');
 assert.match(c,/\[data-scene=constellation\]/);
 assert.match(c,/\[data-scene=mosque-night\]/);
 assert.match(c,/\[data-scene\]:not\(\[data-scene=auto\]\)::before\{opacity:0!important/);
 assert.match(c,/html\.em-prayer-modal-open\{[^}]*overflow:hidden!important/);
 assert.match(c,/em-prayer-settings-sheet\{[^}]*overscroll-behavior:contain/);
 assert.match(s,/root\.openPrayerBackgroundSettings=/);
 assert.match(s,/root\.scrollTo\(\{top:position\.y,left:position\.x,behavior:'instant'\}\)/);
});

test('current mobile design removes obsolete home-background selector without changing prayer settings or assets',()=>{
 const s=read('js/modules/emerald-mountains.js');assert.doesNotMatch(s,/Фон главного экрана|createPrayerBackgroundGroup\(/);assert.match(s,/root\.openPrayerBackgroundSettings=/);assert.match(s,/hero\.dataset\.scene=readPrayerScene/);
});
