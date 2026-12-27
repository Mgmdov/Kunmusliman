'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('approved silent gold launch uses local bounded video, skip and accessibility settings',()=>{
 const html=read('index.html'),js=read('js/modules/ui-splash.js'),settings=read('js/modules/iphone-shell.js');
 a.match(html,/<video id="kunSplashVideo" muted playsinline/);a.doesNotMatch(html,/id="kunSplashSkip"/);
 a.ok(fs.statSync(path.join(root,'images/iphone/kun-splash-full-v116.mp4')).size<3_000_000);
 a.match(js,/km_shell_splash/);a.match(js,/prefers-reduced-motion/);a.match(js,/video.onended=function\(\)\{if\(id===run\)staticFrame\(id,850\)\}/);a.match(js,/setTimeout\(function\(\)\{staticFrame\(id,1000\)\},16000\)/);a.doesNotMatch(js,/splash.addEventListener\('click'/);
 a.match(js,/pending\?\.catch/);a.match(settings,/Заставка при запуске/);
});
test('offline cache contains local splash and returns partial byte ranges',()=>{
 const sw=read('sw.js');for(const f of ['kun-splash-full-v116.mp4','kun-splash-first.webp','kun-splash-final.webp'])a.ok(sw.includes('./images/iphone/'+f));
 a.match(sw,/status:206/);a.match(sw,/'Content-Range'/);a.match(sw,/status:416/);
});
test('touch lens remains on the five original destinations, without a search button',()=>{
 const html=read('index.html'),bar=html.match(/<nav class="tab-bar"[^>]*>[\s\S]*?<\/nav>/)[0],lens=read('js/modules/liquid-tab-lens.js'),gestures=read('js/modules/iphone-viewport.js');
 a.deepEqual([...bar.matchAll(/data-tab="([^"]+)"/g)].map(x=>x[1]),['home','hub-quran','azkar','collection','settings']);
 a.match(lens,/width=Math.max\(42,unit-8\)/);a.match(gestures,/lostpointercapture'&&e.target!==tabs/);
});
