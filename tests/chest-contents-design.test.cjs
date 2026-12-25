const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('js/modules/chest.js','utf8'),css=fs.readFileSync('css/chest-wheel.css','utf8');
test('contents disclosure is a separate accessible control with a framed rarity panel',()=>{
 assert.match(src,/class="chest-odds-trigger"/);
 assert.match(src,/class="chest-odds-panel"/);
 assert.match(src,/class="chest-odds-row"/);
 assert.match(src,/chest-odds-dot/);
 assert.match(src,/chest-odds-percent/);
 assert.doesNotMatch(src,/<summary[^>]*onclick/);
 assert.match(css,/\.chest-odds-trigger[\s\S]*?text-decoration:\s*none/);
});
test('contents rows come directly from the actual chest rarity weights; 1/5/15 mythic are unchanged',()=>{
 const window={};
 const c=vm.createContext({window,console:{log(){}},document:{},setTimeout(){},setInterval(){}});
 vm.runInContext(fs.readFileSync('js/modules/chest-cards-data.js','utf8'),c);
 vm.runInContext(src,c);
 for(const k of ['wooden','silver','gold','emerald']){
  const t=window.CHEST_TYPES[k];const markup=vm.runInContext('renderChestOddsDetails(window.CHEST_TYPES.'+k+')',c);
  assert.doesNotMatch(markup,/<details[^>]+\bopen\b/);
  for(const [r,w] of Object.entries(t.chances)){
   if(w)assert.match(markup,new RegExp('data-rarity="'+r+'"[\\s\\S]*?class="chest-odds-percent">'+w+'%'));
  }
  assert.equal((markup.match(/class="chest-odds-row"/g)||[]).length,Object.values(t.chances).filter(Boolean).length);
 }
 assert.deepEqual([window.CHEST_TYPES.silver.chances.mythic,window.CHEST_TYPES.gold.chances.mythic,window.CHEST_TYPES.emerald.chances.mythic],[1,5,15]);
});
test('purchase button always invokes guard; list and history have separate tabs and model slots',()=>{
 const selector=src.slice(src.indexOf('function showChestSelector'),src.indexOf('// ========== РЕНДЕР SVG'));
 assert.match(selector,/data-chest-model="\$\{t.id\}"/);
 assert.match(selector,/renderChestSelectorPreview/);
 const button=selector.match(/<button type="button" class="chest-cost-line"[^\n]+/)[0];
 assert.match(button,/window.openChestOfType/);
 assert.doesNotMatch(button,/🔒|disabled|canAfford/);
 assert.match(selector,/role="tablist"/);assert.match(selector,/id="chestHistoryPanel"[^>]*hidden/);
 assert.match(selector,/switchChestSelectorTab/);
});
test('insufficient stars invokes polite guard without debit, reward, or history',()=>{
 let message=null,rolls=0,history=0;
 const window={userData:{stars:{totalStars:30},chestCards:{}},rollChestCard(){rolls++;},addRewardToHistory(){history++;}};
 const c=vm.createContext({window,document:{getElementById(){return null}},setInterval(){},setTimeout(){},console:{log(){}}});
 vm.runInContext(fs.readFileSync('js/modules/chest-cards-data.js','utf8'),c);window.rollChestCard=()=>{rolls++;};
 vm.runInContext(src,c);vm.runInContext('showSimpleMessage=(body,title)=>globalThis.message=[body,title]',c);
 window.openChestOfType('emerald');
 assert.match(c.message.join(' '),/Недостаточно звёзд/);
 assert.equal(window.userData.stars.totalStars,30);assert.equal(rolls,0);assert.equal(history,0);
});
