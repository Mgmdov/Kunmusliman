'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('cassette has a full scene and separate accessible settings overlay with all original controls',()=>{
 const js=read('js/modules/quran-cassette-deck.js'),css=read('css/quran-cassette-deck.css');
 a.match(js,/qd-settings-open[^>]*data-qd="settings-open"[^>]*aria-controls="qdSettings"/);
 a.match(js,/id="qdSettings"[^>]*hidden/);
 a.match(js,/qd-settings-panel[^>]*role="dialog"/);
 a.match(js,/aria-label="Настройки магнитофона"/);
 a.match(js,/id="qdSurah"/);a.match(js,/id="qdClick"/);a.match(js,/qd-ambience/);
 a.match(js,/if\(a==='settings-open'\)/);a.match(js,/if\(a==='settings-close'\)/);
 a.match(css,/\.qd-settings-sheet\[hidden\]\{display:none!important\}/);
 a.match(css,/\.qd-scroll\{[^}]*position:absolute[^}]*inset:0/);
});
test('reciter selection is explicit visually, persists without triggering playback, and remains distinct from play state',()=>{
 const js=read('js/modules/quran-cassette-deck.js'),css=read('css/quran-cassette-deck.css');
 a.match(js,/class="qd-rec-chosen"/);a.match(js,/aria-pressed/);
 a.match(css,/qd-rec-item\[aria-pressed=true\]/);a.match(css,/\.qd-rec-chosen/);
 a.match(js,/kun_deck_reciter/);a.match(js,/function selectCassette[^]*engine\.choose\(id\)/);
 a.doesNotMatch(js.match(/function selectCassette[^]*?function eject/)[0],/engine\.start\(/);
});
