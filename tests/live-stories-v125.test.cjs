const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
test('the existing single home row preserves the original stories and single home row, lazy renderer shared and only read-only',()=>{
 const html=read('index.html'),sw=read('sw.js'),mod=read('js/modules/live-stories-v125.mjs');
 assert.equal((html.match(/openModule\('live-stories'\)/g)||[]).length,1);assert.match(html,/openModule\('live-stories'\)[\s\S]*?openModule\('hub-rewards'\)/);
 assert.deepEqual([...html.matchAll(/data-live-story="([^"]+)"/g)].map(x=>x[1]),['ibrahim','yunus','cave','musa-khidr','nuh','sulayman','yusuf-1','yusuf-2','yusuf-3','yusuf-4']);
 assert.doesNotMatch(html,/<iframe[^>]+stories\/v125/);assert.doesNotMatch(sw,/['"]\.\/stories\/v125\/.*\/vendor/);
 assert.match(mod,/await Promise\.all\(\[import/);assert.match(mod,/a\.player\?\.destroy\(\)/);
 assert.match(mod,/KunQuranDeckAudio\?\.pause\(\)/);assert.match(mod,/a\.frame\.remove\(\)/);assert.match(mod,/a\.abort\.abort\(\)/);
 assert.doesNotMatch(mod,/saveUserData|markRead\(|grantCard|firebase|localStorage\.setItem/);
 assert.match(sw, /stories\/v125\/ibrahim\/index.html[\s\S]*stories\/v125\/yunus\/index.html/);
 assert.match(read('stories/v125/yunus/story.mjs'),/\.\.\/\.\.\/v124\/ibrahim\/vendor\/three\.module\.min\.mjs/);
 assert.match(read('stories/v125/ibrahim/story.mjs'),/\.\.\/\.\.\/v124\/ibrahim\/vendor\/three\.module\.min\.mjs/);
 assert.ok(!fs.existsSync('stories/v125/yunus/vendor/three.module.min.mjs'));
 assert.ok(!fs.existsSync('stories/v125/ibrahim/vendor/three.module.min.mjs'));
});
test('existing reader catalog snapshots exact 21:87–88 for selected reciter and edition',()=>{
 const src=read('js/modules/quran-reader.js'),surahs=vm.runInNewContext(src.slice(src.indexOf('var S=['),src.indexOf('// Стартовые страницы сур'))+'S;');
 const fn=src.slice(src.indexOf('window.KunQuranStorySource='),src.indexOf('// MP3Quran may return HTTP 202'));
 const audio=src.slice(src.indexOf('function audioUrls(a)'),src.indexOf('// Read-only snapshot for animated Quran stories'));
 let r={id:'ar.alafasy',n:'Мишари Альфасы',bit:128,ea:'Alafasy_128kbps'},edition='ru.kuliev';
 const context={window:{},rec:()=>r,setting:()=>edition,S:surahs,EDITIONS:{'ru.kuliev':1,'ru.osmanov':1},P:{deck:false},p3:a=>String(a).padStart(3,'0')};
 vm.runInNewContext(audio+fn,context);const get=context.window.KunQuranStorySource.get;
 const first=get(21,87,88);assert.equal(first.recitation.id,'ar.alafasy');assert.equal(first.edition,'ru.kuliev');assert.deepEqual(Array.from(first.recitation.verses,v=>v.ayah),[87,88]);
 assert.match(first.recitation.verses[0].urls.join('|'),/ar\.alafasy\/2570\.mp3/);
 assert.match(first.recitation.verses[1].urls.join('|'),/ar\.alafasy\/2571\.mp3/);
 r={id:'ar.yasseraldossari',n:'Ясир ад-Досари',ea:'Yasser_Ad-Dussary_128kbps'};edition='ru.osmanov';
 const second=get(21,87,88);assert.equal(second.edition,'ru.osmanov');assert.equal(second.recitation.id,'ar.yasseraldossari');
 for(const v of second.recitation.verses){assert.equal(v.urls.length,1);assert.match(v.urls[0],new RegExp('Yasser_Ad-Dussary_128kbps/0210'+v.ayah+'\\.mp3$'))}
 assert.equal(first.recitation.id,'ar.alafasy');assert.equal(get(21,87,113),null);
});
test('Yunus living deformation includes body, fin, and ocean dynamics with reduced-motion option',async()=>{
 const {deformPoint,cameraDepth}=await import('../stories/v125/yunus/living-motion.mjs');
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const values=Array.from({length:60},(_,i)=>deformPoint(.92,0,1,1,i*.1,.45)[1]-deformPoint(-.7,.05,1,1,i*.1,.45)[1]);
 assert.ok(Math.max(...values)-Math.min(...values)>.24);assert.ok(dist(deformPoint(0,.1,1,2,0,.4),deformPoint(0,.1,1,2,1,.4))>.04);
 assert.ok(dist(deformPoint(.1,-.4,0,0,0,0),deformPoint(.1,-.4,0,0,1,0))>.02);
 assert.ok(dist(deformPoint(0,0,1,1,2,.2),deformPoint(0,0,1,1,2,.8))>.20);
 assert.ok(Math.abs(cameraDepth(0)-cameraDepth(1))<1e-10);
 assert.deepEqual(deformPoint(.3,.4,1,1,10,.5,false),[.3,.4]);
});
