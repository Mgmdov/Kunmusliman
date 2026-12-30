'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root='js/vendor/madina-lib/assets/db/v2/Madina-1405H';
test('self-hosted Medinan edition has all 604 pages, 6236 distinct verse locations and full 30 juz shards',()=>{
 const m=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
 assert.equal(m.layout,'1405H');assert.equal(m.n_pages,604);assert.equal(m.suras.length,114);
 const verses=new Map(),pages=new Set();
 for(let j=1;j<=30;j++){
  const shard=JSON.parse(fs.readFileSync(path.join(root,'juz-'+String(j).padStart(2,'0')+'.json')));
  for(const [surah,slot,page] of shard.d){if(slot<2)continue;const key=(surah+1)+':'+(slot-1);if(verses.has(key))assert.equal(verses.get(key),page);verses.set(key,page);pages.add(page);}
 }
 assert.equal(verses.size,6236);assert.equal(pages.size,604);
 assert.equal(verses.get('1:1'),1);assert.equal(verses.get('2:1'),2);assert.equal(verses.get('2:6'),3);assert.equal(verses.get('18:1'),293);assert.equal(verses.get('114:6'),604);
});
test('Medina uses a separate page layout without changing previous mode, and preserves original markRead handler',()=>{
 const js=fs.readFileSync('js/modules/quran-reader.js','utf8'),css=fs.readFileSync('css/quran-medina.css','utf8');
 assert.match(js,/function gs\(\)\{return qrRecord\(lsGet\('qr_s'\)\);\}/);
 // Storage guards are stricter than the original truthiness fallback: arrays,
 // primitives and null must not become reader settings across migrations.
 const recordSource=js.match(/function qrRecord\(v\)\{[^\n]*\}/)[0];
 const record=vm.runInNewContext(recordSource+';qrRecord');
 assert.deepEqual(JSON.parse(JSON.stringify(record({mode:'medina'}))),{mode:'medina'});
 for(const bad of [null,undefined,[],false,123,'medina'])assert.deepEqual(JSON.parse(JSON.stringify(record(bad))),{});
 assert.match(js,/data-act="mode-medina"/);assert.match(js,/data-act="mode-mushaf"/);assert.match(js,/data-act="mode-tr"/);
 assert.match(js,/if\(setting\('mode','medina'\)==='medina'\)\{renderMedina\(focus\);return;/);
 assert.match(js,/renderMedina\(null\)/);
 assert.match(js,/Math.min\(base,base\*size\/40\)/);assert.match(js,/--medina-line-gap/);
 assert.match(js,/d\.delta=dx>0\?1:-1/);assert.match(js,/go\(target,\{carryMedina:true\}\)/);
 assert.match(js,/case 'read':[^;]*;?markRead\(\)/);
 assert.match(fs.readFileSync('css/iphone-shell.css','utf8'),/qr-medina-full \.qr-bottom:not\(\[hidden\]\)/);
 assert.match(css,/qr-medina-full \.qr-medina-gear/);assert.match(css,/qr-medina-full \.qr-top\{display:none!important\}/);
});
test('Liquid Glass is cosmetic, toggles persistent preference, does not alter active tab or reward data',()=>{
 const txt=fs.readFileSync('js/modules/liquid-glass.js','utf8'),css=fs.readFileSync('css/liquid-glass.css','utf8');const db=new Map(),scope={document:{documentElement:{dataset:{}}},localStorage:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)},window:{}};
 vm.runInNewContext(txt,scope);assert.equal(scope.document.documentElement.dataset.kunGlass,'on');
 scope.window.kunSetLiquidGlass(false);assert.equal(scope.document.documentElement.dataset.kunGlass,'off');vm.runInNewContext(txt,scope);assert.equal(scope.document.documentElement.dataset.kunGlass,'off');
 scope.window.kunSetLiquidGlass(true);assert.equal(scope.document.documentElement.dataset.kunGlass,'on');
 assert.match(css,/\.tab-bar \.tab-item\.active/);assert.doesNotMatch(txt,/classList|\.active|userData|awardStars|addXP|setInterval/);assert.doesNotMatch(css,/number-flow|kun-preview-panel|sonner|virtuoso/);
});
