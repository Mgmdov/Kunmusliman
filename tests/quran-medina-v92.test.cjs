'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync('js/modules/quran-reader.js','utf8'),css=fs.readFileSync('css/quran-medina.css','utf8');
test('large Medinan text reflows while original page remains selectable',()=>{
 assert.match(s,/function isFixedMedina\(\).*<=40/);
 assert.match(s,/medinaFont.*medina/);
 assert.match(s,/function medinaFlowHtml\(m\)/);
 assert.match(s,/medinaFlowHtml\(data\)/);
 assert.match(css,/qr-medina-fit\{overflow-x:hidden!important;overflow-y:auto!important/);
 assert.match(css,/qr-medina-flow .qr-flow\{[^}]*white-space:normal/);
 assert.match(s,/2\.7','Очень свободный/);assert.match(s,/\['1.75','2.05','2.35','2.7'\]\.includes/);
});
test('preloaded neighbouring node becomes visible without loading or rebuilding the stage',()=>{
 assert.match(s,/if\(!opts.hops&&!opts.carryMedina\)\{renderTop\(\);renderBottom\(\);showLoading\(\);\}/);
 assert.match(s,/old\.track\.lastElementChild\.remove\(\);old\.track\.prepend/);
 assert.match(s,/old\.track\.firstElementChild\.remove\(\);old\.track\.append/);
 assert.match(s,/old\.track\.style\.transform='translateX\(0px\)'/);
 assert.match(s,/if\(!s.ready\(target\)\)/);
 assert.match(s,/go\(target,\{carryMedina:true\}\)/);
});
test('gear is present through all page modes and absent in the table of contents',()=>{
 assert.match(s,/var full=st.view==='page';/);
 assert.match(s,/qr-medina-gear" data-act="settings"/);assert.doesNotMatch(s,/qr-medina-menuhead/);
 assert.match(css,/qr-medina-full .qr-body:not\(\.qr-medina-body\)/);
});
