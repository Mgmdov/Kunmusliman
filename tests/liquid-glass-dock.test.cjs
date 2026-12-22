const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('the existing five destinations are preserved and the enhancement is cached',()=>{
 const html=read('index.html'),sw=read('sw.js');
 const nav=html.match(/<nav class="tab-bar"[\s\S]*?<\/nav>/)[0];
 assert.deepEqual([...nav.matchAll(/data-tab="([^"]+)"/g)].map(x=>x[1]),['home','hub-quran','azkar','collection','settings']);
 for(const asset of ['css/liquid-glass-dock.css?v=lg1','js/modules/liquid-glass-dock.js?v=lg1']){
  assert.ok(html.includes(asset),asset);assert.ok(sw.includes("'./"+asset+"'"),asset);
 }
});
test('existing settings are retained and enhancement is scoped to the enabled preference',()=>{
 const css=read('css/liquid-glass-dock.css'),js=read('js/modules/liquid-glass-dock.js');
 assert.match(css,/body\.glass-on/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(js,/glass-on/);
 assert.match(js,/MutationObserver/);
 assert.match(read('js/modules/v47-features.js'),/kun_glass_v1/);
 assert.match(read('js/modules/v47-features.js'),/gOn/);
 assert.match(read('js/modules/v47-features.js'),/gBlur/);
 assert.match(read('js/modules/v47-features.js'),/gAlpha/);
});
