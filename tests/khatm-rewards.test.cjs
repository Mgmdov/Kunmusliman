// Run with node --test tests/*.test.cjs. No Firebase credentials or network.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function app(...modules) {
  const values = new Map(), events = {}, stars = [];
  let time = +new Date(2026, 11, 18, 12);
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [time])); }
    static now() { return time; }
  }
  const userData = { khatm: {}, unlockedCards: [] };
  const ctx = vm.createContext({
    userData, Date: Clock, URLSearchParams, location: {search:''}, console,
    setTimeout() {}, setInterval() {}, clearTimeout() {},
    document: { getElementById() { return null; } },
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key,v) => values.set(key,String(v))
    },
    SURA_NAMES_RU: [], SAHABI_DATA: [], saveUserData() {}, addXP() {},
    showFirework() {}, showNotification() {}, fetch: async () => ({ok:false}),
    addEventListener(name, fn) { events[name] = fn; },
    awardStars(amount, source, key) { stars.push([amount,key]); },
    unlockCardIfNotHave(id) {
      if (!userData.unlockedCards.includes(id)) userData.unlockedCards.push(id);
    }
  });
  ctx.window = ctx;
  for (const name of modules) {
    const file = path.join(__dirname, '../js/modules/', name + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, {filename:file});
  }
  return { ctx, userData, stars, events, values, advance(ms) { time += ms; } };
}

const {ctx:{GroupKhatmMath: math}} = app('group-khatm');
function group(n) {
  const memberOrder = Array.from({length:n}, (_,i) => 'm'+i);
  return {memberOrder, creator:memberOrder[0], status:'active',
    members:Object.fromEntries(memberOrder.map(u => [u,{done:[]}])),
    assign:math.distribute(memberOrder)};
}
function checkPages(g) {
  const batches = g.memberOrder.map(u => Array.from(math.expand(g.assign[u])));
  const sizes = batches.map(b => b.length);
  assert.ok(Math.max(...sizes)-Math.min(...sizes) <= 1);
  assert.deepEqual(batches.flat().concat(g.archivedDone||[]).sort((a,b)=>a-b),
    Array.from({length:604}, (_,i)=>i+1));
  assert.ok(Object.values(g.assign).flat().every(r => !Array.isArray(r)));
}
test('All group sizes (2–30) cover every page once, even after successive exits', () => {
  for (let n=2; n<=30; n++) {
    const g = group(n);
    checkPages(g);
    let read = 0;
    while (g.memberOrder.length > 1) {
      const u = g.memberOrder[Math.floor(g.memberOrder.length/2)];
      const pages = math.expand(g.assign[u]);
      g.members[u].done = [pages[0], pages[2], pages[2], -1, 605];
      read += 2;
      Object.assign(g, math.leaveChanges(g,u));
      checkPages(g);
      assert.equal(math.totalDone(g),read);
      assert.ok(!g.members[u] && !g.assign[u]);
    }
  }
});
test('Four readers, two non-contiguous pages, exit, then transfer of leadership', () => {
  const g = group(4);
  assert.ok(Object.values(g.assign).every(r => math.expand(r).length===151));
  g.members.m1.done = [152,154];
  g.members.m0.done = [1];
  Object.assign(g,math.leaveChanges(g,'m1'));
  checkPages(g);
  assert.equal(math.totalDone(g),3);
  assert.equal(math.canMark(g,'m0',152),false);
  assert.equal(math.canMark(g,'m1',153),false);
  assert.equal(math.canMark(g,'m0',1),false);
  assert.equal(math.canMark(g,'m0',2),true);
  Object.assign(g,math.leaveChanges(g,'m0'));
  assert.equal(g.leader,'m2');
  checkPages(g);
  assert.equal(math.totalDone(g),3);
  Object.assign(g,math.leaveChanges(g,'m2'));
  checkPages(g);
  Object.assign(g,math.leaveChanges(g,'m3'));
  assert.equal(g.status,'closed');
});
test('Only distinct assigned pages count, and 603 pages never display 100%', () => {
  const g = group(3);
  assert.deepEqual(g.memberOrder.map(u=>math.expand(g.assign[u]).length),[202,201,201]);
  for (const u of g.memberOrder) g.members[u].done = math.expand(g.assign[u]);
  g.members.m2.done.pop();
  g.members.m1.done.push(604);
  assert.equal(math.totalDone(g),603);
  assert.equal(math.progress(g),99);
  assert.equal(math.canMark(g,'m2',604),true);
  g.members.m2.done.push(604);
  assert.equal(math.progress(g),100);
  assert.equal(math.canMark(g,'m2',604),false);
  assert.deepEqual(Array.from(math.expand([[1,2],{from:2,to:3}])),[1,2,3]);
});
test('Page 604 closes one personal cycle and queues the last page even offline', () => {
  const {ctx,userData,values,advance} = app('khatm');
  const k = userData.khatm;
  Object.assign(k,{currentPage:604,readPages:603,completedKhatms:0});
  ctx.advanceKhatmPages(20);
  ctx.advanceKhatmPages(1);
  assert.equal(k.completedKhatms,1);
  assert.equal(k.currentPage,1);
  assert.equal(k.readPages,0);
  assert.equal(k.totalPagesRead,604);
  assert.deepEqual(Array.from(userData.surahPendingPages),[604]);
  assert.ok(['k1','mira_isra'].every(c => userData.unlockedCards.includes(c)));
  advance(7*86400000);
  ctx.advanceKhatmPages(1);
  assert.equal(k.totalPagesRead,605);
});
test('Repair a stuck cycle once, and do not award a full cycle for jumping to surah 114', () => {
  const {ctx,userData,events} = app('khatm');
  userData.khatm.currentSura = 114;
  ctx.completeCurrentSurah();
  assert.ok(!userData.khatm.completedKhatms);
  userData.khatm.readPages = 604;
  events['kun:entry-ready']();
  events['kun:entry-ready']();
  assert.equal(userData.khatm.completedKhatms,1);
});
test('Friday, exactly 1,000 salawat and five minutes, once per account', () => {
  const {ctx,userData,advance,stars} = app('khatm','zikr');
  ctx.recordSalawatCount(999);
  ctx.checkMuhammadCardCondition();
  assert.ok(!userData.muhammadSecretRitual);
  ctx.recordSalawatCount(1);
  ctx.checkMuhammadCardCondition();
  advance(299999);
  ctx.checkMuhammadCardCondition();
  assert.equal(stars.length,0);
  advance(1);
  ctx.checkMuhammadCardCondition();
  ctx.checkMuhammadCardCondition();
  assert.deepEqual(stars,[[10000,'secret:muhammad-seal-1000-friday-pause']]);
  assert.deepEqual(userData.unlockedCards,['p24']);
});
test('Overshoot, Saturday and reading a surah give no Friday card', () => {
  const {ctx,advance,userData} = app('khatm','zikr');
  const prophets = [];
  ctx.unlockProphet = id => prophets.push(id);
  ctx.unlockSurahAchievement(33);
  assert.ok(!prophets.includes(24));
  ctx.recordSalawatCount(1000);
  ctx.checkMuhammadCardCondition();
  ctx.recordSalawatCount(1);
  advance(300000);
  ctx.checkMuhammadCardCondition();
  assert.ok(!userData.muhammadSecretRitual);
  advance(86400000);
  ctx.recordSalawatCount(1000);
  ctx.checkMuhammadCardCondition();
  advance(300000);
  ctx.checkMuhammadCardCondition();
  assert.ok(!userData.unlockedCards.includes('p24'));
});

