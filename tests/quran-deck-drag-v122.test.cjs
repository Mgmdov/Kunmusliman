'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('cassette sheet supports scoped native pointer dragging, cancellation and safe return',()=>{
 const js=read('js/modules/quran-cassette-deck.js'),css=read('css/quran-cassette-deck.css');
 a.match(js,/function bindSheetDrag/);for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])a.ok(js.includes("'"+type+"'"),type);
 a.match(js,/setPointerCapture/);a.match(js,/e\.target\.closest\('button/);a.match(js,/sheetDrag\.height/);
 a.match(js,/qd-sheet-offset/);a.match(js,/function resetSheetMotion/);a.match(js,/setSurface\('main'\)/);
 a.match(css,/\.qd-settings-header\{[^}]*touch-action:none/);a.match(css,/\.qd-settings-scroll\{[^}]*touch-action:pan-y/);
 a.match(css,/qd-sheet-settling/);a.match(css,/translate3d\(0,var\(--qd-sheet-offset/);
});
