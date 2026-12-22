const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const worker=fs.readFileSync(require.resolve('../sw.js'),'utf8');
test('the common theme and motion assets are loaded and cached under the same URLs',()=>{
 for (const [asset,version] of [['css/fluid-interface.css','fluid2'],['css/animations.css','nav2'],['js/modules/fluid-interface.js','fluid1'],['js/modules/i18n.js','fluid1']]){
  const ref=html.split('"').find(s=>s.startsWith(asset+'?v='+version));
  assert.ok(ref,'expected versioned '+asset);
  assert.ok(worker.includes("'./"+ref+"'"),'expected cached '+ref);
 }
});
function fixture(){
 const raf=new Map();let id=0,now=0;
 const host={matchMedia:()=>({matches:false}),performance:{now:()=>now},requestAnimationFrame:f=>{raf.set(++id,f);return id},cancelAnimationFrame:i=>raf.delete(i)};
 let h={},y=0,closure=0;
 const ctx=vm.createContext({window:host});
 vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../js/modules/fluid-interface.js'),'utf8'),ctx);
 const panel={style:{setProperty:(name,val)=>{y=Number.parseFloat(val)}},getBoundingClientRect:()=>({height:480})};
 const grip={addEventListener:(n,f)=>h[n]=f,setPointerCapture(){}};
 const sheet=host.kunFluid.bindSheet(panel,grip,()=>closure++);
 const evt=(y,extra={})=>({isPrimary:true,pointerType:'touch',pointerId:1,clientY:y,target:{closest:()=>false},...extra});
 function step(t=16){now+=t;const q=[...raf.values()];raf.clear();q.forEach(f=>f(now))}
 return {down:y=>h.pointerdown(evt(y)), move:(y,dt)=>{step(dt||16);h.pointermove(evt(y))},up:(y,dt)=>{step(dt||16);h.pointerup(evt(y,{type:'pointerup'}))},cancel:y=>h.pointercancel(evt(y,{type:'pointercancel'})),settle:()=>{for(let i=0;i<120&&raf.size;i++)step()},value:()=>y,closed:()=>closure, sheet};
}
test('short drag tracks the finger and springs back without dismissing',()=>{
 const f=fixture();f.down(100);f.move(140,90);assert.equal(f.value(),40);
 f.up(140,160);f.settle();assert.equal(f.value(),0);assert.equal(f.closed(),0);
});
test('a substantial downward drag dismisses once and a canceled gesture never dismisses',()=>{
 const f=fixture();f.down(100);f.move(255);f.cancel(255);f.settle();assert.equal(f.closed(),0);assert.equal(f.value(),0);
 f.down(100);f.move(255);f.up(255);f.settle();assert.equal(f.closed(),1);
});
test('a new grab interrupts a closing spring without jumping or closing later',()=>{
 const f=fixture();f.sheet.dismiss();f.move(0,40);const moving=f.value();assert.ok(moving>0);
 f.down(230);assert.equal(f.value(),moving);
 f.move(20,100);f.up(20,160);f.settle();assert.equal(f.closed(),0);assert.equal(f.value(),0);
});
