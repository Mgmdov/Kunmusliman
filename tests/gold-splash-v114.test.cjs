'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('approved silent gold launch uses local video without a skip button and keeps accessibility settings',()=>{
 const html=read('index.html'),js=read('js/modules/ui-splash.js'),settings=read('js/modules/iphone-shell.js');
 a.match(html,/<video id="kunSplashVideo" muted playsinline/);a.doesNotMatch(html,/id="kunSplashSkip"/);
 a.ok(fs.statSync(path.join(root,'images/iphone/kun-splash-sharp-v122.mp4')).size<8_000_000);
 a.match(js,/km_shell_splash/);a.match(js,/prefers-reduced-motion/);a.match(js,/video.onended=/);a.doesNotMatch(js,/setTimeout\(function\(\)\{staticFrame\(id,1000\)\},16000\)/);a.match(js,/splash.addEventListener\('click'/);a.doesNotMatch(js,/kunSplashPlay|kunSplashSkip|Воспроизвести заставку/);
 a.match(js,/pending\?\.catch/);a.match(settings,/Заставка при запуске/);
});
test('offline cache contains local splash and returns partial byte ranges',()=>{
 const sw=read('sw.js');for(const f of ['kun-splash-sharp-v122.mp4','kun-splash-first-v122.webp','kun-splash-final-v122.webp'])a.ok(sw.includes('./images/iphone/'+f));
 a.match(sw,/status:206/);a.match(sw,/'Content-Range'/);a.match(sw,/status:416/);
});
test('touch lens remains on the five original destinations, without a search button',()=>{
 const html=read('index.html'),bar=html.match(/<nav class="tab-bar"[^>]*>[\s\S]*?<\/nav>/)[0],lens=read('js/modules/liquid-tab-lens.js'),gestures=read('js/modules/iphone-viewport.js');
 a.deepEqual([...bar.matchAll(/data-tab="([^"]+)"/g)].map(x=>x[1]),['home','hub-quran','azkar','collection','settings']);
 a.match(lens,/width=Math.max\(42,unit-8\)/);a.match(gestures,/lostpointercapture'&&e.target!==tabs/);
});

test('all 24 high-resolution local image atlases are precached within ten MB',()=>{
 const sw=read('sw.js');let bytes=0;
 for(let i=0;i<24;i++){const rel='images/iphone/kun-splash-v122-atlas-'+String(i).padStart(2,'0')+'.webp';a.ok(sw.includes('./'+rel),'missing precache '+rel);const data=fs.readFileSync(path.join(root,rel));a.equal(data.subarray(0,4).toString(),'RIFF');a.equal(data.subarray(8,12).toString(),'WEBP');bytes+=data.length;}
 a.ok(bytes<10000000,'fallback assets total '+bytes);
});
