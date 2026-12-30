/* Wallet candidate sessions. Default create remains exact local fixture only. Production candidate must be explicitly selected by a separately reviewed build. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.KunWalletSession=api;})(typeof window!=='undefined'?window:globalThis,function(root){
'use strict';
const ORIGIN='http://127.0.0.1:8789',ENDPOINT=ORIGIN+'/__wallet/rehearsal',PROJECT='demo-kun-wallet-v3',PREFIX='kun-wallet-rehearsal-v1:';
const PROD_ORIGIN='https://mgmdov.github.io',PROD_ENDPOINT='https://kunmusliman-wallet.vercel.app/api/wallet',PROD_PROJECT='muslim-tracker-2d567',PROD_PREFIX='kun-wallet-production-v3:';
const productionLocation=(location,auth)=>location?.origin===PROD_ORIGIN&&/^\/Kunmusliman\/(?:index\.html)?$/.test(location.pathname||'')&&auth?.app?.options?.projectId===PROD_PROJECT&&auth.emulatorConfig==null;
const fixtureUid=uid=>typeof uid==='string'&&/^wallet-fixture-[a-z0-9-]{1,60}$/.test(uid);
const records=o=>o&&typeof o==='object'&&!Array.isArray(o);
const quizKinds=new Set(['startQuizRound','answerQuizRound','completeQuizRound','abandonQuizRound']);
const quranKinds=new Set(['attestQuranCoverage','khatmCommand']);
const dhikrKinds=new Set(['dhikrCommand','claimSecretRitual']);
const economyKinds=new Set(['openChest','sellDuplicate','buyAvatar','spin','syncGift']);
const groupKinds=new Set(['groupCommand','claimGroup']);
const bridgeClaim=a=>root.KunGroupBridgeRuntime?.sourceEnabled?.()===true&&records(a)&&Object.keys(a).sort().join(',')==='code,kind'&&a.kind==='claimBridgeGroup'&&typeof a.code==='string'&&/^\d{6}$/.test(a.code);
const practiceKinds=new Set(['attestAzkarItems','setName','fastingCommand','attestKhutba','claimJuma','attestStory','educationAchievement','claimTreasury','completeArmy','observeActivity','settleActivity','checkAchievements','checkHidden','collectionMilestone']);
const local=(location,auth)=>location?.origin===ORIGIN&&auth?.app?.options?.projectId===PROJECT&&auth.emulatorConfig?.host==='127.0.0.1'&&auth.emulatorConfig?.port===9199&&auth.emulatorConfig?.protocol==='http';
function createSession({auth,gate,gateToken,profile,location=root.location,storage=root.localStorage,browser=root.KunWalletBrowser,fetch=root.fetch?.bind(root),lock=browser?.webLock,newOperation=browser?.randomOperation,onChange=()=>{},isProfileCurrent=()=>true,isOnline=()=>root.navigator?.onLine!==false}={},production=false){
 const endpoint=production?PROD_ENDPOINT:ENDPOINT,prefix=production?PROD_PREFIX:PREFIX;
 const fastingAction=req=>{
  if(req?.kind!=='fastingCommand')return true;
  if(!production)return true;
  const c=req.command,serverDay=profile?.walletFastingState?.day??profile?.walletDhikrState?.day,hasCity=Object.hasOwn(req,'city');
  return records(c)&&Object.keys(req).sort().join(',')===(hasCity?'city,command,kind':'command,kind')&&typeof serverDay==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(serverDay)&&typeof c.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(c.day)&&c.day<=serverDay&&(!hasCity||['grozny','achkhoy','gudermes','shali','urus_martan','beno_yurt'].includes(req.city))&&(c.day<serverDay||hasCity);
 };
 const allowed=req=>records(req)&&(req.kind==='snapshot'||quizKinds.has(req.kind)||quranKinds.has(req.kind)||dhikrKinds.has(req.kind)||economyKinds.has(req.kind)||practiceKinds.has(req.kind)||groupKinds.has(req.kind)||production&&bridgeClaim(req)||req.kind==='listGroupRewards'||req.kind==='listWalletHistory'||req.kind==='publishRanking'||req.kind==='inspectAccountDeletion')&&(!production||req.kind!=='inspectAccountDeletion')&&fastingAction(req);
 const user=auth?.currentUser,uid=user?.uid;
 const valid=()=>isOnline()&&(production?productionLocation(location,auth)&&typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)&&!fixtureUid(uid):local(location,auth)&&fixtureUid(uid))&&auth.currentUser===user&&user.isAnonymous===false&&profile?.walletVersion===3&&Number.isSafeInteger(profile.walletRevision)&&profile.walletRevision>=0&&gateToken?.uid===uid&&gateToken.anonymous===false&&gate?.current(gateToken)&&gate.mode()==='managed'&&isProfileCurrent(profile);
 if(!user?.getIdToken||!storage?.getItem||!storage?.setItem||!storage?.removeItem||typeof fetch!=='function'||!browser?.create||typeof lock!=='function'||typeof newOperation!=='function'||!valid())throw Error('wallet-rehearsal-unavailable');
 let active=true,controller=null,unsubscribe=null;
 const current=()=>{if(!active||!valid())throw Error('account-changed');};
 const token=async(force=false)=>{current();const t=await user.getIdToken(force);current();if(typeof t!=='string'||!t||t.length>8192)throw Error('authentication-required');return t};
 const identity=async()=>({uid,anonymous:false,token:await token(false)});
 const asStorage={getItem:k=>storage.getItem(prefix+k),setItem:(k,v)=>storage.setItem(prefix+k,v),removeItem:k=>storage.removeItem(prefix+k)};
 const exclusive=(name,work)=>lock(prefix+name,work);
 function dispose(){active=false;controller?.abort();controller=null;if(unsubscribe){const off=unsubscribe;unsubscribe=null;off();}}
 async function transport(t,req){
  current();if(!allowed(req))throw Error('wallet-operation-unavailable');
  // Encode the request once; refresh/retry cannot mutate the nonce or body.
  const body=JSON.stringify(req),ac=new AbortController();controller=ac;
  async function send(bearer){
   current();const response=await fetch(endpoint,{method:'POST',headers:{authorization:'Bearer '+bearer,'content-type':'application/json'},body,cache:'no-store',credentials:'omit',mode:production?'cors':'same-origin',redirect:'error',referrerPolicy:'no-referrer',signal:ac.signal});
   current();if(!response||response.redirected||response.url!==endpoint||!Number.isInteger(response.status)||!/^application\/json(?:;|$)/i.test(response.headers?.get('content-type')||''))throw Error('invalid-wallet-response');
   const data=await response.json();current();if(!records(data))throw Error('invalid-wallet-response');return {status:response.status,body:data};
  }
  try{
   let result=await send(t);
   if(result.status===401&&result.body.error==='authentication-required'){const renewed=await token(true);result=await send(renewed);}
   current();return result;
  }catch(e){current();throw e;}finally{if(controller===ac)controller=null;}
 }
 const client=browser.create({uid,profile,storage:asStorage,identity,transport,lock:exclusive,newOperation,onChange:p=>{current();onChange(p);}});
 // Subscription is an extra early cancellation path; every await is guarded even
 // when the SDK callback is delayed, including account change/re-login to same UID.
 if(typeof auth.onAuthStateChanged==='function')unsubscribe=auth.onAuthStateChanged(u=>{if(u!==user)dispose();},()=>dispose());
 const guarded=async work=>{current();const result=await work();current();return result;};
 return Object.freeze({uid,dispose,pending:()=>{current();return client.pending()},isReady:()=>active&&valid()&&client.isReady(),refresh:()=>guarded(()=>client.refresh()),retry:()=>guarded(()=>client.retry()),submitQuiz:async action=>{current();if(!records(action)||!quizKinds.has(action.kind))throw Error('quiz-adapter-only');return guarded(()=>client.submit(action));},submitQuran:async action=>{current();if(!records(action)||!quranKinds.has(action.kind))throw Error('quran-adapter-only');return guarded(()=>client.submit(action));},submitPreparedDhikr:async(action,operation)=>{current();if(!records(action)||action.kind!=='dhikrCommand')throw Error('dhikr-adapter-only');return guarded(()=>client.submitPreparedDhikr(action,operation));},inspectAccountDeletion:async()=>{current();if(production)throw Error('wallet-operation-unavailable');return guarded(()=>client.inspectAccountDeletion());},publishRanking:async(hidden)=>{current();if(hidden!==undefined&&typeof hidden!=='boolean')throw Error('ranking-adapter-only');return guarded(()=>client.publishRanking(hidden));},listWalletHistory:async(cursor=null)=>{current();return guarded(()=>client.listWalletHistory(cursor));},listGroupRewards:async(cursor=null)=>{current();return guarded(()=>client.listGroupRewards(cursor));},submitGroup:async action=>{current();if(!records(action)||(!groupKinds.has(action.kind)&&!(production&&bridgeClaim(action))))throw Error('group-adapter-only');return guarded(()=>client.submit(action));},submitPractice:async action=>{current();if(!records(action)||!practiceKinds.has(action.kind)||!allowed(action))throw Error('practice-adapter-only');return guarded(()=>client.submit(action));},submitEconomy:async action=>{current();if(!records(action)||!economyKinds.has(action.kind))throw Error('economy-adapter-only');return guarded(()=>client.submit(action));},submitDhikr:async action=>{current();if(!records(action)||!dhikrKinds.has(action.kind))throw Error('dhikr-adapter-only');return guarded(()=>client.submit(action));}});
}
const create=options=>createSession(options,false);
 // Only a separate reviewed app build should invoke this. Real access still
 // requires both server runtime and exact UID approval; no client flag opens it.
 const createProductionCandidate=(options,approvedBuild=false)=>{if(approvedBuild!==true)throw Error('wallet-production-build-disabled');return createSession(options,true);};
 // The managed app uses this shared selection, not the standalone candidate
 // constructor. Hard-off is intentionally source-controlled, not a localStorage,
 // URL, or user-editable flag. Separate reviewed release is required.
 const MANAGED_PRODUCTION_RELEASE=true;
 const MANAGED_LIMITED_RELEASE=false;
 const NR_FIRST_RELEASE=true; // Gold remains closed; independent NR release
 const MANAGED_EXISTING_LOGIN_RELEASE=false;
 // Independent exact existing-owner pilot. No fresh provisioning or limited issue.
 const MANAGED_OWNER_RELEASE=true;
 const MANAGED_OWNER_HASH='f7289c61451b1524941e3d10345c376089684d177d9831cb86729c02aad91650';
 const identifiedOwners=new WeakMap();
 const pilotCandidate=(location,auth)=>MANAGED_OWNER_RELEASE&&productionLocation(location,auth)&&auth?.currentUser?.isAnonymous===false&&
  typeof auth.currentUser.uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(auth.currentUser.uid)&&!fixtureUid(auth.currentUser.uid);
 async function identifyOwner(location,auth){
  if(!pilotCandidate(location,auth))return false;
  const user=auth.currentUser,uid=user.uid;
  // Do not approve a stale digest after account changes; no localStorage flag.
  try{
   const bytes=new TextEncoder().encode(uid);
   const digest=Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(auth.currentUser!==user||user.uid!==uid||!pilotCandidate(location,auth))return false;
   if(digest!==MANAGED_OWNER_HASH){identifiedOwners.delete(auth);return false;}
   identifiedOwners.set(auth,{user,uid});return true;
  }catch{return false;}
 }
 const identifiedOwner=(location,auth)=>{
  if(!pilotCandidate(location,auth))return false;
  const value=identifiedOwners.get(auth);return value?.user===auth.currentUser&&value.uid===auth.currentUser.uid;
 };

 const managedLimitedEnabled=()=>MANAGED_PRODUCTION_RELEASE&&MANAGED_LIMITED_RELEASE;
 const nrReleaseEnabled=(location,auth)=>NR_FIRST_RELEASE&&productionLocation(location,auth)&&auth?.currentUser?.isAnonymous===false&&auth.currentUser.emailVerified===true&&typeof auth.currentUser.uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(auth.currentUser.uid)&&!fixtureUid(auth.currentUser.uid);
 const generalManagedRelease=(location,auth)=>MANAGED_PRODUCTION_RELEASE&&productionLocation(location,auth);
 const existingLoginRelease=(location,auth)=>MANAGED_EXISTING_LOGIN_RELEASE&&generalManagedRelease(location,auth);
 function createProductionGoldCandidate({auth,gate,gateToken,profile,location=root.location,fetch=root.fetch?.bind(root),isProfileCurrent=()=>true,isOnline=()=>root.navigator?.onLine!==false}={},approvedBuild=false){
  if(approvedBuild!==true)throw Error('limited-release-disabled');
  const user=auth?.currentUser,uid=user?.uid;let disposed=false;
  const valid=()=>!disposed&&productionLocation(location,auth)&&typeof uid==='string'&&!fixtureUid(uid)&&user?.isAnonymous===false&&user.emailVerified===true&&auth.currentUser===user&&gate?.current(gateToken)&&gateToken?.uid===uid&&gateToken.anonymous===false&&gate.mode()==='managed'&&profile?.walletVersion===3&&isProfileCurrent(profile)&&isOnline();
  if(!valid()||typeof user?.getIdToken!=='function'||typeof fetch!=='function')throw Error('limited-release-disabled');
  const current=()=>{if(!valid())throw Error('account-changed');};
  async function send(command){const body=JSON.stringify(command);async function attempt(force){current();const token=await user.getIdToken(force);current();if(typeof token!=='string'||!token||token.length>8192)throw Error('authentication-required');
   const res=await fetch(PROD_ENDPOINT,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body,cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer'});current();if(!res||res.redirected||res.url!==PROD_ENDPOINT||!Number.isInteger(res.status)||!/^application\/json(?:;|$)/i.test(res.headers?.get('content-type')||''))throw Error('invalid-wallet-response');const out=await res.json();current();return {status:res.status,out};}
   let r=await attempt(false);if(r.status===401&&r.out?.error==='authentication-required')r=await attempt(true);if(r.status!==200||!records(r.out))throw Error(r.out?.error||'claim-unavailable');return r.out;
  }
  const parseProgress=r=>{if(!Array.isArray(r.letters)||r.letters.some(x=>!['ا','ق','ر','أ'].includes(x))||new Set(r.letters).size!==r.letters.length||r.complete!==(r.letters.length===4)||!Number.isInteger(r.verifiedCount)||r.verifiedCount<0||r.verifiedCount>489||typeof r.eligible!=='boolean')throw Error('invalid-wallet-response');return r;};
  return Object.freeze({progress:async()=>parseProgress(await send({kind:'goldProgress'})),inspectCard:async(card,collect=false)=>{if(typeof card!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(card)||typeof collect!=='boolean')throw Error('invalid-operation');const r=parseProgress(await send({kind:collect?'goldCollect':'goldInspect',card}));if(r.letter!==null&&!['ا','ق','ر','أ'].includes(r.letter)||typeof r.found!=='boolean')throw Error('invalid-wallet-response');return r;},claim:async word=>{if(word!=='اقرأ')throw Error('invalid-operation');const r=await send({kind:'goldClaim',word});if(r.status==='sold-out')throw Error('sold-out');const c=r.claim;if(!['issued','already-issued'].includes(r.status)||!records(c)||!Number.isInteger(c.serial)||c.serial<1||c.serial>10||typeof c.unpacked!=='boolean'||typeof c.engraving!=='string')throw Error('invalid-wallet-response');return {serial:c.serial,unpacked:c.unpacked,engraving:c.engraving};},dispose:()=>{disposed=true;}});
 }
 const createManagedGold=options=>{if(!managedLimitedEnabled())throw Error('limited-release-disabled');return createProductionGoldCandidate(options,true);};

 // Bootstrap never adopts a response as a profile; the app must read the
 // created owner document again from Firestore's server source. No local
 // legacy fallback if the approved new-account path refuses.
 async function bootstrapProductionCandidate({auth,gate,gateToken,location=root.location,fetch=root.fetch?.bind(root),allowOrdinarySignup=false,isProfileCurrent=()=>true,isOnline=()=>root.navigator?.onLine!==false}={},approvedBuild=false){
  if(approvedBuild!==true)throw Error('wallet-production-build-disabled');
  const user=auth?.currentUser,uid=user?.uid,valid=()=>productionLocation(location,auth)&&typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)&&!fixtureUid(uid)&&user?.isAnonymous===false&&(user.emailVerified===true||allowOrdinarySignup===true)&&auth.currentUser===user&&gate?.current(gateToken)&&gateToken?.uid===uid&&gateToken.anonymous===false&&gate.mode()==='pending'&&isProfileCurrent()&&isOnline();
  if(!valid()||typeof user?.getIdToken!=='function'||typeof fetch!=='function')throw Error('wallet-fresh-unavailable');
  const current=()=>{if(!valid())throw Error('account-changed');};
  const body=JSON.stringify({kind:'initializeFresh'});
  const send=async force=>{current();const token=await user.getIdToken(force);current();if(typeof token!=='string'||!token||token.length>8192)throw Error('authentication-required');
   const res=await fetch(PROD_ENDPOINT,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body,cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer'});current();
   if(!res||res.redirected||res.url!==PROD_ENDPOINT||!Number.isInteger(res.status)||!/^application\/json(?:;|$)/i.test(res.headers?.get('content-type')||''))throw Error('invalid-wallet-response');
   const result=await res.json();current();if(!records(result))throw Error('invalid-wallet-response');return {status:res.status,result};
  };
  let reply=await send(false);if(reply.status===401&&reply.result.error==='authentication-required')reply=await send(true);
  if(reply.status!==200)throw Error(reply.result.error||'wallet-fresh-unavailable');
  const x=reply.result.initialization,s=reply.result.snapshot;
  if(!records(x)||!['initialized','already-initialized'].includes(x.status)||!Number.isSafeInteger(x.walletRevision)||x.walletRevision<0||!records(s)||s.uid!==uid||!Number.isSafeInteger(s.revision)||s.revision<x.walletRevision)throw Error('invalid-wallet-response');
  current();return {status:x.status,walletRevision:s.revision};
 }
 async function bootstrapDispositionCandidate({auth,gate,gateToken,location=root.location,fetch=root.fetch?.bind(root),isProfileCurrent=()=>true,isOnline=()=>root.navigator?.onLine!==false}={},approvedBuild=false){
  if(approvedBuild!==true)throw Error('wallet-production-build-disabled');const user=auth?.currentUser,uid=user?.uid,valid=()=>productionLocation(location,auth)&&typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)&&!fixtureUid(uid)&&user?.isAnonymous===false&&auth.currentUser===user&&gate?.current(gateToken)&&gateToken?.uid===uid&&gateToken.anonymous===false&&gate.mode()==='pending'&&isProfileCurrent()&&isOnline();
  if(!valid()||typeof user?.getIdToken!=='function'||typeof fetch!=='function')throw Error('wallet-fresh-unavailable');const current=()=>{if(!valid())throw Error('account-changed');};const body=JSON.stringify({kind:'bootstrapDisposition'});
  async function send(force){current();const token=await user.getIdToken(force);current();if(typeof token!=='string'||!token||token.length>8192)throw Error('authentication-required');const res=await fetch(PROD_ENDPOINT,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body,cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer'});current();if(!res||res.redirected||res.url!==PROD_ENDPOINT||!Number.isInteger(res.status)||!/^application\/json(?:;|$)/i.test(res.headers?.get('content-type')||''))throw Error('invalid-wallet-response');const out=await res.json();current();if(!records(out))throw Error('invalid-wallet-response');return {status:res.status,out};}
  let r=await send(false);if(r.status===401&&r.out.error==='authentication-required')r=await send(true);if(r.status!==200)throw Error(r.out.error||'wallet-fresh-unavailable');if(r.out.uid!==uid||!['legacy','managed','profile-exists'].includes(r.out.status)||Object.keys(r.out).sort().join(',')!=='status,uid')throw Error('invalid-wallet-response');return r.out.status;
 }
 async function migrateExistingCandidate({auth,gate,gateToken,location=root.location,fetch=root.fetch?.bind(root),isProfileCurrent=()=>true,isOnline=()=>root.navigator?.onLine!==false}={},approvedBuild=false){
  if(approvedBuild!==true)throw Error('wallet-production-build-disabled');const user=auth?.currentUser,uid=user?.uid,valid=()=>productionLocation(location,auth)&&typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)&&!fixtureUid(uid)&&user?.isAnonymous===false&&auth.currentUser===user&&gate?.current(gateToken)&&gateToken?.uid===uid&&gateToken.anonymous===false&&gate.mode()==='pending'&&isProfileCurrent()&&isOnline();
  if(!valid()||typeof user?.getIdToken!=='function'||typeof fetch!=='function')throw Error('wallet-migration-unavailable');const current=()=>{if(!valid())throw Error('account-changed');};const body=JSON.stringify({kind:'migrateOnLogin'});
  async function send(force){current();const token=await user.getIdToken(force);current();if(typeof token!=='string'||!token||token.length>8192)throw Error('authentication-required');const res=await fetch(PROD_ENDPOINT,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body,cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer'});current();if(!res||res.redirected||res.url!==PROD_ENDPOINT||!Number.isInteger(res.status)||!/^application\/json(?:;|$)/i.test(res.headers?.get('content-type')||''))throw Error('invalid-wallet-response');const out=await res.json();current();if(!records(out))throw Error('invalid-wallet-response');return {status:res.status,out};}
  let r=await send(false);if(r.status===401&&r.out.error==='authentication-required')r=await send(true);if(r.status!==200)throw Error(r.out.error||'wallet-migration-unavailable');const x=r.out;if(x.uid!==uid||!['legacy','legacy-review-required','managed'].includes(x.status)||Object.keys(x).sort().join(',')!==(x.status==='managed'?'status,uid,walletRevision':'status,uid')||x.status==='managed'&&(!Number.isSafeInteger(x.walletRevision)||x.walletRevision<0))throw Error('invalid-wallet-response');return x.status==='managed'?{status:x.status,walletRevision:x.walletRevision}:{status:x.status};
 }
 const migrateExistingManaged=options=>migrateExistingCandidate(options,MANAGED_PRODUCTION_RELEASE&&MANAGED_EXISTING_LOGIN_RELEASE);
 const bootstrapDispositionManaged=options=>bootstrapDispositionCandidate(options,MANAGED_PRODUCTION_RELEASE);
 const bootstrapManaged=async options=>{if(!MANAGED_PRODUCTION_RELEASE)throw Error('wallet-production-build-disabled');return bootstrapProductionCandidate({...options,allowOrdinarySignup:true},true);};

 const managedMode=(location,auth)=>{
  const u=auth?.currentUser;
  if(u?.isAnonymous!==false)return null;
  if(local(location,auth)&&fixtureUid(u.uid)&&location.pathname==='/wallet-app-rehearsal.html')return 'fixture';
  if(identifiedOwner(location,auth))return 'production';
  if(MANAGED_PRODUCTION_RELEASE&&productionLocation(location,auth)&&typeof u.uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(u.uid)&&!fixtureUid(u.uid))return 'production';
  return null;
 };
 const managedProject=mode=>mode==='fixture'?PROJECT:mode==='production'?PROD_PROJECT:null;
 const createManaged=(options={})=>{
  const mode=managedMode(options.location??root.location,options.auth);
  if(mode==='fixture')return create(options);
  if(mode==='production')return createProductionCandidate(options,true);
  throw Error('wallet-managed-unavailable');
 };
 async function checkManagedReady(options){let session;try{session=createManaged(options);await session.refresh();return session.isReady();}catch{return false;}finally{session?.dispose();}}
 return Object.freeze({identifyOwner,ownerPilotActive:identifiedOwner,create,createProductionCandidate,createProductionGoldCandidate,createManagedGold,managedLimitedEnabled,nrReleaseEnabled,generalManagedRelease,existingLoginRelease,migrateExistingCandidate,migrateExistingManaged,bootstrapProductionCandidate,bootstrapManaged,bootstrapDispositionCandidate,bootstrapDispositionManaged,productionLocation,managedMode,managedProject,createManaged,checkManagedReady,local,fixtureUid,ORIGIN,ENDPOINT,PROJECT,PROD_ENDPOINT,PROD_PROJECT});
});
