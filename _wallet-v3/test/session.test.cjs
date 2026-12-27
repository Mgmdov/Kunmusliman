'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const session=require('../session.cjs'),{createGate}=require('../profile-gate.cjs');
const sandbox={};vm.runInNewContext(fs.readFileSync('_wallet-v3/browser-client.js','utf8'),sandbox);const browser=sandbox.KunWalletBrowser;
const uid='wallet-fixture-session-a',uid2='wallet-fixture-session-b';
const snapshot=(uid,revision=1,balance=20)=>({uid,revision,balance,inventory:{},avatars:{},giftApplied:0,freeWood:{},wheel:{},unlockedCards:[],achievements:[],chestAchievements:{},easterEggs:{},rewardedNames:[],jumaKhutbaClaims:{},jumaCards:[],lastJumaClaim:'',jumaClaimCount:0,treasury:null});
const response=(status,body)=>({status,redirected:false,url:session.ENDPOINT,json:async()=>body,headers:{get:()=> 'application/json'}});
function fixture(who=uid,shared=new Map()){
 const calls=[],tokens=[],callbacks=[],profile={walletVersion:3,walletRevision:0,stars:{totalStars:20}};
 const user={uid:who,isAnonymous:false,getIdToken:async force=>{tokens.push(force);return who+(force?'-fresh':'-cached')}};
 const auth={app:{options:{projectId:'demo-kun-wallet-v3'}},emulatorConfig:{host:'127.0.0.1',port:9199,protocol:'http'},currentUser:user};
 const gate=createGate(),gateToken=gate.select(user);gate.confirm(gateToken,profile,{fromServer:true});
 const location={origin:'http://127.0.0.1:8789',pathname:'/wallet-rehearsal.html'};
 const storage={getItem:k=>shared.get(k),setItem:(k,v)=>shared.set(k,v),removeItem:k=>shared.delete(k)};
 let handler=async()=>response(200,{snapshot:snapshot(who)});
 const options={auth,gate,gateToken,profile,location,storage,browser,lock:(_k,f)=>f(),newOperation:()=> 'a'.repeat(32),onChange:p=>callbacks.push(p.stars.totalStars),fetch:async(url,opts)=>{calls.push({url,opts,req:JSON.parse(opts.body)});return handler(url,opts)}};
 return {options,shared,profile,auth,gate,user,calls,tokens,callbacks,handler:f=>handler=f};
}
test('only exact loopback fixture origin, project, auth emulator and fresh managed gate can connect',()=>{
 const f=fixture();assert.ok(session.create(f.options));
 for(const change of [{location:{origin:'https://mgmdov.github.io'}},{location:{origin:'http://localhost:8789'}},{location:{origin:'http://127.0.0.1:8788'}},{auth:{...f.auth,app:{options:{projectId:'muslim-tracker-2d567'}}}},{auth:{...f.auth,emulatorConfig:null}},{auth:{...f.auth,emulatorConfig:{host:'localhost',port:9199,protocol:'http'}}},{profile:{walletVersion:0}},{gateToken:f.gate.begin(f.user)}]){
  assert.throws(()=>session.create({...f.options,...change}),/wallet-rehearsal-unavailable/);
 }
 assert.throws(()=>session.create(fixture('real-user-uid').options),/wallet-rehearsal-unavailable/);
 assert.equal(f.calls.length,0);
});
test('401 authentication-required refreshes once with same immutable quiz request and no external route',async()=>{
 const f=fixture(),client=session.create(f.options);await client.refresh();f.calls.length=0;f.tokens.length=0;
 let n=0;f.handler(async()=>++n===1?response(401,{error:'authentication-required'}):response(200,{snapshot:snapshot(uid,2,23),receipt:{kind:'startQuizRound'}}));
 await client.submitQuiz({kind:'startQuizRound',category:'mixed'});
 assert.equal(f.calls.length,2);assert.deepEqual(f.calls[0].req,f.calls[1].req);assert.equal(f.calls[0].req.operation,'a'.repeat(32));
 assert.equal(f.calls[0].opts.headers.authorization,'Bearer '+uid+'-cached');assert.equal(f.calls[1].opts.headers.authorization,'Bearer '+uid+'-fresh');
 assert.equal(f.calls[0].url,session.ENDPOINT);assert.equal(f.calls[0].opts.redirect,'error');assert.equal(f.calls[0].opts.credentials,'omit');
 assert.equal(f.profile.stars.totalStars,23);assert.equal(client.pending(),null);assert.equal(f.tokens.filter(x=>x===true).length,1);
});
test('two 401s stop, no nonce replacement, arbitrary reward or direct legacy quiz denied',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>response(401,{error:'authentication-required'}));
 const action={kind:'startQuizRound',category:'mixed'};await assert.rejects(c.submitQuiz(action),/authentication-required/);
 assert.equal(f.calls.length,2);assert.equal(c.pending().operation,'a'.repeat(32));assert.equal(f.profile.stars.totalStars,20);
 for(const kind of ['answerQuiz','openChest','checkAchievements','claim'])await assert.rejects(c.submitQuiz({kind}),/quiz-adapter-only/);
 assert.equal(f.calls.length,2);
});
test('lost response then switched account: original nonce stays under exact UID, no other account replay',async()=>{
 const a=fixture(),ca=session.create(a.options);await ca.refresh();a.handler(async()=>{throw Error('network-lost')});
 await assert.rejects(ca.submitQuiz({kind:'startQuizRound',category:'mixed'}),/network-lost/);
 const lost=JSON.parse(JSON.stringify(ca.pending()));assert.equal(a.shared.size,1);
 a.auth.currentUser={uid:uid2,isAnonymous:false,getIdToken:async()=>uid2};a.gate.select(a.auth.currentUser);await assert.rejects(ca.refresh(),/account-changed/);
 const b=fixture(uid2,a.shared),cb=session.create(b.options);await cb.refresh();assert.deepEqual(b.calls.map(c=>c.req),[{kind:'snapshot'}]);assert.equal(a.shared.size,1);
 const resumed=fixture(uid,a.shared),cr=session.create(resumed.options);await cr.refresh();assert.deepEqual(resumed.calls.map(c=>c.req),[lost,{kind:'snapshot'}]);assert.equal(a.shared.size,0);
});
test('offline or switched account after dispatch prevents late snapshot projection and preserves exact pending nonce',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();
 let release,entered;const sent=new Promise(r=>entered=r),stopper=new Promise(r=>release=r);
 f.handler(async()=>{entered();await stopper;return response(200,{snapshot:snapshot(uid,2,1000)});});
 const pending=c.submitQuiz({kind:'startQuizRound',category:'mixed'});await sent;f.gate.fail(f.gate.token());c.dispose();release();
 await assert.rejects(pending,/account-changed/);assert.equal(f.profile.stars.totalStars,20);assert.equal(f.shared.size,1);assert.equal(c.isReady(),false);
});
test('stale auth token acquisition cannot issue a request after same-UID server read or account change',async()=>{
 const f=fixture();let entered,release;const sent=new Promise(r=>entered=r),ready=new Promise(r=>release=r);
 f.user.getIdToken=async()=>{entered();await ready;return 'late';};const c=session.create(f.options);
 const refresh=c.refresh();await sent;f.gate.begin(f.user);release();await assert.rejects(refresh,/account-changed/);assert.equal(f.calls.length,0);
});
test('reject redirected or foreign response and retain pending; exact server snapshot UID must match',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();
 f.handler(async()=>({...response(200,{snapshot:snapshot(uid,2,900)}),redirected:true,url:'https://x.invalid'}));await assert.rejects(c.submitQuiz({kind:'startQuizRound',category:'mixed'}),/invalid-wallet-response/);assert.equal(f.profile.stars.totalStars,20);assert.equal(f.shared.size,1);
 f.handler(async()=>response(200,{snapshot:snapshot(uid2,2,900)}));await assert.rejects(c.refresh(),/invalid-wallet-snapshot/);assert.equal(f.shared.size,1);assert.equal(f.profile.stars.totalStars,20);
});
test('definitive quiz round conflict clears pending without minting; a fresh snapshot regates the UI',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();
 f.handler(async()=>response(409,{error:'quiz-round-active'}));await assert.rejects(c.submitQuiz({kind:'startQuizRound',category:'mixed'}),/quiz-round-active/);
 assert.equal(c.pending(),null);assert.equal(c.isReady(),false);assert.equal(f.profile.stars.totalStars,20);
 f.handler(async()=>response(200,{snapshot:snapshot(uid)}));await c.refresh();assert.equal(c.isReady(),true);
});
test('browser offline reading rejects before transport, even before the offline event handler runs',async()=>{
 const f=fixture();let online=true;const c=session.create({...f.options,isOnline:()=>online});await c.refresh();f.calls.length=0;online=false;assert.equal(c.isReady(),false);
 await assert.rejects(c.submitQuiz({kind:'startQuizRound',category:'mixed'}),/account-changed/);assert.equal(f.calls.length,0);assert.equal(f.shared.size,0);
});
test('Quran session retains exact deterministic versioned request on lost reply and forbids arbitrary rewards',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>{throw Error('network-lost')});
 const req={kind:'khatmCommand',command:{kind:'advance',from:1,count:1,round:0,version:3}};
 await assert.rejects(c.submitQuran(req),/network-lost/);assert.deepEqual(JSON.parse(JSON.stringify(c.pending())),req);
 for(const kind of ['openChest','answerQuiz','claim','spin'])await assert.rejects(c.submitQuran({kind}),/quran-adapter-only/);
 assert.equal(f.calls.length,1);f.handler(async()=>response(200,{receipt:{kind:req.kind,version:4},snapshot:snapshot(uid,2,21)}));
 await c.retry();assert.deepEqual(f.calls[1].req,req);assert.equal(c.pending(),null);assert.equal(f.profile.stars.totalStars,21);
});
test('P24 managed session uses only exact dhikr and claim routes; lost batch retains original nonce',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>{throw Error('network-lost')});
 const action={kind:'dhikrCommand',command:{kind:'batch',day:'2027-01-08',actions:[{source:'salawat',count:100}]}};
 await assert.rejects(c.submitDhikr(action),/network-lost/);const pending=JSON.parse(JSON.stringify(c.pending()));assert.deepEqual(pending,{...action,operation:'a'.repeat(32)});
 for(const kind of ['claim','openChest','checkHidden'])await assert.rejects(c.submitDhikr({kind}),/dhikr-adapter-only/);
 f.handler(async()=>response(200,{receipt:{kind:action.kind,version:1},snapshot:snapshot(uid,2,23)}));await c.retry();assert.deepEqual(f.calls[1].req,pending);
 f.handler(async()=>response(409,{error:'hidden-not-ready'}));await assert.rejects(c.submitDhikr({kind:'claimSecretRitual'}),/hidden-not-ready/);assert.equal(c.pending(),null);assert.equal(c.isReady(),false);
});
test('prepared dhikr batch keeps caller draft nonce across reload and cannot authorize generic rewards',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>{throw Error('network-lost')});const action={kind:'dhikrCommand',command:{kind:'batch',day:'2027-01-08',actions:[{source:'salawat',count:100}]}},operation='b'.repeat(32);
 await assert.rejects(c.submitPreparedDhikr(action,operation),/network-lost/);assert.equal(c.pending().operation,operation);assert.deepEqual(f.calls[0].req,{...action,operation});
 const resumed=fixture(uid,f.shared),r=session.create(resumed.options);resumed.handler(async()=>response(200,{receipt:{kind:action.kind,version:1},snapshot:snapshot(uid,2,23)}));await r.refresh();await r.submitPreparedDhikr(action,operation);assert.equal(resumed.calls[0].req.operation,operation);assert.equal(resumed.calls[2].req.operation,operation);await assert.rejects(r.submitPreparedDhikr({kind:'claim'},operation),/dhikr-adapter-only/);
});
test('economy adapter permits only exact spending action families and preserves nonce on loss',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>{throw Error('network-lost')});
 const action={kind:'openChest',chest:'gold'};await assert.rejects(c.submitEconomy(action),/network-lost/);assert.deepEqual(JSON.parse(JSON.stringify(c.pending())),{...action,operation:'a'.repeat(32)});
 for(const kind of ['claim','migrate','checkAchievements','claimSecretRitual'])await assert.rejects(c.submitEconomy({kind}),/economy-adapter-only/);
 f.handler(async()=>response(200,{receipt:{kind:action.kind,cardId:'ch01'},snapshot:snapshot(uid,2,23)}));await c.retry();assert.deepEqual(f.calls[0].req,f.calls[1].req);
});
test('managed practice adapter allows exact producer families but never generic claims or account migration',async()=>{const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>{throw Error('network-lost')});const action={kind:'setName',name:1,learned:true,expectedVersion:0};await assert.rejects(c.submitPractice(action),/network-lost/);assert.deepEqual(JSON.parse(JSON.stringify(c.pending())),{...action,operation:'a'.repeat(32)});for(const kind of ['claim','practice','migrate','answerQuiz','claimSecretRitual','openChest'])await assert.rejects(c.submitPractice({kind}),/practice-adapter-only/);});
test('group session preserves nonce across loss and keeps payout listing separate from wallet claims',async()=>{const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>{throw Error('network-lost')});const group={kind:'groupCommand',collection:'khatm_rooms',code:'123456',command:{kind:'mark',expectedVersion:4,pages:[3,4]}};await assert.rejects(c.submitGroup(group),/network-lost/);const req=JSON.parse(JSON.stringify(c.pending()));assert.deepEqual(req,{...group,operation:'a'.repeat(32)});f.handler(async()=>response(200,{receipt:{kind:group.kind},snapshot:snapshot(uid,2,20)}));await c.retry();assert.deepEqual(f.calls[1].req,req);await assert.rejects(c.submitGroup({kind:'claim'}),/group-adapter-only/);f.handler(async()=>response(200,{snapshot:snapshot(uid,2,20),groupRewards:[{code:'123456',collection:'khatm_rooms'}],nextCursor:null}));const list=await c.listGroupRewards(null);assert.equal(list.groupRewards[0].code,'123456');assert.equal(c.pending(),null);});
test('group conflict definitively clears stale signed operation; refresh required before revised mark',async()=>{const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>response(409,{error:'group-conflict'}));await assert.rejects(c.submitGroup({kind:'groupCommand',collection:'khatm_rooms',code:'123456',command:{kind:'mark',expectedVersion:4,pages:[3]}}),/group-conflict/);assert.equal(c.pending(),null);assert.equal(c.isReady(),false);f.handler(async()=>response(200,{snapshot:snapshot(uid)}));await c.refresh();assert.equal(c.isReady(),true);});
test('private reward history is read-only and minimal, no operation nonce or stored pending mutation',async()=>{const f=fixture(),c=session.create(f.options);await c.refresh();f.calls.length=0;f.handler(async()=>response(200,{snapshot:snapshot(uid),history:[{revision:1,time:1,source:'chest',chest:'gold',cardId:'ch01',paid:500}],nextCursor:null}));const h=await c.listWalletHistory(null);assert.equal(h.history[0].cardId,'ch01');assert.equal(c.pending(),null);assert.deepEqual(f.calls[0].req,{kind:'listWalletHistory',cursor:null});await assert.rejects(c.submitEconomy({kind:'listWalletHistory',cursor:null}),/economy-adapter-only/);});
test('separate production candidate requires exact hosted path, Firebase project, current authenticated owner and explicit build choice; no live fetch in test',async()=>{
 const realUid='approved-example-uid',f=fixture(realUid),location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 f.auth.app.options.projectId='muslim-tracker-2d567';f.auth.emulatorConfig=null;
 const opts={...f.options,location};
 assert.throws(()=>session.create(opts),/wallet-rehearsal-unavailable/);
 assert.throws(()=>session.createProductionCandidate(opts),/wallet-production-build-disabled/);
 for(const l of [{...location,pathname:'/Other/'},{...location,origin:'https://other.invalid'},{...location,origin:'http://mgmdov.github.io'}])assert.throws(()=>session.createProductionCandidate({...opts,location:l},true),/wallet-rehearsal-unavailable/);
 const c=session.createProductionCandidate(opts,true);assert.equal(f.calls.length,0);
 f.handler(async()=>({...response(200,{snapshot:snapshot(realUid)}),url:session.PROD_ENDPOINT}));
 await c.refresh();assert.equal(f.calls[0].url,session.PROD_ENDPOINT);assert.equal(f.calls[0].opts.mode,'cors');assert.equal(f.calls[0].opts.credentials,'omit');assert.equal(f.calls[0].opts.redirect,'error');
 const count=f.calls.length;await assert.rejects(c.submitPractice({kind:'fastingCommand'}),/practice-adapter-only/);await assert.rejects(c.inspectAccountDeletion(),/wallet-operation-unavailable/);assert.equal(f.calls.length,count);assert.equal(f.shared.size,0);
 f.handler(async()=>{throw Error('network-lost')});await assert.rejects(c.submitQuiz({kind:'startQuizRound',category:'mixed'}),/network-lost/);
 assert.ok([...f.shared.keys()].every(k=>k.startsWith('kun-wallet-production-v3:')));const saved=JSON.parse(JSON.stringify(c.pending()));
 f.handler(async()=>({...response(200,{snapshot:snapshot(realUid,2,23),receipt:{kind:'startQuizRound'}}),url:session.PROD_ENDPOINT}));
 await c.retry();assert.deepEqual(f.calls.at(-1).req,saved);assert.equal(c.pending(),null);assert.equal(f.profile.stars.totalStars,23);
});
test('shared managed-app transport requires exact production origin/project or isolated local fixture',async()=>{
 const f=fixture(),appLocation={origin:'http://127.0.0.1:8789',pathname:'/wallet-app-rehearsal.html'};
 const opts={...f.options,location:appLocation};
 assert.equal(session.managedMode(appLocation,f.auth),'fixture');
 assert.equal(session.managedMode(f.options.location,f.auth),null);
 assert.equal(session.managedProject('fixture'),'demo-kun-wallet-v3');
 const managed=session.createManaged(opts);await managed.refresh();assert.equal(managed.isReady(),true);managed.dispose();assert.equal(f.calls[0].url,session.ENDPOINT);
 const production=fixture('approved-example-uid');production.auth.app.options.projectId=session.PROD_PROJECT;production.auth.emulatorConfig=null;
 const loc={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 assert.equal(session.managedMode(loc,production.auth),'production');
 assert.equal(session.managedMode({origin:'https://foreign.invalid',pathname:'/Kunmusliman/'},production.auth),null);
 assert.equal(session.managedMode(loc,{...production.auth,emulatorConfig:{host:'127.0.0.1'}}),null);
 assert.throws(()=>session.createManaged({...production.options,location:{origin:'https://foreign.invalid',pathname:'/Kunmusliman/'}}),/wallet-managed-unavailable/);
 assert.equal(production.calls.length,0);
 const managedProd=session.createManaged({...production.options,location:loc});
 assert.equal(managedProd.isReady(),false);
 production.handler(async()=>({...response(200,{snapshot:snapshot('approved-example-uid',1,21)}),url:session.PROD_ENDPOINT}));
 await managedProd.refresh();assert.equal(managedProd.isReady(),true);assert.equal(production.calls[0].url,session.PROD_ENDPOINT);managedProd.dispose();
});
test('managed readiness never opens home from cached profile or failed server response and rejects late account switches',async()=>{
 const f=fixture(),opts={...f.options,location:{origin:'http://127.0.0.1:8789',pathname:'/wallet-app-rehearsal.html'}};
 let released=false;
 const check=()=>session.checkManagedReady(opts);
 f.handler(async()=>response(503,{error:'wallet-unavailable'}));assert.equal(await check(),false);
 f.handler(async()=>response(200,{snapshot:snapshot(uid2)}));assert.equal(await check(),false);
 f.handler(async()=>response(200,{snapshot:snapshot(uid,1,42)}));assert.equal(await check(),true);assert.equal(f.profile.stars.totalStars,42);
 let proceed,entered;const pending=new Promise(r=>proceed=r),start=new Promise(r=>entered=r);
 f.handler(async()=>{entered();await pending;return response(200,{snapshot:snapshot(uid,2,900)});});
 const result=check();await start;f.gate.begin(f.user);proceed();assert.equal(await result,false);assert.equal(f.profile.stars.totalStars,42);
});
test('definitive fasting time/city conflict releases pending only after server rejection; retry after new snapshot and network loss preserves exact request',async()=>{
 const f=fixture(),c=session.create(f.options);await c.refresh();const action={kind:'fastingCommand',city:'grozny',command:{kind:'sunnah',day:'2027-01-08',marked:true,expectedVersion:0}};
 for(const code of ['fasting-city-conflict','fasting-evening-required','fasting-schedule-required','fasting-conflict']){
  f.handler(async()=>response(409,{error:code}));await assert.rejects(c.submitPractice(action),new RegExp(code));assert.equal(c.pending(),null);assert.equal(c.isReady(),false);
  f.handler(async()=>response(200,{snapshot:snapshot(uid)}));await c.refresh();
 }
 f.handler(async()=>{throw Error('network-lost')});await assert.rejects(c.submitPractice(action),/network-lost/);assert.deepEqual(JSON.parse(JSON.stringify(c.pending())),action);
});
test('production candidate accepts only schedule-bound current fasting action and keeps immutable retry, no real request in test',async()=>{
 const realUid='approved-example-uid',d='2027-01-08',f=fixture(realUid),location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 f.auth.app.options.projectId=session.PROD_PROJECT;f.auth.emulatorConfig=null;
 const c=session.createProductionCandidate({...f.options,location},true);f.handler(async()=>({...response(200,{snapshot:{...snapshot(realUid),walletFastingState:{day:d,version:0}}}),url:session.PROD_ENDPOINT}));await c.refresh();f.calls.length=0;
 const command={kind:'sunnah',day:d,expectedVersion:0,marked:true};
 for(const action of [{kind:'fastingCommand',command},{kind:'fastingCommand',city:'foreign',command},{kind:'fastingCommand',city:'grozny',command,maghribAt:0}])await assert.rejects(c.submitPractice(action),/practice-adapter-only/);
 assert.equal(f.calls.length,0);
 const req={kind:'fastingCommand',city:'grozny',command};
 f.handler(async()=>{throw Error('network-lost')});await assert.rejects(c.submitPractice(req),/network-lost/);assert.deepEqual(JSON.parse(JSON.stringify(c.pending())),req);
});
test('new-account bootstrap transport uses exact owner token and no client UID, waits for reply but never confirms local profile',async()=>{
 const realUid='approved-example-uid',f=fixture(realUid),location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 f.auth.app.options.projectId=session.PROD_PROJECT;f.auth.emulatorConfig=null;f.user.emailVerified=true;f.options.gateToken=f.gate.begin(f.user);
 const opts={...f.options,location};await assert.rejects(session.bootstrapProductionCandidate(opts,false),/wallet-production-build-disabled/);assert.equal(f.calls.length,0);
 f.handler(async()=>({...response(200,{initialization:{status:'initialized',walletRevision:0},snapshot:{uid:realUid,revision:0,balance:0}}),url:session.PROD_ENDPOINT}));
 const r=await session.bootstrapManaged(opts);assert.equal(r.status,'initialized');assert.equal(f.gate.mode(),'pending');assert.equal(f.profile.stars.totalStars,20);assert.deepEqual(f.calls[0].req,{kind:'initializeFresh'});assert.equal(f.calls[0].opts.credentials,'omit');
 f.user.emailVerified=false;await assert.rejects(session.bootstrapProductionCandidate(opts,true),/wallet-fresh-unavailable/);assert.equal(f.calls.length,1);
});
test('fresh initialization rejects account switch and forged UID in response, no legacy profile confirmation',async()=>{
 const realUid='approved-example-uid',f=fixture(realUid),location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 f.auth.app.options.projectId=session.PROD_PROJECT;f.auth.emulatorConfig=null;f.user.emailVerified=true;f.options.gateToken=f.gate.begin(f.user);const opts={...f.options,location};
 f.handler(async()=>({...response(200,{initialization:{status:'initialized',walletRevision:0},snapshot:{uid:'foreign',revision:0,balance:0}}),url:session.PROD_ENDPOINT}));await assert.rejects(session.bootstrapProductionCandidate(opts,true),/invalid-wallet-response/);
 let release,entered;const pending=new Promise(r=>release=r),start=new Promise(r=>entered=r);
 f.handler(async()=>{entered();await pending;return {...response(200,{initialization:{status:'initialized',walletRevision:0},snapshot:{uid:realUid,revision:0,balance:0}}),url:session.PROD_ENDPOINT};});
 const work=session.bootstrapProductionCandidate(opts,true);await start;f.gate.begin(f.user);release();await assert.rejects(work,/account-changed/);assert.equal(f.gate.mode(),'pending');assert.equal(f.profile.stars.totalStars,20);
});
test('Gold candidate sends only server puzzle actions and serial claim, no local mutation; managed release remains hard off',async()=>{
 const realUid='approved-example-uid',f=fixture(realUid),location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 f.auth.app.options.projectId=session.PROD_PROJECT;f.auth.emulatorConfig=null;f.user.emailVerified=true;const opts={...f.options,location};
 assert.throws(()=>session.createManagedGold(opts),/limited-release-disabled/);assert.equal(f.calls.length,0);
 const c=session.createProductionGoldCandidate(opts,true);
 f.handler(async()=>({...response(200,{status:'inspection',letter:'ا',found:true,letters:['ا'],complete:false,verifiedCount:12,eligible:false}),url:session.PROD_ENDPOINT}));
 assert.equal((await c.inspectCard('su1',true)).letter,'ا');assert.deepEqual(f.calls[0].req,{kind:'goldCollect',card:'su1'});
 f.handler(async()=>({...response(200,{status:'issued',claim:{serial:1,unpacked:false,engraving:''}}),url:session.PROD_ENDPOINT}));
 assert.equal((await c.claim('اقرأ')).serial,1);assert.deepEqual(f.calls[1].req,{kind:'goldClaim',word:'اقرأ'});assert.equal(f.profile.stars.totalStars,20);c.dispose();await assert.rejects(c.progress(),/account-changed/);
});

test('pilot registration disposition permits unverified ordinary account only on exact server decision; no local confirmation on denial or foreign response',async()=>{const realUid='approved-example-uid',f=fixture(realUid),location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};f.auth.app.options.projectId=session.PROD_PROJECT;f.auth.emulatorConfig=null;f.user.emailVerified=false;f.options.gateToken=f.gate.begin(f.user);const opts={...f.options,location};await assert.rejects(session.bootstrapDispositionCandidate(opts,false),/wallet-production-build-disabled/);f.handler(async()=>({...response(200,{status:'legacy',uid:realUid}),url:session.PROD_ENDPOINT}));assert.equal(await session.bootstrapDispositionManaged(opts),'legacy');assert.equal(f.gate.mode(),'pending');assert.deepEqual(f.calls[0].req,{kind:'bootstrapDisposition'});f.handler(async()=>({...response(200,{status:'legacy',uid:'foreign'}),url:session.PROD_ENDPOINT}));await assert.rejects(session.bootstrapDispositionCandidate(opts,true),/invalid-wallet-response/);f.handler(async()=>({...response(403,{error:'fresh-account-review-required'}),url:session.PROD_ENDPOINT}));await assert.rejects(session.bootstrapDispositionCandidate(opts,true),/fresh-account-review-required/);assert.equal(f.gate.canLegacy(),false);});
