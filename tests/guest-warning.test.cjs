const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync(require.resolve('../js/app.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
function fixture(){
 const nodes=new Map(),events=[];
 function node(id){
   if(!nodes.has(id))nodes.set(id,{id,open:false,style:{display:'none'},listeners:{},showModal(){this.open=true;events.push('warning');},close(){this.open=false;events.push('close');this.listeners.close?.();},focus(){events.push(['focus',id]);},addEventListener(k,v){this.listeners[k]=v;}});
   return nodes.get(id);
 }
 const ctx=vm.createContext({document:{getElementById:node,activeElement:node('kunEntryGuest')},window:{startKunGuestEntry:()=>events.push('guest-start')},showEntryGate:()=>events.push('entry-gate')});
 const block=app.match(/\/\/ GUEST_WARNING_START([\s\S]*?)\/\/ GUEST_WARNING_END/);
 assert.ok(block,'Guest warning is bound independently of automatic restoration');
 vm.runInContext(block[1],ctx);
 return {node,events,ctx};
}
test('both explicit guest actions open warning before starting guest entry',()=>{
 const f=fixture();
 f.node('kunEntryGuest').listeners.click();
 assert.equal(f.node('kunGuestWarning').open,true);assert.ok(!f.events.includes('guest-start'));
 f.node('kunGuestContinue').listeners.click();
 assert.equal(f.node('kunGuestWarning').open,false);assert.equal(f.events.filter(x=>x==='guest-start').length,1);
 f.node('continueAsGuest').listeners.click({preventDefault(){}});
 assert.equal(f.node('kunGuestWarning').open,true);assert.equal(f.events.filter(x=>x==='guest-start').length,1);
});
test('account choice returns to entry options without authenticating or starting guest',()=>{
 const f=fixture();f.node('authModal').style.display='flex';
 f.node('continueAsGuest').listeners.click({preventDefault(){}});
 f.node('kunGuestAccount').listeners.click();
 assert.equal(f.node('authModal').style.display,'none');assert.ok(f.events.includes('entry-gate'));assert.ok(!f.events.includes('guest-start'));
 assert.equal(f.node('kunGuestWarning').open,false);
});
test('copy explains data loss and separate account functions; automatic guest restore remains independent',()=>{
 const modal=html.match(/<dialog id="kunGuestWarning"[\s\S]*?<\/dialog>/)?.[0];
 assert.ok(modal);assert.match(modal,/браузер/i);assert.match(modal,/данн.*сайта/i);assert.match(modal,/устройств|телефон/i);assert.match(modal,/группов.*хатм/i);assert.match(modal,/рейтинг/i);assert.match(modal,/аватар/i);
 const observer=app.slice(app.indexOf('auth.onAuthStateChanged(async (u)'));
 assert.match(observer,/if \(choice === 'guest'\) \{ await signInAnonymously\(\); return; \}/);
 assert.doesNotMatch(observer,/requestKunGuestEntry\(/);
});
