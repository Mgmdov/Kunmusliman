const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('js/modules/companion-stories.js','utf8');
test('companion library and reading overlay have a safe-area back header and independent scroll region',()=>{
 const css=fs.existsSync('css/companion-stories.css')?fs.readFileSync('css/companion-stories.css','utf8'):'';
 assert.match(css,/\.companion-header[^}]*env\(safe-area-inset-top,\s*0px\)/s);
 assert.match(css,/\.companion-back[^}]*min-height:\s*48px/s);
 assert.match(css,/\.companion-scroll[^}]*overflow-y:\s*auto/s);
 assert.match(css,/body\.theme-dark[^}]*--cs-paper/s);
 assert.match(src,/companion-header/);
 assert.match(src,/companion-scroll/);
 assert.match(src,/companion-back/);
 assert.doesNotMatch(src,/root\.style\.cssText|modal\.style\.cssText/);
});
test('companion stylesheet is part of the app and both offline precache lists',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 assert.match(html,/css\/companion-stories\.css[^"]*/);
 assert.equal((sw.match(/css\/companion-stories\.css/g)||[]).length,2);
});
test('biography source text, review links, and explicit one-time acknowledgement remain',()=>{
 assert.match(src,/window\.kunVerifiedCard\?\.\(\{id:'s'\+p\.id, story:p\.story, title:p\.titleMeaning, arabic:p\.arabicTitle\}\)/);
 assert.match(src,/esc\(p\.story\|\|'История пока не добавлена\.'\)/);
 assert.match(src,/window\.kunCardSourcesHTML\?\.\(p\)/);
 assert.match(src,/if\(already\)return/);
 assert.match(src,/unlockCardIfNotHave\('s'\+id\)/);
 assert.match(src,/window\.awardStars\(2,'Изучение истории сподвижника: '\+\(p\.fullName\|\|p\.name\),'story:sahabi:'\+id\)/);
 assert.match(src,/window\.addXP\(100\)/);
});
