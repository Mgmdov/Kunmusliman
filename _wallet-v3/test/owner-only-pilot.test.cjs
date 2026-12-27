'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{createHash,webcrypto}=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const sha=x=>createHash('sha256').update(x).digest('hex');
const owner='synthetic-existing-owner', other='synthetic-other-owner';
const {makeOwnerPilotRoute}=require('../production-candidate/route.cjs');
const req=(kind,body={})=>new Request('https://example.invalid/api/wallet',{method:'POST',headers:{origin:'https://mgmdov.github.io',authorization:'Bearer '+'a'.repeat(60),'content-type':'application/json'},body:JSON.stringify({kind,...body})});
test('owner pilot route gates by signed exact UID before any DB access and never wires other services',async()=>{
 let uid=other,provider='password',opened=0,reads=0,closed=0,executed=0;
 const deps={enabled:true,pilotUidHash:sha(owner),openSession:async()=>{opened++;return{auth:{verifyIdToken:async(_t,check)=>{a.equal(check,true);return{uid,email_verified:false,firebase:{sign_in_provider:provider}}}},db:{collection:n=>({doc:id=>({get:async()=>{reads++;return{exists:true,data:()=>n==='reward_runtime_v3'?{enabled:true,revision:1}:{uid:id,approved:true,revision:1}};}})})},close:async()=>{closed++;}}},makeEngine:()=>({execute:async(id,c)=>{a.equal(id.uid,owner);executed++;return{kind:c.kind}}}),makeFreshProvisioner:()=>{throw Error('fresh reachable')},makeGoldService:()=>{throw Error('gold reachable')},makeDeletionService:()=>{throw Error('deletion reachable')}};
 const route=makeOwnerPilotRoute(deps);
 a.equal((await route(req('snapshot'))).status,403);a.equal(reads,0);a.equal(executed,0);
 uid=owner;provider='anonymous';a.equal((await route(req('snapshot'))).status,403);a.equal(reads,0);
 provider='google.com';a.equal((await route(req('snapshot'))).status,403);a.equal(reads,0);
 provider='password';
 for(const kind of ['groupCommand','claimGroup'])a.equal((await route(req(kind))).status,403,kind);
 a.equal(reads,0);
 for(const kind of ['initializeFresh','bootstrapDisposition','goldProgress','goldClaim','claimNR','deletionStatus','deletionAuthorize','migrate'])a.equal((await route(req(kind))).status,400,kind);
 a.equal(reads,0);
 a.equal((await route(req('snapshot'))).status,200);a.equal(reads,2);a.equal(executed,1);
 a.equal(opened,closed);
 a.throws(()=>makeOwnerPilotRoute({...deps,pilotUidHash:''}),/invalid-owner-pilot/);
});
function candidate({crypto=webcrypto}={}){
 const src=fs.readFileSync('js/wallet-session.js','utf8').replace('f7289c61451b1524941e3d10345c376089684d177d9831cb86729c02aad91650',sha(owner)).replace('const MANAGED_PRODUCTION_RELEASE=true','const MANAGED_PRODUCTION_RELEASE=false'); // exercise the historic owner-only build, not the approved 3-account general transport
 const ctx={crypto,TextEncoder};vm.runInNewContext(src,ctx);return ctx.KunWalletSession;
}
const location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
const authOf=uid=>({currentUser:{uid,isAnonymous:false,emailVerified:false},app:{options:{projectId:'muslim-tracker-2d567'}},emulatorConfig:null});
test('historic owner-only build recognizes only the exact existing owner, without requiring verified email; identity changes invalidate cache',async()=>{
 const api=candidate(),auth=authOf(owner),b=authOf(other);
 a.equal(api.managedMode(location,auth),null);
 a.equal(await api.identifyOwner(location,auth),true);a.equal(api.managedMode(location,auth),'production');
 a.equal(await api.identifyOwner(location,b),false);a.equal(api.managedMode(location,b),null);
 a.equal(api.managedLimitedEnabled(),false);
 await a.rejects(api.bootstrapManaged({auth}),/wallet-production-build-disabled/);
 await a.rejects(api.bootstrapDispositionManaged({auth}),/wallet-production-build-disabled/);
 auth.currentUser={...auth.currentUser};a.equal(api.managedMode(location,auth),null);
 a.equal(await api.identifyOwner(location,auth),true);
 auth.currentUser.isAnonymous=true;a.equal(api.managedMode(location,auth),null);
});
test('pending browser digest cannot approve a switched user, foreign origin or emulator',async()=>{
 let finish;const real=webcrypto.subtle;
 const api=candidate({crypto:{subtle:{digest:(...p)=>new Promise(resolve=>{finish=async()=>resolve(await real.digest(...p));})}}}),auth=authOf(owner);
 const pending=api.identifyOwner(location,auth);auth.currentUser={...auth.currentUser,uid:other};await finish();
 a.equal(await pending,false);a.equal(api.managedMode(location,auth),null);
 a.equal(await api.identifyOwner({origin:'https://foreign.invalid',pathname:'/Kunmusliman/'},authOf(owner)),false);
 a.equal(await api.identifyOwner(location,{...authOf(owner),emulatorConfig:{host:'127.0.0.1'}}),false);
});
