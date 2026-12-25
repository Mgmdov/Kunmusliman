'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../js/modules/quran-word-timings.js');
test('accept only exact recording URLs and no unknown reciter or wrong verse',()=>{
 const url='https://everyayah.com/data/Alafasy_128kbps/001001.mp3';
 assert.equal(W.matchesRecording(url,'Alafasy_128kbps',1,1),true);
 assert.equal(W.matchesRecording(url,'Husary_128kbps',1,1),false);
 assert.equal(W.matchesRecording(url,'Alafasy_128kbps',1,2),false);
 assert.equal(W.matchesRecording('https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3','Alafasy_128kbps',1,1),false);
 assert.equal(W.matchesRecording('https://evily.example/data/Alafasy_128kbps/001001.mp3','Alafasy_128kbps',1,1),false);
});
test('spoken token count keeps text but excludes isolated pause/ayah signs',()=>{
 assert.deepEqual(W.words('ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ ۝٢'),['ذَٰلِكَ','ٱلْكِتَٰبُ','لَا','رَيْبَ','فِيهِ','هُدًۭى','لِّلْمُتَّقِينَ']);
});
test('choose measured single-word intervals only; never guess in gaps, ambiguous multi-word or mismatched durations',()=>{
 const row=[[0,1,100,600],[1,3,650,1500],[3,4,1600,2300]];
 assert.equal(W.wordAt(row,4,0,2.5),null);
 assert.equal(W.wordAt(row,4,.34,2.5),0);
 assert.equal(W.wordAt(row,4,.62,2.5),null);
 assert.equal(W.wordAt(row,4,1,2.5),null);
 assert.equal(W.wordAt(row,4,1.8,2.5),3);
 assert.equal(W.wordAt(row,5,1.8,2.5),null);
 assert.equal(W.wordAt(row,4,1.8,1.9),null);
 assert.equal(W.wordAt(row,4,1.8,20),null);
 assert.equal(W.wordAt([[0,1,0,500],[2,4,600,1200]],4,.3,1.3),null);
 assert.equal(W.wordAt([[0,1,0,500],[1,4,400,1200]],4,.3,1.3),null);
});
test('reader connects real audio time and preloaded page curl without prototype code',()=>{
 const fs=require('node:fs'),s=fs.readFileSync('js/modules/quran-reader.js','utf8'),css=fs.readFileSync('css/quran-medina.css','utf8');
 assert.match(s,/function drawBookCurl/);assert.match(s,/function animateBookCurl/);
 assert.match(s,/QuranWordTimings/);assert.match(s,/au\.currentTime/);assert.match(s,/function updateWordFollow/);
 assert.doesNotMatch(s,/kun:vaul|demoWord|__kunVaul|motion-lab/);
 assert.match(css,/qr-leaf-ribbon/);assert.match(css,/qr-word-follow/);
});
test('all bundled recordings have independently verified checksums and valid complete source ranges',()=>{
 const fs=require('node:fs'),z=require('node:zlib'),crypto=require('node:crypto'),path='js/data/quran-align/';
 const report=JSON.parse(fs.readFileSync(path+'REPORT.json'));
 assert.deepEqual(new Set(report.map(x=>x.folder)),new Set(W.folders));
 for(const item of report){
   const text=z.gunzipSync(fs.readFileSync(path+item.folder+'.json.gz'));
   assert.equal(crypto.createHash('sha256').update(text).digest('hex'),item.sha256);
   const rows=JSON.parse(text);
   assert.equal(Object.keys(rows).length,item.acceptedAyahs);
   for(const [key,row] of Object.entries(rows)){
     assert.match(key,/^\d+:\d+$/);
     assert.equal(W.validRow(row,row.at(-1)[1],row.at(-1)[3]/1000),true,key);
   }
   for(let i=1;i<=7;i++)assert.ok(rows['1:'+i],item.folder+' missing Fatiha '+i);
 }
 assert.match(fs.readFileSync(path+'ATTRIBUTION.txt','utf8'),/Collin Fair/);
 assert.ok(fs.existsSync(path+'LICENSE-CC-BY-4.0.txt'));
});
