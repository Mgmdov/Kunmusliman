'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('approved silent gold launch uses live particles and keeps accessibility settings',()=>{
 const html=read('index.html'),js=read('js/modules/ui-splash.js'),settings=read('js/modules/iphone-shell.js');
 a.match(html,/<canvas id="kunSplashParticles"/);a.doesNotMatch(html,/id="kunSplashVideo"|id="kunSplashSkip"/);
 a.match(js,/km_shell_splash/);a.match(js,/prefers-reduced-motion/);a.match(js,/splash.addEventListener\('click'/);a.doesNotMatch(js,/video\.play|kunSplashPlay|kunSplashSkip|Воспроизвести заставку/);
 a.match(settings,/Заставка при запуске/);
});
test('offline cache contains live scaffold and a tiny local geometry payload instead of film/atlases',()=>{
 const sw=read('sw.js');for(const f of ['data/kun-splash-points-v123.json','js/modules/particle-splash-renderer.js?rev=128','images/iphone/kun-splash-final-v122.webp'])a.ok(sw.includes('./'+f));
 a.doesNotMatch(sw,/kun-splash-(?:sharp-v122\.mp4|v122-atlas)/);
});
test('touch lens remains on the five original destinations, without a search button',()=>{
 const html=read('index.html'),bar=html.match(/<nav class="tab-bar"[^>]*>[\s\S]*?<\/nav>/)[0],lens=read('js/modules/liquid-tab-lens.js'),gestures=read('js/modules/iphone-viewport.js');
 a.deepEqual([...bar.matchAll(/data-tab="([^"]+)"/g)].map(x=>x[1]),['home','hub-quran','azkar','collection','settings']);
 a.match(lens,/width=Math.max\(42,unit-8\)/);a.match(gestures,/lostpointercapture'&&e.target!==tabs/);
});

test('particle geometry uses exactly 42000 permanent destination points and stays under 300 KB',()=>{
 const file=path.join(root,'data/kun-splash-points-v123.json'),geo=JSON.parse(fs.readFileSync(file,'utf8'));a.equal(geo.count,42000);a.equal(Buffer.from(geo.shape,'base64').length,geo.count*5);a.ok(fs.statSync(file).size<300000);
 const renderer=read('js/modules/particle-splash-renderer.js');a.match(renderer,/attribute vec3 target/);a.match(renderer,/smoothstep\(arrival.x,arrival.x\+arrival.y,clock\)/);a.doesNotMatch(renderer,/scatter|mix\(from,to,k\)/);
});
