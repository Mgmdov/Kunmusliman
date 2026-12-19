const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../js/modules/qa.js'),'utf8');
function fixture(){
 const classes=new Set(), nodes=new Map();
 let focuses=0;
 const button={focus(){focuses++;}};
 const document={
   activeElement:button,
   getElementById:id=>nodes.get(id),
   documentElement:{style:{setProperty(){},removeProperty(){}},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}},
   body:{appendChild:el=>nodes.set(el.id,el)},
   createElement(tag){
    const events={};
    const back={addEventListener:(type,fn)=>back[type]=fn};
    return {tag,events,back,setAttribute(){},addEventListener:(type,fn)=>events[type]=fn,
      querySelector:()=>back,showModal(){this.open=true;},close(){this.open=false;events.close?.();},remove(){nodes.delete(this.id);}};
   }
 };
 const ctx=vm.createContext({window:{scrollTo(){}},document,console:{log(){}}});
 vm.runInContext(source,ctx);
 return {open:ctx.window.openQA,classes,nodes,focuses:()=>focuses};
}
test('FAQ opens one modal, locks the background, and Back restores focus',()=>{
 const f=fixture();f.open();
 const node=f.nodes.get('qaOverlay');
 assert.equal(node.tag,'dialog');assert.equal(node.open,true);assert.ok(f.classes.has('kun-qa-open'));
 f.open();assert.equal(f.nodes.get('qaOverlay'),node);
 node.back.click();
 assert.equal(f.nodes.has('qaOverlay'),false);assert.equal(f.classes.has('kun-qa-open'),false);
 assert.equal(f.focuses(),1);
});
test('a vertical swipe scrolls FAQ; a right swipe only closes FAQ',()=>{
 const f=fixture();f.open();const n=f.nodes.get('qaOverlay');
 n.events.touchstart({touches:[{clientX:24,clientY:120}],target:{}});
 n.events.touchend({changedTouches:[{clientX:29,clientY:360}],stopPropagation(){}});
 assert.ok(n.open);
 n.events.touchstart({touches:[{clientX:24,clientY:120}],target:{}});
 let stopped=false;
 n.events.touchend({changedTouches:[{clientX:155,clientY:125}],stopPropagation(){stopped=true;}});
 assert.ok(stopped);assert.equal(n.open,false);
});
