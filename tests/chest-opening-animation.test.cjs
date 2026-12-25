const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync('js/modules/chest.js', 'utf8');
const data = fs.readFileSync('js/modules/chest-cards-data.js','utf8');

function fixture({ reduced = false, artReady = true, stars = 10000, free = false, duplicate = false } = {}) {
  const timers = [];
  const classes = new Set(['chest-stage-shaking']);
  const stage = {
    classList: { add: c => classes.add(c), remove: c => classes.delete(c) },
    querySelector: sel => ({
      '.chest-shake-wrapper': { classList: { add: c => classes.add(c) } },
      '.cp-lid-base': { complete: true, naturalWidth: artReady ? 520 : 0 },
      '.cp-lid-layer': { complete: true, naturalWidth: artReady ? 520 : 0 },
    })[sel] ?? null,
    innerHTML: ''
  };
  let overlay = null, saved=0, history=0;
  const document = {
    createElement() { return { isConnected:false, classList:{add:c=>classes.add(c),contains:c=>classes.has(c)},querySelector:()=>stage,remove(){this.isConnected=false;overlay=null;}}; },
    body:{appendChild(n){n.isConnected=true;overlay=n;}},
    getElementById(id) { return id==='chestOpeningStage' ? (overlay?stage:null) : id==='chestOpeningOverlay'?overlay:null; }
  };
  const ctx=vm.createContext({document, console:{log(){}}, setTimeout:(f,ms)=>timers.push([ms,f]),setInterval(){},requestAnimationFrame:f=>f(),matchMedia:()=>({matches:reduced})});
  ctx.window=ctx;
  vm.runInContext(data,ctx);
  vm.runInContext(src,ctx);
  timers.length=0;
  const known={id:'ch63',name:'Аль-Каусар',title:'Райская река',rarity:'mythic',story:'Пример'};
  Object.assign(ctx,{
    userData:{stars:{totalStars:stars},chestCards:duplicate?{ch63:{count:1}}:{},streakWoodenChests:free?{'2026-12-01':'ready'}:{}},
    renderChestCardLarge:c=>'<div class="test-card">'+c.id+'</div>',
    rollChestCard:()=>known,
    addRewardToHistory(){history++},saveData(){saved++}
  });
  return {ctx,stage,classes,timers,known,get overlay(){return overlay}, get calls(){return [saved,history]},run(ms){const ts=timers.filter(t=>t[0]<=ms).sort((a,b)=>a[0]-b[0]);for(const t of ts){timers.splice(timers.indexOf(t),1);t[1]();}}};
}
for(const type of ['wooden','silver','gold','emerald']){
  test(type+': original chest and individual lid layers; unchanged debit and one reward',()=>{
    const f=fixture();f.ctx.openChestOfType(type);f.ctx.openChestOfType(type);
    const art=f.overlay.innerHTML;
    assert.ok(art.includes('star-'+type+'.jpg'));
    assert.ok(art.includes(type+'-opened.webp'));
    assert.ok(art.includes(type+'-lid.webp'));
    assert.ok(art.includes('chest-flight-card'));
    assert.equal(f.ctx.userData.stars.totalStars,10000-f.ctx.CHEST_TYPES[type].cost);
    assert.deepEqual(f.calls,[1,1]);
    f.run(650);assert.ok(f.classes.has('chest-photo-layered'));
    f.run(1110);assert.ok(f.classes.has('chest-stage-flight'));
    f.run(2100);assert.match(f.stage.innerHTML,/Аль-Каусар/);
    assert.deepEqual(f.calls,[1,1]);
  });
}
test('missing assets fall back to the original opening but still reveal the reward',()=>{
  const f=fixture({artReady:false});f.ctx.openChestOfType('gold');f.run(650);
  assert.ok(f.classes.has('chest-stage-opening'));assert.ok(!f.classes.has('chest-photo-layered'));
  f.run(2100);assert.match(f.stage.innerHTML,/Аль-Каусар/);
});
test('reduced motion shows the actual reward without setTimeout or animated copy',()=>{
  const f=fixture({reduced:true});f.ctx.openChestOfType('silver');
  assert.match(f.stage.innerHTML,/Аль-Каусар/);assert.doesNotMatch(f.overlay.innerHTML,/chest-flight-card/);
  assert.equal(f.timers.length,0);
});
test('closing old overlay prevents its timers from replacing any future overlay',()=>{
  const f=fixture();f.ctx.openChestOfType('gold'); f.ctx.closeChestOpening(); f.run(2100);
  assert.equal(f.overlay,null);assert.equal(f.stage.innerHTML,'');
});
test('the free wooden chest still spends no stars and is marked opened',()=>{
  const f=fixture({free:true,stars:0});f.ctx.openChestOfType('wooden');
  assert.equal(f.ctx.userData.stars.totalStars,0);
  assert.equal(f.ctx.userData.streakWoodenChests['2026-12-01'],'opened');
  assert.deepEqual(f.calls,[1,1]);f.run(2100);assert.match(f.stage.innerHTML,/Аль-Каусар/);
});

test('treasure vault animates earned chests without awarding collection cards',()=>{
  let actors=[], animations=[], awards=[], save=0;
  const today=new Date(), monday=new Date(today);
  monday.setDate(today.getDate()-(today.getDay()+6)%7);
  const date=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const doc={addEventListener(){},getElementById(){return null;},head:{appendChild(){}},
    createElement:()=>({querySelector:()=>({}),remove(){}}),body:{appendChild:n=>actors.push(n)}};
  const ctx=vm.createContext({document:doc,console:{log(){}},setTimeout(){},setInterval(){},
    localStorage:{getItem(){return '0'},setItem(){}},
    __kunEntryReady:true,__kunEntryUid:"qa",_currentUser:{uid:"qa"},userData:{chestCards:{},treasureVault:{day:date(today),stars:17,done:{},claimed:{},weeklyClaimed:false,weekDays:7,weekStart:date(monday),lastActiveDay:date(today),fragments:{}}},
    awardStars:(...a)=>awards.push(a),saveData:()=>save++,
    animateTreasureChestReveal(...a){animations.push(a);}
  });ctx.window=ctx;
  vm.runInContext(data,ctx);
  vm.runInContext(fs.readFileSync('js/modules/treasure-vault.js','utf8'),ctx);
  for(const id of ['gold','emerald','sapphire']){ctx.claimTreasureChest(id);ctx.claimTreasureChest(id);}
  assert.deepEqual(animations.map(a=>[a[0],a[1].length]),[['gold',0],['emerald',0],['sapphire',0]]);
  assert.ok(animations.every(a=>typeof a[2]==='function'));
  assert.equal(awards.length,3); assert.ok(save>=3); assert.equal(actors.length,0);
  for(const [, ,reveal] of animations)reveal();
  assert.equal(actors.length,3);assert.equal(awards.length,3);
  assert.match(actors[2].innerHTML,/Сапфировый сундук открыт/);
  assert.equal((actors[2].innerHTML.match(/class="tv-rc"/g)||[]).length,0);
  assert.deepEqual(Object.keys(ctx.userData.chestCards),[]);
});
