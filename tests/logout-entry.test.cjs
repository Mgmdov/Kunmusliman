const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const settings=fs.readFileSync(require.resolve('../js/modules/settings.js'),'utf8');
const app=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
const handler=settings.slice(settings.indexOf("document.getElementById('signOutBtnSettings')?.addEventListener"),settings.indexOf('// Резервная копия'));
const entry=app.slice(app.indexOf("    const ENTRY_CHOICE_KEY"),app.indexOf('    window.startKunGuestEntry'));
const observer=app.slice(app.indexOf('    auth.onAuthStateChanged(async (u)'),app.indexOf('    setInterval(() => saveLocalBackup()'));
const key='kunmusliman_entry_choice_v1';
function fixture({choice='google',fails=false,confirm=true,deferObserver=false}={}) {
 const values=new Map([[key,choice],['kun_lang_v1','en'],['muslim_tracker_backup_uid:member','private-progress'],['muslim_tracker_backup_guest','guest-progress']]);
 const events=[],nodes=new Map();
 let click, authChanged;
 const node=id=>{
   if (!nodes.has(id)) {
      const classes=new Set(id==='registerTabBtn'?['secondary']:[]),attributes=new Map();
      nodes.set(id,{style:{display:'none',removeProperty(k){delete this[k];}},disabled:false,textContent:'',
       classList:{toggle(name,force){if(force)classes.add(name);else classes.delete(name);return force;},contains(name){return classes.has(name);}},
       setAttribute(k,v){attributes.set(k,String(v));},getAttribute(k){return attributes.get(k)??null;},
       addEventListener(type,fn){assert.equal(type,'click');click=fn;}});
   }
   return nodes.get(id);
 };
 Object.assign(node('kunEntryGuest'),{disabled:true,textContent:'Подключаем гостевой режим…'});
 node('loginEmail').value='qa@example.invalid';
 node('loginPassword').value='fixture-only';
 const ctx=vm.createContext({
   document:{getElementById:node,body:{style:{}}},
   window:{kunPrayerPush:{beforeSignOut:async()=>events.push('push-cleanup')}},
   localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
   currentUser:{uid:'member',isAnonymous:false},googleEntryPending:false,emailEntryPending:false,
   auth:null,
   selectProfile:u=>events.push(u?'profile':'clear-profile'),signInAnonymously:async()=>events.push('guest-login'),
   saveUserData:async()=>events.push('save'),confirm:()=>confirm,updateAccountInfo(){},updateAllUI(){},goHome(){},
   showNotification:message=>events.push(message),console:{warn(){}}
 });
 // Firebase updates currentUser before the observer receives the new session.
 ctx.auth={currentUser:{...ctx.currentUser},onAuthStateChanged:fn=>authChanged=fn,signOut:async()=>{events.push('signOut');if(fails)throw Error('offline');ctx.auth.currentUser=null;if(!deferObserver)await authChanged(null);}};
 vm.runInContext(entry+observer+handler,ctx);
 return {click:()=>click({currentTarget:node('signOutBtnSettings')}),node,values,events,ctx,authChanged};
}
test('successful logout saves progress, then opens the first screen without automatic guest login',async()=>{
 for(const choice of ['google','email','guest']){
  const f=fixture({choice});
  await f.click();
  assert.equal(f.node('kunEntryGate').style.display,'flex');
  assert.equal(f.values.has(key),false);
  assert.equal(f.node('kunEntryGuest').disabled,false);
  assert.equal(f.node('kunEntryGuest').textContent,'Продолжить как гость');
  assert.equal(f.node('loginEmail').value,'');
  assert.equal(f.node('loginPassword').value,'');
  assert.deepEqual(f.events.slice(0,3),['push-cleanup','save','signOut']);
  assert.ok(!f.events.includes('guest-login'));
  assert.equal(f.ctx.currentUser,null);
  assert.equal(f.ctx.auth.currentUser,null);
  assert.equal(f.node('loginTabBtn').getAttribute('aria-pressed'),'true');
  assert.equal(f.node('registerTabBtn').getAttribute('aria-pressed'),'false');
  assert.equal(f.values.get('kun_lang_v1'),'en');
  assert.equal(f.values.get('muslim_tracker_backup_uid:member'),'private-progress');
  assert.equal(f.values.get('muslim_tracker_backup_guest'),'guest-progress');
 }
});
test('failed or cancelled logout does not replace the entry screen or session',async()=>{
 for(const args of [{fails:true},{confirm:false}]){
  const f=fixture(args);
  await f.click();
  assert.equal(f.node('kunEntryGate').style.display,'none');
  assert.equal(f.node('signOutBtnSettings').disabled,false);
  assert.equal(f.values.get(key),'google');
  assert.equal(f.ctx.currentUser.uid,'member');
  assert.equal(f.ctx.auth.currentUser.uid,'member');
  if(args.fails) assert.match(f.events.at(-1),/не удалось выйти/i);
  else assert.deepEqual(f.events,[]);
 }
});
test('return screen does not wait for Firebase to dispatch its observer',async()=>{
 const f=fixture({deferObserver:true});
 await f.click();
 assert.equal(f.node('kunEntryGate').style.display,'flex');
 await f.authChanged(null);
 assert.ok(!f.events.includes('guest-login'));
 assert.equal(f.ctx.currentUser,null);
 const before=f.events.slice();
 await f.authChanged({uid:'member',isAnonymous:false}); // stale observer delivered out of order
 assert.deepEqual(f.events,before);
 assert.equal(f.ctx.currentUser,null);
 assert.equal(f.node('kunEntryGate').style.display,'flex');
});
