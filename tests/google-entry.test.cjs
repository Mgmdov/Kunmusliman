const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const user={uid:'google-123',isAnonymous:false};
function fixture(popup, load=async()=>{}) {
 const events=[], nodes=new Map();
 const ctx=vm.createContext({
   document:{getElementById(id){if(!nodes.has(id))nodes.set(id,{textContent:'',disabled:false,addEventListener(){}});return nodes.get(id);}},
   firebase:{auth:{GoogleAuthProvider:class {setCustomParameters(value){events.push(['provider',value.prompt]);}}}},
   auth:{currentUser:user,signInWithPopup(){events.push('popup');return popup();}},
   localStorage:{setItem:(k,v)=>events.push(['choice',v])}, ENTRY_CHOICE_KEY:'entry',
   window:{}, currentUser:null, selectProfile:u=>events.push(['uid',u.uid]), loadUserData:async opts=>{events.push(['load',opts.requireServer]);return load();},
   closeAuthModal:()=>events.push('close'),signalEntryReady:()=>events.push('ready')
 });
 const block=source.match(/\/\/ GOOGLE_ENTRY_START([\s\S]*?)\/\/ GOOGLE_ENTRY_END/);
 assert.ok(block,'Google entry uses a testable handler');
 vm.runInContext(block[1]+';this.start=startGoogleEntry;',ctx);
 return {start:ctx.start, nodes,events};
}
test('first screen offers Google, mail, guest, and legal links without a password input',()=>{
 const gate=html.slice(html.indexOf('id="kunEntryGate"'),html.indexOf('id="kunOnboarding"'));
 for(const x of ['kunEntryGoogle','kunEntryEmail','kunEntryGuest','privacy.html','terms.html'])assert.ok(gate.includes(x),x);
 assert.doesNotMatch(gate,/<input|Войти с Apple/);
});
test('popup starts synchronously, then the signed-in UID is loaded before entry is saved',async()=>{
 const f=fixture(()=>Promise.resolve({user})); const done=f.start('kunEntryGoogle','kunEntryStatus');
 assert.deepEqual(f.events,[['provider','select_account'],'popup']);
 await done;
 assert.deepEqual(f.events,[['provider','select_account'],'popup',['uid','google-123'],['load',true],['choice','google'],'close','ready']);
});
test('cancellation or account conflict keeps the other login options; no progress is loaded',async()=>{
 for(const code of ['auth/popup-closed-by-user','auth/account-exists-with-different-credential','auth/popup-blocked']){
  const f=fixture(()=>Promise.reject({code,message:'private@example.com'}));
  await f.start('kunEntryGoogle','kunEntryStatus');
  assert.equal(f.nodes.get('kunEntryGoogle').disabled,false);
  assert.doesNotMatch(f.nodes.get('kunEntryStatus').textContent,/private@/);
  assert.match(f.nodes.get('kunEntryStatus').textContent,/почт|закры|окно|прежним/i);
  assert.deepEqual(f.events,[['provider','select_account'],'popup']);
 }
});
test('double tap opens just one popup, failed cloud load does not enter the app',async()=>{
 let resolve; const f=fixture(()=>new Promise(r=>resolve=r),async()=>{throw Error('offline')});
 const first=f.start('kunEntryGoogle','kunEntryStatus'); await f.start('kunEntryGoogle','kunEntryStatus');
 resolve({user});await first;
 assert.equal(f.events.filter(x=>x==='popup').length,1);assert.ok(!f.events.includes('ready'));
 assert.match(f.nodes.get('kunEntryStatus').textContent,/профиль/i);
});
