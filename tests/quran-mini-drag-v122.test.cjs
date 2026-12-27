'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('expanded mini player has a presentation-only collapsible gesture without any playback mutation',()=>{
 const js=read('js/modules/quran-reader.js'),css=read('css/quran-player.css');
 const drag=js.slice(js.indexOf('function bindMiniDrag('),js.indexOf('function renderMini(){'));
 a.match(drag,/miniExpanded=false;sleepMenuOpen=false;renderMini\(\)/);
 a.doesNotMatch(drag,/stopAudio|toggleAudio|\.pause\(|P\.i|au\.src/);
 a.match(drag,/pointermove/);a.match(drag,/pointercancel/);a.match(drag,/lostpointercapture/);
 a.match(js,/qr-mini-handle/);a.match(css,/\.qr-mini-expanded-header\{[^}]*touch-action:none/);
 a.match(css,/--qr-mini-drag/);
});