test('sync keeps the five-minute pause when both counters equal 1000', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');
  const body = src.slice(src.indexOf('    function compareKhatm('), src.indexOf('    async function loadUserData('));
  const day = '2026-12-18', startedAt = Date.parse(day + 'T09:00:00Z');
  const timer = { date: day, count: 1000, startedAt };
  const make = extra => ({ lastSalawatDate: day, dailySalawat:1000, ...extra });
  const merge = (local, cloud) => {
    const userData = make(local);
    const ctx = { userData, Date: {now:()=>startedAt + 60000}, ensureFullDataStructure() {} };
    vm.runInNewContext(body, ctx);
    ctx.mergeProgress(make(cloud));
    return userData;
  };
  assert.equal(merge({muhammadSecretRitual:timer},{muhammadSecretRitual:null}).muhammadSecretRitual.startedAt, startedAt);
  assert.equal(merge({muhammadSecretRitual:timer},{muhammadSecretRitual:{...timer,startedAt:startedAt+1000}}).muhammadSecretRitual.startedAt, startedAt+1000);
  assert.equal(merge({muhammadSecretRitual:timer},{dailySalawat:1001,muhammadSecretRitual:null}).muhammadSecretRitual,null);
});

test('clipboard failure opens manual copy instead of reporting success', async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/modules/group-khatm.js'), 'utf8');
  const body = src.slice(src.indexOf('  async function invite('), src.indexOf('  async function leave('));
  const toasts = [], manual = [];
  const ctx = { location:{origin:'https://example.test',pathname:'/app/'}, navigator:{clipboard:{
    async writeText(){throw Error('Clipboard permission denied');}
  }}, toast:x=>toasts.push(x), prompt:(_,text)=>manual.push(text) };
  ctx.window=ctx;
  const helper=src.split('\n').find(line=>line.includes('function publicText('));
  vm.runInNewContext(helper+'\n'+body, ctx);
  await ctx.invite({name:'Тест',code:'123456'});
  assert.equal(toasts.length,0);
  assert.match(manual[0], /https:\/\/example\.test\/app\/\?room=123456/);
});

