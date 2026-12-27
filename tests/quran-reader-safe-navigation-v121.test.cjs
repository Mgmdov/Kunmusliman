'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const R=f=>fs.readFileSync(f,'utf8');
test('reading settings retain a safe top boundary rather than a full-screen sheet under the status bar',()=>{
  const css=R('css/iphone-shell.css');
  a.match(css,/--qr-settings-safe-top:/);
  a.match(css,/height:calc\(100% - var\(--qr-settings-safe-top\)\)/);
  a.match(css,/max-height:calc\(100% - var\(--qr-settings-safe-top\)\)/);
  a.match(css,/\.qr-settings-head[^{}]*\{[^}]*position:sticky[^}]*top:0/);
});
test('full reader includes a door exit beside the gear, hidden behind settings, using existing safe close action',()=>{
  const js=R('js/modules/quran-reader.js'),css=R('css/iphone-shell.css');
  a.match(js,/class="qr-medina-exit" data-act="close" aria-label="Выйти из Корана"/);
  a.match(css,/\.qr-medina-exit\{[^}]*right:calc\(/);
  a.match(css,/qr-sheet-wrap\.show\)[^{}]*\.qr-medina-exit[^{}]*\{display:none!important\}/);
  a.match(js,/case 'close':closeQR\(false\)/);
});
