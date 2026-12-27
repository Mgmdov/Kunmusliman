const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
test('one visible story card above rewards, no extra bottom tab or eagerly loaded renderer',()=>{
 const html=read('index.html'),sw=read('sw.js'),mod=read('js/modules/live-stories-v124.mjs');
 assert.match(html,/openModule\('live-stories'\)[\s\S]*?openModule\('hub-rewards'\)/);
 assert.equal((html.match(/id="kunIbrahimStoryCard"/g)||[]).length,1);
 assert.doesNotMatch(html,/<iframe[^>]+stories\/v124/);assert.doesNotMatch(sw,/['"]\.\/stories\/v124\/ibrahim\/vendor/);
 assert.match(mod,/await Promise\.all\(\[import/);assert.match(mod,/a\.player\?\.destroy\(\)/);
 assert.match(mod,/KunQuranDeckAudio\?\.pause\(\)/);
 assert.match(mod,/a\.frame\.remove\(\)/);
 assert.match(mod,/a\.abort\.abort\(\)/);
 assert.doesNotMatch(mod,/saveUserData|markRead\(|grantCard|firebase|localStorage\.setItem/);
 assert.match(read('js/wallet-managed-navigation.js'),/READ_ONLY=new Set\(\[.*'live-stories'/);
});
test('read-only selected reciter and translation snapshot returns five exact ayahs without settings mutation',()=>{
 const src=read('js/modules/quran-reader.js');
 const fn=src.slice(src.indexOf('window.KunQuranStorySource='),src.indexOf('// MP3Quran may return HTTP 202'));
 const audio=src.slice(src.indexOf('function audioUrls(a)'),src.indexOf('// Read-only snapshot for animated Quran stories'));
 let r={id:'ar.alafasy',n:'Мишари Альфасы',bit:128,ea:'Alafasy_128kbps'},edition='ru.kuliev';
 const context={window:{},rec:()=>r,setting:()=>edition,S:[7,286,200,176,120,165].map(c=>({c})),EDITIONS:{'ru.kuliev':1,'ru.osmanov':1},P:{deck:false},p3:a=>String(a).padStart(3,'0')};
 vm.runInNewContext(audio+fn,context);const get=context.window.KunQuranStorySource.get;
 const first=get(6,75,79);assert.equal(first.recitation.id,'ar.alafasy');assert.equal(first.edition,'ru.kuliev');assert.deepEqual(Array.from(first.recitation.verses,v=>v.ayah),[75,76,77,78,79]);assert.match(first.recitation.verses[0].urls.join('|'),/ar\.alafasy\/864\.mp3/);
 r={id:'ar.yasseraldossari',n:'Ясир ад-Досари',ea:'Yasser_Ad-Dussary_128kbps'};edition='ru.osmanov';
 const second=get(6,75,79);assert.equal(second.edition,'ru.osmanov');assert.equal(second.recitation.id,'ar.yasseraldossari');
 for(const v of second.recitation.verses){assert.equal(v.urls.length,1);assert.match(v.urls[0],new RegExp('Yasser_Ad-Dussary_128kbps/0060'+v.ayah+'\\.mp3$'))}
 assert.equal(first.recitation.id,'ar.alafasy');assert.equal(get(6,75,166),null);
});
test('five full-length developments preserve glyph IDs and scene boundaries',async()=>{
 const {scenePose,ayahProgress}=await import('../stories/v124/ibrahim/scene-motion.mjs');
 for(let i=0;i<5;i++){assert.ok(scenePose(i,0).spread>scenePose(i,.5).spread);assert.ok(scenePose(i,.5).spread>scenePose(i,1).spread);
 if(i<4)for(const k of Object.keys(scenePose(i,0)))assert.ok(Math.abs(scenePose(i,1,1)[k]-scenePose(i+1,0)[k])<1e-8);}
 assert.equal(ayahProgress({mode:'recitation',duration:30,elapsed:15,minReadSeconds:11}),.5);
 assert.equal(scenePose(3,.6,0,true).spread,0);
});
