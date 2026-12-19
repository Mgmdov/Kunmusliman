const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const worker=fs.readFileSync(require.resolve('../sw.js'),'utf8');
test('new settings icons have intrinsic sizes even when old CSS is still cached',()=>{
 const part=html.slice(html.indexOf('class="kun-profile-card"'),html.indexOf('<!-- Пункты меню'));
 const icons=part.match(/<svg\b[^>]+>/g)||[];
 assert.equal(icons.length,3);
 for(const icon of icons){assert.match(icon,/\bwidth="20"/);assert.match(icon,/\bheight="20"/);}
});
test('new page bypasses old asset caches and the matching assets are available offline',()=>{
 for(const path of ['css/v46-ui.css','js/modules/settings.js','js/modules/nickname.js','js/modules/qa.js','js/modules/nav-globals.js']){
  const ref=html.split('"').find(s=>s.startsWith(path+'?v='));
  assert.ok(ref,path);
  assert.ok(worker.includes("'./"+ref+"'"),ref);
 }
});
