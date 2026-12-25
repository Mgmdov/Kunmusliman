const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../js/modules/rive-reward-v98.js'),'utf8');
function fixture(){
 const observers=[],events={},mediaEvents={},timers=new Map(),plays=[],cleanups=[],nodes=[];
 let counter=0;
 function node(){const classes=new Set();const n={isConnected:true,children:[],dataset:{},classList:{add(x){classes.add(x)},remove(x){classes.delete(x)},contains(x){return classes.has(x)}},setAttribute(){},append(x){this.children.push(x);x.parent=this},remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)},querySelector(){return null}};nodes.push(n);return n;}
 const d={currentScript:{src:'https://demo.invalid/app/js/modules/rive-reward-v98.js?rev=98'},hidden:false,body:node(),head:node(),createElement:()=>node(),addEventListener:(event,fn)=>events['d:'+event]=fn};
 const media={matches:false,addEventListener:(event,fn)=>mediaEvents[event]=fn};
 const urls=[];
 const root={document:d,_currentUser:{uid:'one'},matchMedia:()=>media,addEventListener:(event,fn)=>events[event]=fn,rive:{
 RuntimeLoader:{setWasmUrl:u=>urls.push(u),setWasmFallbackUrl:u=>urls.push(u)},Rive:class{constructor(options){this.options=options;queueMicrotask(options.onLoad)}resizeDrawingSurfaceToCanvas(){}play(name){plays.push({name,src:this.options.src})}cleanup(){cleanups.push(true)}},Layout:class{},Fit:{Contain:1},Alignment:{Center:1}}};
 const owned=new Set(['owned','ee_hidden','normal']);
 vm.runInNewContext(source,{window:root, URL, collectionOwnedCardIds:()=>owned,MutationObserver:class{constructor(fn){observers.push(fn)}observe(){}disconnect(){}},setTimeout(fn){const id=++counter;timers.set(id,fn);return id},clearTimeout:id=>timers.delete(id)});
 function overlay(){const target=node(),holder=node(),card=node();target.querySelector=sel=>sel==='.chest-card-wrapper'?holder:null;holder.querySelector=sel=>sel==='.chest-card'?card:null;target.append(holder);holder.append(card);return {target,holder,card};}
 const flush=()=>new Promise(r=>setImmediate(r));
 return {root,d,media,mediaEvents,events,observers,timers,plays,cleanups,urls,owned,overlay,flush};
}
test('only an owned receipt of mythic/secret qualifies; owned detail never triggers animation',async()=>{
 const x=fixture(),{root}=x,{target,holder,card}=x.overlay();
 assert.equal(root.kunRiveRewardMount(target,{id:'owned',rarity:'mythic'},{receipt:false}),false);
 assert.equal(root.kunRiveRewardMount(target,{id:'unowned',rarity:'mythic'},{receipt:true}),false);
 assert.equal(root.kunRiveRewardMount(target,{id:'normal',rarity:'common'},{receipt:true}),false);
 assert.equal(root.kunRiveRewardMount(target,{id:'owned',rarity:'mythic'},{receipt:true}),true);
 assert.equal(root.kunRiveRewardMount(target,{id:'owned',rarity:'mythic'},{receipt:true}),false);
 await x.flush();assert.equal(x.plays.length,1);assert.equal(x.plays[0].name,'Reveal');assert.match(x.plays[0].src,/\/js\/vendor\/rive-v98\/emerald-halo\.riv$/);
 assert.equal(holder.children[0],card);
 for(const fn of x.timers.values())fn();
 assert.equal(holder.children.length,1);assert.equal(root.kunRiveRewardMount(target,{id:'owned',rarity:'mythic'},{receipt:true}),false);
 const second=x.overlay();assert.equal(root.kunRiveRewardMount(second.target,{id:'ee_hidden',rarity:'common'},{receipt:true}),true);
 assert.equal(root.kunRiveRewardEligible({id:'secret-x',secret:true}),true);
 await x.flush();assert.equal(x.plays.length,2);
 root.kunRiveRewardStop(second.target);
});
test('reduced motion, account change and closed overlays cancel visuals and never replay',async()=>{
 const x=fixture(),{root}=x;const card={id:'owned',rarity:'mythic'},opts={receipt:true},a=x.overlay();
 x.media.matches=true;assert.equal(root.kunRiveRewardMount(a.target,card,opts),false);x.media.matches=false;
 assert.equal(root.kunRiveRewardMount(a.target,card,opts),true);
 await x.flush();root._currentUser.uid='two';x.events['kun:entry-ready']();assert.equal(x.cleanups.length,1);assert.equal(a.holder.children.length,1);
 const b=x.overlay();assert.equal(root.kunRiveRewardMount(b.target,card,opts),true);await x.flush();b.target.classList.add('closing');x.observers.forEach(fn=>fn());assert.equal(b.holder.children.length,1);
 const c=x.overlay();assert.equal(root.kunRiveRewardMount(c.target,card,opts),true);await x.flush();x.media.matches=true;x.mediaEvents.change();assert.equal(c.holder.children.length,1);
 assert.ok(x.urls.every(url=>url.includes('/js/vendor/rive-v98/')&&!url.includes('?')));
});
