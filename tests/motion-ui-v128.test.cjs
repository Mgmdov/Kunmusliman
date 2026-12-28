const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('real Motion spring sampling is bounded, deterministic and native CSS compatible',async()=>{
 const {motionCurve,installMotionUI}=await import('../js/modules/motion-ui-v128.mjs');
 for(const key of ['rebound','dismiss','dock','icon','deal']){
  const curve=motionCurve(key),a=curve.match(/^linear\((.*)\)$/)[1].split(',').map(Number);
  assert.equal(a[0],0);assert.equal(a.at(-1),1);assert.ok(a.length>=10&&a.length<=40);assert.ok(a.every(x=>Number.isFinite(x)&&x>=0&&x<=1.02));
  assert.equal(motionCurve(key),curve);
  if(key==='dismiss')assert.ok(a.every((x,i)=>!i||x>=a[i-1]));
 }
 const values={};assert.equal(installMotionUI({style:{setProperty:(a,b)=>values[a]=b}},{supports:()=>false}),false);assert.equal(Object.keys(values).length,0);
 assert.equal(installMotionUI({style:{setProperty:(a,b)=>values[a]=b}},{supports:()=>true}),true);assert.equal(Object.keys(values).length,5);
 assert.match(values['--kun-motion-rebound'],/^linear\(/);
});
test('motion stays presentation-only and no library duplication or delayed reduced motion',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8'),deck=fs.readFileSync('js/modules/quran-cassette-deck.js','utf8'),reader=fs.readFileSync('js/modules/quran-reader.js','utf8'),shell=fs.readFileSync('css/iphone-shell.css','utf8'),main=fs.readFileSync('css/main.css','utf8');
 assert.match(html,/motion-ui-v128\.mjs\?rev=131/);assert.match(sw,/motion-ui-v128\.mjs\?rev=131/);assert.match(sw,/vendor\/motion-15\.0\.3\/spring\.mjs/);
 assert.match(deck,/--qd-sheet-ease/);assert.match(reader,/--qr-mini-ease/);
 assert.match(deck,/km-still/);assert.match(reader,/km-still/);
 assert.match(shell,/--kun-motion-dock/);assert.match(main,/kun-deal/);
 assert.ok(fs.statSync('js/vendor/motion-15.0.3/spring.mjs').size<6000);assert.doesNotMatch(html,/anime(?:js)?[.-]|lottie[.-]|konva[.-]/i);
});
