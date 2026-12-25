const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),path=require('node:path');
test('all four chest models return constrained physical geometry with front, two sides and barrel lid facets',()=>{
 const {renderKunChestModel}=require('../js/modules/chest-models.js');
 for(const type of ['wooden','silver','gold','emerald']){
  const html=renderKunChestModel(type);assert.match(html,new RegExp('data-chest-model="'+type+'"'));assert.match(html,/aria-hidden="true"/);
  assert.match(html,/kun-cm-front/);assert.match(html,/kun-cm-back/);assert.match(html,/kun-cm-left/);assert.match(html,/kun-cm-right/);assert.match(html,/kun-cm-cap-l/);assert.match(html,/kun-cm-cap-r/);
  assert.equal((html.match(/class="kun-cm-facet"/g)||[]).length,9);
  assert.doesNotMatch(html,/<img|<canvas|<svg|https?:|url\(/i);
 }
 const bad=renderKunChestModel('" onclick="alert(1)');assert.match(bad,/data-chest-model="wooden"/);assert.doesNotMatch(bad,/alert/);
});
test('3D model is a physical CSS mesh without a texture image or dependency',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../css/chest-models.css'),'utf8');
 assert.match(css,/transform-style:\s*preserve-3d/);
 assert.match(css,/perspective:/);
 assert.match(css,/translateZ\(/);assert.match(css,/rotateY\(/);assert.match(css,/rotateX\(/);
 assert.doesNotMatch(css,/url\(|@import|https?:/i);
 assert.match(css,/prefers-reduced-motion/);
});

test('optional animated opening uses the same physical mesh and a back-hinged lid group',()=>{
 const {renderKunChestModel}=require('../js/modules/chest-models.js');
 const html=renderKunChestModel('emerald',{large:true,animated:true});
 assert.match(html,/kun-cm-large kun-cm-animated/);assert.match(html,/class="kun-cm-lid"/);
 const css=fs.readFileSync(path.join(__dirname,'../css/chest-models.css'),'utf8');
 assert.match(css,/transform-origin:0 calc\(-12.5\*var\(--u\)\) calc\(-20.5\*var\(--u\)\)/);
 assert.match(css,/\.chest-opening-lid .kun-cm-animated .kun-cm-lid/);
 assert.match(css,/rotateX\(72deg\)/);
});