test('guest notices distinguish a real reading star from login-only daily-task rewards', () => {
  const {ctx,userData} = app('rewards-core');
  const source = fs.readFileSync(path.join(__dirname, '../js/modules/nickname.js'), 'utf8');
  const notices = [], rewards = [];
  ctx.document.querySelector = () => null;
  ctx.document.createElement = () => ({style:{}});
  ctx.document.body = {appendChild(el){notices.push(el.innerHTML);}};
  ctx.showNotification = text => notices.push(text);
  ctx.completeDailyTask = id => rewards.push(id);
  const a = source.indexOf('var origCompleteDailyTask=');
  vm.runInContext(source.slice(a, source.indexOf('// (v55)', a)), ctx);
  ctx.completeDailyTask('read_quran');
  assert.equal(rewards.length, 0);
  assert.match(notices[0], /награды за ежедневные задания/);
  assert.doesNotMatch(notices[0], /чтобы получать звёзды/);
  assert.equal(ctx.awardStars(1,'Чтение страницы Корана','test:page'),true);
  assert.equal(userData.stars.totalStars,1);
  assert.match(notices[1], /\+1 звезда/);
  ctx._currentUser = { uid:'registered', isAnonymous:false };
  ctx.completeDailyTask('read_quran');
  assert.deepEqual(rewards,['read_quran']);
});

function achievementApp(overrides = {}) {
  const { ctx, userData, stars } = app();
  const elements = new Map(), renders = [], earnedXP = [], opened = [];
  Object.assign(userData, {achievements:[], unlockedCards:[], ...overrides});
  ctx.SURA_NAMES_RU = Array.from({length:114}, (_,i)=>'Сура '+(i+1));
  ctx.PROPHETS_DATA = [];
  ctx.BATTLE_DATA = [{id:'test-battle'}];
  ctx.ALL_CARDS = [];
  ctx.addXP = n => earnedXP.push(n);
  ctx.saveUserData = () => renders.push('save');
  ctx.renderCollection = () => renders.push('collection');
  ctx.showCardStory = (...args) => opened.push(args);
  for (const id of ['storyIcon','storyTitle','storyText','storyModal','openAchievementCardBtn','achievementsList']) elements.set(id,{style:{}});
  ctx.document.getElementById = id => elements.get(id) || null;
  ctx.document.querySelectorAll = () => [];
  const source = fs.readFileSync(path.join(__dirname, '../js/modules/stars.js'), 'utf8');
  vm.runInContext(source,ctx);
  ctx.setTimeout = cb => cb();
  return {ctx,userData,stars,earnedXP,renders,elements,opened};
}

test('collection goals count chest, Friday and secret cards without counting duplicates', () => {
  const {ctx,userData} = achievementApp({
    unlockedCards: Array.from({length:47}, (_,i)=>'card'+i),
    jumaCards:[{id:'friday'},{id:'card0'}],
    chestCards:{chest:{count:4},card1:{count:3}},
    easterEggs:{secret:true, locked:false}
  });
  assert.equal(vm.runInContext("ALL_ACHIEVEMENTS_FULL.find(a=>a.id==='collection50').current()",ctx),50);
  assert.equal(vm.runInContext("ALL_ACHIEVEMENTS_FULL.find(a=>a.id==='collection50').check()",ctx),true);
  userData.unlockedCards=[]; userData.jumaCards=[]; userData.easterEggs={};
  assert.equal(vm.runInContext("ALL_ACHIEVEMENTS_FULL.find(a=>a.id==='firstCard').check()",ctx),true);
});

test('legacy flag restores its card only, and does not award XP or stars again', () => {
  const {ctx,userData,stars,earnedXP,renders} = achievementApp({achievements:['firstPage','firstCard']});
  ctx.checkAllAchievements();
  assert.ok(userData.unlockedCards.includes('ach_firstPage'));
  assert.ok(userData.unlockedCards.includes('ach_firstCard'));
  assert.equal(renders.filter(x=>x==='save').length,1);
  ctx.checkAllAchievements();
  assert.equal(userData.unlockedCards.filter(x=>x==='ach_firstPage').length,1);
  assert.equal(renders.filter(x=>x==='save').length,1);
  assert.deepEqual(stars,[]); assert.deepEqual(earnedXP,[]);
});

test('achievement row opens its own details and shows a working card button', () => {
  const {ctx,elements,opened} = achievementApp({achievements:['juz1']});
  ctx.showAchievementStory=()=>{throw Error('Legacy renderer called');};
  ctx.renderAchievements();
  const row=elements.get('achievementsList').innerHTML;
  const action=row.match(/onclick="([^"]*\('juz1'\))"/)?.[1];
  assert.ok(action);
  vm.runInContext(action,ctx);
  assert.match(elements.get('storyText').innerHTML,/Достижение получено/);
  assert.match(elements.get('storyText').innerHTML,/Открыть карточку/);
  elements.get('openAchievementCardBtn').onclick();
  assert.equal(opened[0][0],'ach_juz1');
});
test('managed profile legacy P24 interval cannot grant even if local ritual appears ready',()=>{
 const {ctx,userData,advance,stars}=app('khatm','zikr');
 ctx.recordSalawatCount(1000);ctx.checkMuhammadCardCondition();advance(300000);
 ctx.window.kunWalletLegacyMutationAllowed=()=>false;ctx.checkMuhammadCardCondition();
 assert.equal(stars.length,0);assert.ok(!userData.unlockedCards.includes('p24'));assert.ok(!userData.muhammadSecretRitualClaimed);
});
