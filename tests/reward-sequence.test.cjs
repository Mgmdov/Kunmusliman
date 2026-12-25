const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=path.join(__dirname,'../js/modules/reward-sequence.js');
function fixture(){
  let now=0,id=0,blocking=false;
  const tasks=new Map(),history=[];
  const set=(fn,ms)=>{tasks.set(++id,{fn,at:now+ms});return id;};
  const ctx=vm.createContext({window:{},setTimeout:set,clearTimeout:i=>tasks.delete(i)});
  vm.runInContext(fs.existsSync(source)?fs.readFileSync(source,'utf8'):'',ctx);
  assert.equal(typeof ctx.window.createKunRewardSequencer,'function','the sequencer must exist');
  const q=ctx.window.createKunRewardSequencer({
    present(stage){history.push([stage.kind,stage.kind==='stars'||stage.kind==='xp'?stage.amount:stage.kind==='level'?stage.level:stage.kind==='notice'?stage.text:stage.items.length]);},
    clear(){history.push(['clear',0]);},blocked:()=>blocking,schedule:set,cancel:i=>tasks.delete(i),
    settleMs:100,stageMs:200,retryMs:50,
  });
  const advance=ms=>{const end=now+ms;while(true){const next=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;tasks.delete(next[0]);now=next[1].at;next[1].fn();}now=end;};
  return {q,advance,block:v=>{blocking=v;},history,phases:()=>history.filter(([kind])=>kind!=='clear')};
}
test('simultaneous earnings display card, summed stars and achievements one stage at a time',()=>{
 const f=fixture();
 f.q.add({stars:45,achievements:[{id:'one',name:'Первая сура'}]});
 f.q.add({cards:[{id:'a',name:'Аль-Фатиха'}],stars:1});
 f.q.add({cards:[{id:'a',name:'Аль-Фатиха'}],achievements:[{id:'two',name:'Первая страница'}]});
 f.advance(100);assert.deepEqual(f.phases(),[['cards',1]]);
 f.advance(200);assert.deepEqual(f.phases(),[['cards',1],['stars',46]]);
 f.advance(200);assert.deepEqual(f.phases(),[['cards',1],['stars',46],['achievements',2]]);
 f.advance(200);assert.deepEqual(f.history.at(-1),['clear',0]);
});
test('chest blocks the queue and another reward waits its turn',()=>{
 const f=fixture();
 f.block(true);f.q.add({cards:[{id:'x',name:'Карточка'}],stars:45});f.advance(900);
 assert.deepEqual(f.phases(),[]);
 f.block(false);f.advance(100);assert.deepEqual(f.phases(),[['cards',1]]);
 f.q.add({achievements:[{id:'later',name:'Первый хатм'}]});
 f.advance(200);assert.deepEqual(f.phases(),[['cards',1],['stars',45]]);
 f.advance(300);assert.deepEqual(f.phases(),[['cards',1],['stars',45],['achievements',1]]);
});
test('an account change clears any pending and visible reward',()=>{
 const f=fixture();
 f.q.add({stars:700,achievements:[{id:'first',name:'Первый хатм'}]});
 f.advance(100);f.q.reset();f.advance(1000);
 assert.deepEqual(f.phases(),[['stars',700]]);
 assert.deepEqual(f.history.at(-1),['clear',0]);
});

test('experience and numeric level stages coalesce without obscuring card or star stages',()=>{
 const f=fixture();
 f.q.add({cards:[{id:'a',name:'Аль-Фатиха'}],stars:1,xp:20,level:3});
 f.q.add({xp:30,level:4,achievements:[{id:'b',name:'Цель'}]});
 f.advance(1300);
 assert.deepEqual(f.phases(),[['cards',1],['stars',1],['achievements',1],['xp',50],['level',4]]);
});
test('latest information message does not leave a long backlog after rapid inputs',()=>{
 const f=fixture();
 f.q.add({notice:'Старое'});f.q.add({notice:'Новое'});f.advance(1000);
 assert.deepEqual(f.phases(),[['notice','Новое']]);
});
test('progress snapshot calculates interval progress and the final-level cap',()=>{
 const ctx=vm.createContext({window:{},setTimeout,clearTimeout});vm.runInContext(fs.readFileSync(source,'utf8'),ctx);
 const p=ctx.window.kunProgressSnapshot;
 assert.equal(typeof p,'function');
 const a=p(350,2,[0,200,500]);
 assert.deepEqual([a.level,a.xp,a.percent,a.remaining,a.next],[2,350,50,150,500]);
 const b=p(500,3,[0,200,500]);
 assert.deepEqual([b.level,b.percent,b.remaining,b.next],[3,100,0,null]);
});
