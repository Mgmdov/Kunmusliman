/* NR protected client. Serial allocation is exclusively server-side. */
(function(root,factory){const v=factory(typeof module==='object'&&module.exports?require('./nr-firestore-claim.js'):root.kunNrFirestoreClaim,root);if(typeof module==='object'&&module.exports)module.exports=v;else root.kunNrFirestoreRehearsal=v})(typeof window!=='undefined'?window:globalThis,function(claimApi,root){'use strict';
const PRODUCTION_CLAIM='https://kunmusliman-wallet.vercel.app/api/nr-claim';
const supported=(u,loc,project)=>!!u&&!u.isAnonymous&&typeof u.uid==='string'&&loc?.origin==='https://mgmdov.github.io'&&/^\/Kunmusliman\/(?:index\.html)?$/.test(loc.pathname)&&project==='muslim-tracker-2d567';
const challenge=()=>Array.from(root.crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
async function productionClaim({user,challenge,check}){
 check();if(typeof user?.getIdToken!=='function')throw Error('authentication-required');
 const token=await user.getIdToken();check();
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);
 try{
  const res=await root.fetch(PRODUCTION_CLAIM,{method:'POST',mode:'cors',credentials:'omit',redirect:'error',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({challenge}),signal:abort.signal});
  check();const data=await res.json();check();
  if(!res.ok)throw Error(['not-open','sold-out','not-complete','p24-not-verified','authentication-required','registered-account-required'].includes(data?.error)?data.error:'claim-unavailable');
  if(data?.series!=='second'||!Number.isInteger(data.serial)||data.serial<1||data.serial>10)throw Error('invalid-receipt');
  return data;
 }finally{clearTimeout(timer);}
}
function create({auth,location,adapter,alive=()=>true}){
 const user=auth?.currentUser;
 if(root.kunManagedPrivateReadMode?.()&&root.kunManagedLimitedClaimsEnabled?.()!==true)throw Error('not-open');
 if(!adapter||!claimApi||!supported(user,location,adapter.projectId))throw Error('unsupported-origin');
 const uid=user.uid,{ref,read,transaction,serverTimestamp}=adapter;
 const qref=ref('medallion',uid),cref=ref('claims',uid),config=ref('config','second');
 let state=null,disposed=false,busy=false;
 const check=()=>{if(disposed||!alive()||auth.currentUser!==user||!supported(user,location,adapter.projectId)||(root.kunManagedPrivateReadMode?.()&&root.kunManagedLimitedClaimsEnabled?.()!==true))throw Error('account-changed')};
 const setState=v=>{if(v?.uid!==uid||v.series!=='second'||!Number.isInteger(v.revision)||!/^[a-f0-9]{32}$/.test(v.challenge)||!Number.isInteger(v.stage)||v.stage<0||v.stage>3||state&&(state.challenge!==v.challenge||v.stage<state.stage))throw Error('invalid-challenge');state={challenge:v.challenge,stage:v.stage};return {...state}};
 const guard=async fn=>{check();if(busy)throw Error('pending');busy=true;try{return await fn()}finally{busy=false}};
 const readQuest=async()=>{const v=await read(qref);check();if(!v.exists())throw Error('p24-not-verified');return setState(v.data())};
 const available=()=>guard(async()=>{const c=(await read(config)).data();check();return c?.enabled===true&&c.artReady===true&&Number.isInteger(c.revision)&&c.revision>=1});
 const start=()=>guard(async()=>{try{await transaction(async tx=>{check();const c=(await tx.get(config)).data();check();if(c?.enabled!==true||c.artReady!==true||!Number.isInteger(c.revision))throw Error('not-open');const existing=await tx.get(qref);check();if(existing.exists())return;tx.set(qref,{uid,series:'second',revision:c.revision,challenge:challenge(),stage:0,word:'',createdAt:serverTimestamp()});});}catch(e){if(!String(e?.code||'').endsWith('permission-denied'))throw e;}return readQuest()});
 const advance=(action,word)=>guard(async()=>{const expected={medallion:0,seal:1,answer:2}[action];if(expected===undefined||state?.stage!==expected)throw Error('wrong-stage');if(action==='answer'&&word!=='НУР')throw Error('wrong-word');await transaction(async tx=>{check();const v=(await tx.get(qref)).data();check();if(v?.challenge!==state.challenge||v.stage!==expected)throw Error('wrong-stage');tx.update(qref,{stage:expected+1,...(action==='answer'?{word}: {})});});const next=await readQuest();if(next.stage!==expected+1)throw Error('invalid-stage');return next});
 const claim=()=>guard(async()=>{
  if(state?.stage!==3)throw Error('wrong-stage');
  // Never perform a direct client transaction to allocate a serial.
  const out=await productionClaim({user,challenge:state.challenge,check});check();
  const confirmed=await read(cref);check();
  if(!confirmed.exists()||!claimApi.validReceipt(confirmed.data())||confirmed.data().serial!==out?.serial)throw Error('invalid-receipt');
  return confirmed.data();
 });
 return Object.freeze({available,start,advance,claim,state:()=>state?{...state}:null,dispose:()=>{disposed=true}});
}
// Only the existing Kunmusliman Firebase project is supported.
function compat({db,fieldValue}){const projectId=db?.app?.options?.projectId;if(projectId!=='muslim-tracker-2d567')throw Error('unsupported-project');const snap=s=>({exists:()=>s.exists,data:()=>s.data()});return{projectId,ref:(kind,uid)=>db.collection('kun_limited_nr_'+kind+'_v1').doc(uid),read:async r=>snap(await r.get({source:'server'})),transaction:fn=>db.runTransaction(tx=>fn({get:async r=>snap(await tx.get(r)),set:(r,d)=>tx.set(r,d),update:(r,d)=>tx.update(r,d)})),serverTimestamp:()=>fieldValue.serverTimestamp()};}
return Object.freeze({create,compat,supported});
});
