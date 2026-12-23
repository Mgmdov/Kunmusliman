const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('reference composition uses overlay navigation and a continuous sheet',()=>{
 const css=fs.readFileSync('css/emerald-mountains.css','utf8');
 assert.match(css,/em-reference-nav/);
 assert.match(css,/em-reference-sheet/);
 assert.match(css,/\.em-reference-collection/);
});
test('photo refinement maintains direct real data controls and does not add network or account writes',()=>{
 const js=fs.readFileSync('js/modules/emerald-mountains.js','utf8');
 assert.match(js,/function refineReferenceComposition/);
 assert.match(js,/collectionProgressRing/);
 assert.match(js,/settingsEmail/);
 assert.doesNotMatch(js,/fetch\(|localStorage\.setItem|firebase\./);
});
