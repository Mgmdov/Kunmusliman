const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const countHelper = fs.readFileSync(path.join(__dirname, '../js/modules/stars.js'), 'utf8').split('// ========== БАЗОВЫЕ ДОСТИЖЕНИЯ')[0];
const source = fs.readFileSync(path.join(__dirname, '../js/modules/leaderboard.js'), 'utf8');

function start() {
  const tabs = [], queries = [], writes = [], profile = [], handlers = {};
  const nodes = {
    lbTabs: { children: tabs, appendChild(el) { tabs.push(el); } },
    lbSearch: { addEventListener() {} }, lbSearchBtn: {}, lbContent: {}
  };
  const doc = {exists: true, data: () => ({name:'Peer', xp:8, stars:17, level:2, streak:3, pages:4, khatms:5, zikr:6, cards:7})};
  const get = () => Promise.resolve({forEach() {}});
  const collection = {
    orderBy(field, direction) { queries.push([field,direction]); return {limit:()=>({get})}; },
    doc: () => ({ get: () => Promise.resolve(doc), set: (data,options) => {writes.push({data,options}); return Promise.resolve();} })
  };
  const userData = {khatm:{completedKhatms:2, readPages:5}, totalZikrOverall:101, xp:25, level:4,
    stars:{totalStars:90}, streakData:{streak:3}, chestCards:{chest:{}}, unlockedCards:['regular','shared'],
    jumaCards:[{id:'friday'},'shared'], easterEggs:{egg:true}};
  const ctx = {userData, document:{
    getElementById: name => nodes[name] ?? null,
    createElement() { return { attrs:{}, setAttribute(k,v){this.attrs[k]=v;}, classList:{add(){},remove(){}}, addEventListener(name,fn){handlers[name]=fn;}, contains(){return true;} }; },
    body:{appendChild(el){if(el.className==='lb-modal')profile.push(el);}}
  }, setTimeout(){}, clearTimeout(){}, _db:{collection:()=>collection}, _currentUser:{uid:'me'},
    kunPublicIdentityText:(value,fallback)=>value||fallback,
    firebase:{firestore:{FieldValue:{serverTimestamp:()=> 'SERVER_TIME', delete:()=> 'DELETE_FIELD'}}}
  };
  ctx.window=ctx;
  vm.runInNewContext(countHelper + '\n' + source,ctx);
  return {ctx,tabs,queries,writes,profile,userData,handlers};
}

test('the public ranking opens on khatms and offers only three categories', () => {
  const {ctx,tabs,queries}=start();
  ctx.openLeaderboard();
  assert.deepEqual(tabs.map(t=>t.innerHTML.replace(/<i>[^<]*<\/i>/g,'')), ['Хатмы','Зикры','Коллекция карточек']);
  assert.deepEqual(tabs.map(t=>t.attrs['aria-pressed']),['true','false','false']);
  for (const tab of tabs.slice(1)) tab.onclick();
  assert.deepEqual(tabs.map(t=>t.attrs['aria-pressed']),['false','false','true']);
  assert.deepEqual(queries, [['khatms','desc'],['zikr','desc'],['cards','desc']]);
});

test('public sync counts all unique cards and does not send personal metrics', () => {
  const {ctx,writes,userData}=start();
  ctx._updLB(true);
  const { data }=writes[0];
  assert.equal(data.cards,5);
  assert.equal(data.khatms,2);
  assert.equal(data.zikr,101);
  for (const key of ['xp','stars','streak','level','pages','email']) assert.equal(data[key], 'DELETE_FIELD');
  assert.equal(userData.stars.totalStars,90);
  assert.equal(userData.xp,25);
  ctx._currentUser.isAnonymous=true;
  ctx._updLB(true);
  assert.equal(writes.length,1);
});

test('public profile hides legacy metrics even if still present in storage', async () => {
  const {ctx,profile}=start();
  ctx._lbProfile('peer');
  await Promise.resolve();
  assert.match(profile[0].innerHTML,/Хатмы.*Зикры.*Коллекция карточек/);
  assert.doesNotMatch(profile[0].innerHTML,/Ур\.|XP|Звёзды|Серия|Страницы/);
});

test('ranking profile button opens the selected synthetic peer',()=>{
  const {ctx,handlers}=start();
  const opened=[];
  ctx._lbProfile=id=>opened.push(id);
  ctx.openLeaderboard();
  handlers.click({target:{closest:()=>({dataset:{lbProfile:'sample-member'}})}});
  assert.deepEqual(opened,['sample-member']);
});
