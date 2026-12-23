const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function catalogue(){
 const window={};
 vm.runInNewContext(fs.readFileSync('js/modules/quran-chechen-reciters.js','utf8'),{window});
 return window.KunChechenReciters;
}
test('the catalogue marks every reciter incomplete and points to external recordings only',()=>{
 const list=catalogue().entries;
 assert.ok(list.length>=9);
 for(const entry of list){
  assert.equal(entry.complete,false);
  assert.ok(entry.recordings.length>0,entry.name);
  for(const record of entry.recordings){
   assert.match(record.url,/^https:\/\//);
   assert.ok(record.title&&record.publisher);
   assert.doesNotMatch(record.url,/\.mp3(?:$|\?)/);
  }
 }
});
test('catalogue rendering clearly identifies external listening, sources and incomplete status',()=>{
 const c=catalogue(),html=c.render();
 for(const entry of c.entries)assert.ok(html.includes(entry.name));
 assert.equal((html.match(/Неполная запись/g)||[]).length,c.entries.length);
 assert.match(html,/Хатм и прогресс чтения не меняются/);
 for(const m of html.matchAll(/<a\b[^>]+>/g)){
  assert.match(m[0],/target="_blank"/);
  assert.match(m[0],/rel="noopener noreferrer"/);
 }
 assert.doesNotMatch(html,/<audio|<iframe|data-act="set-rec"/);
});
test('reader settings, app shell and offline core include the catalogue',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),reader=fs.readFileSync('js/modules/quran-reader.js','utf8');
 for(const p of ['js/modules/quran-chechen-reciters.js?v=chechen1','css/quran-chechen-reciters.css?v=chechen1']){
  assert.ok(html.includes(p));assert.equal(sw.split(p).length-1,2);
 }
 assert.match(reader,/window\.KunChechenReciters\.render\(\)/);
 assert.ok(html.indexOf('quran-chechen-reciters.js')<html.indexOf('quran-reader.js'));
});
