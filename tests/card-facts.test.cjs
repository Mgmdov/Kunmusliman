const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = p => fs.readFileSync(p, 'utf8');
function cards() {
  const window = {};
  vm.runInNewContext(read('js/modules/card-facts.js'), {window, URL});
  return window;
}
test('all 65 historical chest cards have corrected copy and a primary-source link', () => {
  const { kunVerifiedCard: revise } = cards();
  for (let n=1;n<=65;n++) {
    const id = 'ch'+String(n).padStart(2,'0');
    const card = revise({id, story:'old', rarity:'epic', condition:'test-condition'});
    assert.equal(card.id,id); assert.equal(card.rarity,'epic'); assert.equal(card.condition,'test-condition');
    assert.notEqual(card.story,'old',id); assert(card.sources.some(s=>s[1].startsWith('https://')),id);
  }
  const khaybar=revise({id:'ch44',story:'Нога говорит. Бишр умер сразу.'});
  assert.match(khaybar.story,/Бишр/);
  assert.doesNotMatch(khaybar.story,/нога|сразу/i);
  assert(khaybar.sources.some(s=>s[1]==='https://sunnah.com/abudawud:4512'));
});
test('corrected copy suppresses stale duplicate quotations and avoids overriding game data', () => {
  const {kunVerifiedCard: revise} = cards();
  const original=Object.freeze({id:'j5',type:'juma',rarity:'legendary',hadith:'stale',ayah:'stale'});
  const juma=revise(original);
  assert.equal(juma.hadith,'');
  assert.equal(juma.ayah,'');
  assert.equal(juma.rarity,'legendary');
  const unrelated={id:'custom',story:'still present'};
  assert.equal(revise(unrelated),unrelated);
  assert.doesNotMatch(revise({id:'su36'}).story,/сердце Корана|умерш/iu);
  assert.match(revise({id:'ch30'}).story,/ангел гор/iu);
  assert.doesNotMatch(revise({id:'s7',title:'Амин уммы'}).title,/Амин уммы/iu);
});
test('source links use trusted HTTPS hostnames, safe escaping and rel attributes', () => {
  const {kunCardSourcesHTML: html} = cards();
  const result=html({sources:[['<пример>', 'https://sunnah.com/bukhari:2617'],['wrong', 'javascript:alert(1)'],['lookalike', 'https://sunnah.com.example.org/test'],['credential', 'https://user@sunnah.com/test']]});
  assert.match(result,/&lt;пример&gt;/);
  assert.match(result,/href="https:\/\/sunnah\.com\/bukhari:2617"/);
  assert.match(result,/rel="noopener noreferrer"/);
  assert.doesNotMatch(result,/javascript:|lookalike|credential/);
  assert.equal(html({sources:[]}), '');
});
test('HTML loads fact corrections before collection initialization and the service worker caches matching versions', () => {
  const html=read('index.html'), sw=read('sw.js');
  const script=html.match(/src="(js\/modules\/card-facts\.js\?v=[^"]+)"/);
  assert(script);
  assert(script.index < html.indexOf('src="js/app.js'));
  assert(sw.includes('./'+script[1]));
  assert.match(sw,/card-facts/);
});
