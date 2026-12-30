const assert=require('node:assert/strict');
const {test,before,after}=require('node:test');
const fs=require('node:fs');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,setDoc,getDoc,getDocs,collection,writeBatch,deleteDoc,deleteField,query,where,runTransaction,serverTimestamp}=require('firebase/firestore');
let env, alice, bob, guest, none;
before(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-kun-privacy',firestore:{host:'127.0.0.1',port:8183,rules:fs.readFileSync('firestore.rules','utf8')}});
  alice=env.authenticatedContext('alice',{firebase:{sign_in_provider:'password'}}).firestore();
  bob=env.authenticatedContext('bob',{firebase:{sign_in_provider:'password'}}).firestore();
  guest=env.authenticatedContext('guest',{firebase:{sign_in_provider:'anonymous'}}).firestore();
  none=env.unauthenticatedContext().firestore();
  await env.withSecurityRulesDisabled(async c=>{
    const d=c.firestore();
    await setDoc(doc(d,'users/bob'),{xp:7,uid:'alice'});
    await setDoc(doc(d,'users/bob/private/secret'),{uid:'alice'});
    await setDoc(doc(d,'leaderboard/legacy'),{name:'legacy@example.test',email:'legacy@example.test',xp:7});
  });
});
after(async()=>{if(env) await env.cleanup();});
test('private progress: owner read and update, no cross-user or anonymous read, no list',async()=>{
  await assertSucceeds(getDoc(doc(bob,'users/bob')));
  await assertSucceeds(setDoc(doc(bob,'users/bob'),{xp:8},{merge:true}));
  await assertFails(getDoc(doc(alice,'users/bob')));
  await assertFails(setDoc(doc(alice,'users/bob'),{xp:0},{merge:true}));
  await assertFails(getDoc(doc(guest,'users/bob')));
  await assertFails(getDoc(doc(none,'users/bob')));
  await assertFails(getDocs(collection(bob,'users')));
  await assertFails(getDoc(doc(alice,'users/bob/private/secret')));
  await assertSucceeds(setDoc(doc(guest,'users/guest'),{xp:1}));
  await assertSucceeds(getDoc(doc(guest,'users/guest')));
});
test('friends: send, recipient list, no unrelated visibility, reciprocal atomic accept',async()=>{
  const desired={from:'alice',name:'Алиса',avatar:'👤',ts:1,status:'pending'};
  await assertSucceeds(setDoc(doc(alice,'users/bob/friend_requests/alice'),desired));
  await assertSucceeds(getDocs(collection(bob,'users/bob/friend_requests')));
  await assertFails(getDocs(collection(guest,'users/bob/friend_requests')));
  await assertFails(setDoc(doc(bob,'users/bob/friend_requests/bob'),{...desired,from:'bob'}));
  await assertFails(setDoc(doc(alice,'users/bob/friend_requests/alice'),{...desired,name:'hidden@example.test'}));
  const accept=writeBatch(bob);
  accept.set(doc(bob,'users/bob/friends/alice'),{uid:'alice',ts:2});
  accept.set(doc(bob,'users/alice/friends/bob'),{uid:'bob',ts:2});
  accept.delete(doc(bob,'users/bob/friend_requests/alice'));
  await assertSucceeds(accept.commit());
  await assertSucceeds(getDocs(collection(alice,'users/alice/friends')));
  await assertSucceeds(getDocs(collection(bob,'users/bob/friends')));
  await assertFails(getDocs(collection(alice,'users/bob/friends')));
});
for(const collectionName of ['khatm_rooms','khatm_groups']) test(collectionName+': legitimate 4-person workflow and membership-only reads/writes',async()=>{
  const col=collectionName;
  const acc = uid=>env.authenticatedContext(uid,{firebase:{sign_in_provider:'password'}}).firestore();
  const accounts={alice,bob,carol:acc('carol'),david:acc('david')};
  const u=(db,id='doc')=>doc(db,col,id);
  const c=(n,done=[])=>({name:n,avatar:'👤',done});
  const guestQuery=query(collection(guest,col),where('memberOrder','array-contains','guest'));
  await assertSucceeds(getDoc(u(alice,'not-created')));
  await assertSucceeds(runTransaction(alice,async tx=>{
    await tx.get(u(alice));
    tx.set(u(alice),{name:'Хатм',creator:'alice',days:30,maxMembers:4,status:'open',memberOrder:['alice'],members:{alice:c('Алиса')},assign:{},created:1});
  }));
  await assertSucceeds(getDoc(u(bob)));
  await assertSucceeds(getDocs(query(collection(alice,col),where('memberOrder','array-contains','alice'))));
  await assertFails(getDocs(collection(bob,col))); await assertFails(getDocs(guestQuery));
  await assertFails(getDoc(u(guest))); await assertFails(getDoc(u(none)));
  const list=['alice'];
  for(const uid of ['bob','carol','david']){
    const db=accounts[uid]; list.push(uid);
    await assertSucceeds(runTransaction(db,async tx=>{ await tx.get(u(db)); tx.update(u(db),{memberOrder:[...list],['members.'+uid]:c(uid)});}));
  }
  const assign={alice:[{from:1,to:151}],bob:[{from:152,to:302}],carol:[{from:303,to:453}],david:[{from:454,to:604}]};
  await assertSucceeds(runTransaction(accounts.david,async tx=>{await tx.get(u(accounts.david));tx.update(u(accounts.david),{status:'active',assign,startedAt:1,deadline:'2027-01-17'});}));
  await assertFails(getDoc(u(acc('outsider'))));
  await assertSucceeds(runTransaction(bob,async tx=>{ await tx.get(u(bob)); tx.update(u(bob),{'members.bob.done':[152]});}));
  await assertFails(setDoc(u(bob),{members:{alice:c('Алиса',[1])}},{merge:true}));
  await assertFails(deleteDoc(u(bob)));
  await assertSucceeds(runTransaction(bob,async tx=>{
    await tx.get(u(bob)); const kept={...assign};delete kept.bob;
    tx.update(u(bob),{memberOrder:['alice','carol','david'],'members.bob':deleteField(),assign:kept,archivedDone:[152]});
  }));
  await assertFails(getDoc(u(bob)));
  await assertSucceeds(runTransaction(alice,async tx=>{
    await tx.get(u(alice)); tx.update(u(alice),{'members.alice.done':[1],status:'done',completedAt:1});
  }));
  await assertSucceeds(deleteDoc(u(alice)));
});
test('public ranking accepts normal/partial updates, rejects email fields and email names',async()=>{
  await assertSucceeds(setDoc(doc(alice,'leaderboard/alice'),{name:'Алиса',xp:5,email:deleteField()},{merge:true}));
  await assertSucceeds(setDoc(doc(alice,'leaderboard/alice'),{hidden:true},{merge:true}));
  await assertSucceeds(getDocs(collection(none,'leaderboard')));
  await assertFails(setDoc(doc(alice,'leaderboard/alice'),{name:'private@example.test'},{merge:true}));
  await assertFails(setDoc(doc(alice,'leaderboard/alice'),{email:'private@example.test'},{merge:true}));
  await assertFails(setDoc(doc(alice,'leaderboard/alice'),{avatar:'name＠example.test'},{merge:true}));
  await assertFails(setDoc(doc(alice,'leaderboard/alice'),{arbitrarySecret:'blocked'},{merge:true}));
  await assertFails(setDoc(doc(alice,'leaderboard/alice'),{xp:'private@example.test'},{merge:true}));
  const legacy=env.authenticatedContext('legacy',{firebase:{sign_in_provider:'password'}}).firestore();
  await assertSucceeds(setDoc(doc(legacy,'leaderboard/legacy'),{name:'Мусульманин',email:deleteField()},{merge:true}));
  await assertSucceeds(deleteDoc(doc(alice,'leaderboard/alice')));
});
test('avatar checkout requires exact debit and preserves ownership across sync', async()=>{
  const uid='avatar-tester', item='kun-avatar-sapphire', second='kun-avatar-obsidian';
  const client=env.authenticatedContext(uid,{firebase:{sign_in_provider:'password'}}).firestore();
  const profile=doc(client,'users/'+uid), publicRow=doc(client,'leaderboard/'+uid);
  await assertSucceeds(setDoc(profile,{stars:{totalStars:8000},xp:5}));
  await assertFails(setDoc(publicRow,{avatar:item},{merge:true}));
  await assertFails(setDoc(profile,{stars:{totalStars:7999},avatarPurchases:{[item]:true},avatarShopSyncAt:serverTimestamp()},{merge:true}));
  await assertSucceeds(setDoc(profile,{stars:{totalStars:3000},avatarPurchases:{[item]:true},avatarShopSyncAt:serverTimestamp()},{merge:true}));
  await assertSucceeds(setDoc(publicRow,{avatar:item},{merge:true}));
  await assertFails(setDoc(profile,{stars:{totalStars:8000}},{merge:true}));
  await assertFails(setDoc(profile,{avatarPurchases:deleteField()},{merge:true}));
  await assertFails(setDoc(profile,{stars:{totalStars:0},avatarPurchases:{[second]:true},avatarShopSyncAt:serverTimestamp()},{merge:true}));
  await assertSucceeds(setDoc(profile,{stars:{totalStars:3045},avatarShopSyncAt:serverTimestamp()},{merge:true}));
  await assertFails(setDoc(profile,{avatar:second},{merge:true}));
});
test('admin lookup and immutable reward ledger: unauthorized accounts never get access',async()=>{
  const uid='TestRecipient123456789012345', op='TestOperator1234567890123456';
  const email='recipient@example.test', key=require('node:crypto').createHash('sha256').update(email).digest('hex');
  const account=(id,extra={})=>env.authenticatedContext(id,{firebase:{sign_in_provider:'password'},auth_time:Math.floor(Date.now()/1000),...extra}).firestore();
  const a=account(op), player=account(uid,{email,email_verified:true}), stranger=account('ordinary-player-1234567');
  await env.withSecurityRulesDisabled(async c=>{
    await setDoc(doc(c.firestore(),'admin_roles/'+op),{enabled:true});
    await setDoc(doc(c.firestore(),'users/'+uid),{nickname:'Получатель',stars:{totalStars:90}});
  });
  const dir=db=>doc(db,'admin_directory/'+uid), index=db=>doc(db,'admin_email_index/'+key), wallet=db=>doc(db,'admin_reward_wallets/'+uid);
  const rec='0123456789abcdef0123456789abcdef', rec2='0123456789abcdef0123456789abcdea';
  const logs=(db,id=rec)=>doc(db,'admin_reward_log/'+id);
  await assertSucceeds(setDoc(dir(player),{name:'Получатель',hash:key,updatedAt:serverTimestamp()}));
  await assertFails(setDoc(index(stranger),{uid,updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(index(player),{uid,updatedAt:serverTimestamp()}));
  await assertFails(getDoc(index(player)));
  await assertFails(getDoc(dir(stranger)));
  await assertSucceeds(getDoc(index(a)));
  await assertFails(getDocs(collection(a,'admin_email_index')));
  await assertFails(setDoc(doc(stranger,'admin_roles/ordinary-player-1234567'),{enabled:true}));
  const make=(kind,extra)=>({uid,actor:op,kind,reason:'Проверка',createdAt:serverTimestamp(),...extra});
  const award=(db,id,data,next)=>{const b=writeBatch(db);b.set(logs(db,id),data);b.set(wallet(db),{...next,lastGrant:id});return b.commit();};
  await assertFails(award(stranger,rec,make('stars',{amount:200}),{stars:200,cards:{}}));
  await assertFails(award(a,rec,make('stars',{amount:200}),{stars:300,cards:{}}));
  await assertSucceeds(award(a,rec,make('stars',{amount:200}),{stars:200,cards:{}}));
  await assertFails(award(a,rec,make('stars',{amount:200}),{stars:400,cards:{}}));
  await assertSucceeds(award(a,rec2,make('card',{cardId:'ch01'}),{stars:200,cards:{ch01:true}}));
  for(const [i,cardId] of ['battle_badr','battle_muta','battle_aynjalut','ch36','ch38','ch39','ch43'].entries()){
    const blocked=(100+i).toString(16).padStart(32,'0');
    await assertFails(award(a,blocked,make('card',{cardId}),{stars:200,cards:{ch01:true,[cardId]:true}}));
  }
  await assertSucceeds(getDoc(wallet(player)));
  await assertFails(setDoc(wallet(player),{stars:10000},{merge:true}));
  await assertFails(getDoc(wallet(stranger)));
  await assertFails(getDoc(logs(player)));
  const userRef=doc(player,'users/'+uid);
  await assertFails(setDoc(userRef,{adminGiftStarsApplied:201,adminGiftSyncAt:serverTimestamp()},{merge:true}));
  await assertSucceeds(setDoc(userRef,{adminGiftStarsApplied:200,adminGiftSyncAt:serverTimestamp(),stars:{totalStars:290}},{merge:true}));
  await assertFails(setDoc(userRef,{adminGiftStarsApplied:0,adminGiftSyncAt:serverTimestamp()},{merge:true}));
  await assertFails(setDoc(userRef,{stars:{totalStars:90}},{merge:true}));
  await assertSucceeds(setDoc(userRef,{stars:{totalStars:291},adminGiftSyncAt:serverTimestamp()},{merge:true}));
  const second=doc(stranger,'admin_directory/ordinary-player-1234567');
  await assertSucceeds(setDoc(second,{name:'Профиль без подтверждения',hash:'',updatedAt:serverTimestamp()}));
  await assertFails(deleteDoc(logs(a)));
  await assertSucceeds(getDocs(query(collection(a,'admin_reward_log'),require('firebase/firestore').limit(30))));
});

test('public counters accept ordinary integer progress and reject invalid quantities',async()=>{
  const uid='counter-policy-sample', db=env.authenticatedContext(uid,{firebase:{sign_in_provider:'password'}}).firestore();
  const row=doc(db,'leaderboard/'+uid);
  await assertSucceeds(setDoc(row,{name:'Участник',khatms:0,zikr:25,cards:3,ts:serverTimestamp()}));
  await assertFails(setDoc(row,{zikr:-1},{merge:true}));
  await assertFails(setDoc(row,{cards:2.5},{merge:true}));
  await assertSucceeds(setDoc(row,{cards:4},{merge:true}));
});

test('administrator grants require a different recipient',async()=>{
  const uid='TestOnlyAdminSelf123456789';
  const self=env.authenticatedContext(uid,{firebase:{sign_in_provider:'password'}}).firestore();
  await env.withSecurityRulesDisabled(async c=>{
    await setDoc(doc(c.firestore(),'admin_roles/'+uid),{enabled:true});
    await setDoc(doc(c.firestore(),'admin_directory/'+uid),{name:'Демо',hash:''});
    await setDoc(doc(c.firestore(),'users/'+uid),{nickname:'Демо',stars:{totalStars:90}});
  });
  const rid='fedcba9876543210fedcba9876543210', b=writeBatch(self);
  b.set(doc(self,'admin_reward_log/'+rid),{uid,actor:uid,kind:'stars',amount:100,reason:'Проверка политики',createdAt:serverTimestamp()});
  b.set(doc(self,'admin_reward_wallets/'+uid),{stars:100,cards:{},lastGrant:rid});
  await assertFails(b.commit());
});
test('private artwork is readable only by explicitly entitled account, not editable profile or listing',async()=>{
 await env.withSecurityRulesDisabled(async c=>{
  const d=c.firestore();
  await setDoc(doc(d,'users/alice'),{unlockedCards:['p24']},{merge:true});
  await setDoc(doc(d,'users/guest'),{unlockedCards:['ee_firstday']},{merge:true});
  await setDoc(doc(d,'kun_secret_art_v1','p24'),{image:'fixture',uid:'bob'});
  await setDoc(doc(d,'kun_secret_art_v1','ee_firstday'),{image:'fixture2'});
  await setDoc(doc(d,'kun_secret_art_access_v1','alice'),{cards:{p24:true}});
  await setDoc(doc(d,'kun_secret_art_access_v1','guest'),{cards:{ee_firstday:true}});
 });
 await assertSucceeds(getDoc(doc(alice,'kun_secret_art_v1','p24')));
 await assertFails(getDoc(doc(alice,'kun_secret_art_v1','ee_firstday')));
 await assertFails(getDoc(doc(bob,'kun_secret_art_v1','p24')));
 await assertFails(getDocs(collection(alice,'kun_secret_art_v1')));
 await assertFails(getDoc(doc(none,'kun_secret_art_v1','p24')));
 await assertSucceeds(getDoc(doc(guest,'kun_secret_art_v1','ee_firstday')));
 await assertFails(getDoc(doc(guest,'kun_secret_art_v1','p24')));
 await assertSucceeds(setDoc(doc(bob,'users/bob'),{unlockedCards:['p24']},{merge:true}));
 await assertFails(getDoc(doc(bob,'kun_secret_art_v1','p24')));
 await assertFails(setDoc(doc(bob,'kun_secret_art_access_v1','bob'),{cards:{p24:true}}));
 await assertFails(setDoc(doc(alice,'kun_secret_art_access_v1','alice'),{cards:{ee_firstday:true}},{merge:true}));
 await assertFails(setDoc(doc(bob,'kun_secret_art_v1','p24'),{image:'bad'},{merge:true}));
 await assertFails(getDoc(doc(alice,'kun_secret_art_access_v1','alice')));
 await assertFails(getDocs(collection(alice,'kun_secret_art_access_v1')));
 await env.withSecurityRulesDisabled(async c=>{await deleteDoc(doc(c.firestore(),'users/guest'));});
 await assertFails(getDoc(doc(guest,'kun_secret_art_v1','ee_firstday')));
 await assertSucceeds(deleteDoc(doc(alice,'kun_secret_art_access_v1','alice')));
 await assertFails(getDoc(doc(alice,'kun_secret_art_v1','p24')));
});

test('P24 pearl model is the existing server-owned private entitlement only; no client mutation or list',async()=>{
 const own=env.authenticatedContext('p24-owner-fixture',{firebase:{sign_in_provider:'password'}}).firestore();
 const stranger=env.authenticatedContext('p24-other-fixture',{firebase:{sign_in_provider:'password'}}).firestore();
 const a='kun_secret_art_v1/p24/pearl',wrong='kun_secret_art_v1/ee_firstday/pearl';
 await env.withSecurityRulesDisabled(async c=>{
  const d=c.firestore();
  await setDoc(doc(d,'users/p24-owner-fixture'),{unlockedCards:['p24']});
  await setDoc(doc(d,'users/p24-other-fixture'),{unlockedCards:['p24']});
  await setDoc(doc(d,'kun_secret_art_access_v1/p24-owner-fixture'),{cards:{p24:true,ee_firstday:true}});
  await setDoc(doc(d,a+'/manifest'),{version:'p24-pearl-v1'});
  await setDoc(doc(d,a+'/model-000'),{data:'fixture'});
  await setDoc(doc(d,a+'/unexpected'),{uid:'p24-owner-fixture'});
  await setDoc(doc(d,wrong+'/manifest'),{version:'fixture'});
 });
 await assertSucceeds(getDoc(doc(own,a+'/manifest')));
 await assertSucceeds(getDoc(doc(own,a+'/model-000')));
 await assertFails(getDoc(doc(stranger,a+'/manifest')));
 await assertFails(getDoc(doc(none,a+'/model-000')));
 await assertFails(getDoc(doc(own,a+'/unexpected')));
 await assertFails(getDoc(doc(own,wrong+'/manifest')));
 await assertFails(getDocs(collection(own,a)));
 await assertFails(setDoc(doc(own,a+'/model-001'),{data:'bad'}));
 await assertFails(setDoc(doc(own,a+'/model-000'),{data:'bad'}));
 await assertFails(deleteDoc(doc(own,a+'/model-000')));
 await assertFails(setDoc(doc(stranger,'kun_secret_art_access_v1/p24-other-fixture'),{cards:{p24:true}}));
 await assertSucceeds(deleteDoc(doc(own,'kun_secret_art_access_v1/p24-owner-fixture')));
 await assertFails(getDoc(doc(own,a+'/manifest')));
});

test('limited series: client allocation denied even for qualified owners, trusted receipts and private serials immutable', async()=>{
  const col='kun_limited_claims_v1', counter='kun_limited_counter_v1/first', config='kun_limited_config_v1/first', elig='kun_limited_eligibility_v1/', art='kun_limited_art_v1/test-piece';
  const uid=i=>'limited-fixture-'+i;
  const client=i=>env.authenticatedContext(uid(i),{firebase:{sign_in_provider:'password'}}).firestore();
  const claim=(serial,word='اقرأ')=>({series:'first',serial,word,claimedAt:serverTimestamp(),unpacked:false,engraving:''});
  const get=(db,i)=>doc(db,col+'/'+uid(i));
  const issue=(db,i)=>runTransaction(db,async tx=>{
    const ref=get(db,i),prev=await tx.get(ref);if(prev.exists())return prev.data().serial;
    const count=await tx.get(doc(db,counter)),next=count.data().issued+1;
    tx.set(ref,claim(next));tx.update(doc(db,counter),{issued:next});return next;
  });
  await env.withSecurityRulesDisabled(async c=>{
    const d=c.firestore();await setDoc(doc(d,config),{enabled:true,artReady:true,revision:1});await setDoc(doc(d,counter),{issued:0});
    await setDoc(doc(d,art),{data:'fixture'});
    for(let i=1;i<=11;i++)await setDoc(doc(d,elig+uid(i)),{qualified:true,revision:1});
  });
  const a=client(1), b=client(2), unknown=client(12);
  await assertFails(setDoc(doc(unknown,elig+uid(12)),{qualified:true,revision:1}));
  await assertFails(setDoc(doc(unknown,'kun_limited_verified_cards_v1/'+uid(12)),{uid:uid(12),source:'server-earned-cards-v1',cards:{}}));
  await assertFails(issue(unknown,12));
  await assertFails(getDoc(doc(none,art)));await assertFails(getDoc(doc(a,art)));
  await assertFails(setDoc(get(a,1),claim(1)));await assertFails(setDoc(doc(a,counter),{issued:1}));
  const bad=writeBatch(a);bad.set(get(a,1),claim(1,'رأاق'));bad.update(doc(a,counter),{issued:1});await assertFails(bad.commit());
  const skip=writeBatch(a);skip.set(get(a,1),claim(2));skip.update(doc(a,counter),{issued:2});await assertFails(skip.commit());
  // The trusted allocator (separately exercised with real concurrent server
  // transactions) is now the only writer of both records plus the counter.
  for(let i=1;i<=11;i++)await assertFails(issue(client(i),i));
  assert.equal((await getDoc(doc(a,counter))).data().issued,0);
  await env.withSecurityRulesDisabled(async c=>{
    const d=c.firestore();await setDoc(doc(d,counter),{issued:1});await setDoc(get(d,1),claim(1));
    await setDoc(doc(d,'kun_limited_serial_private_v1/01'),{uid:uid(1),series:'first',serial:1,configRevision:1});
    await setDoc(doc(d,'kun_limited_nr_serial_private_v1/01'),{uid:uid(1),series:'second',serial:1,configRevision:1});
  });
  for(const name of ['kun_limited_serial_private_v1','kun_limited_nr_serial_private_v1']){
    const x=doc(a,name+'/01');await assertFails(getDoc(x));await assertFails(setDoc(x,{serial:2},{merge:true}));await assertFails(deleteDoc(x));
  }
  assert.equal(await issue(a,1),1);await assertFails(issue(client(2),2));
  await assertFails(getDoc(get(b,1)));await assertFails(getDocs(collection(a,col)));
  await assertSucceeds(getDoc(doc(a,art)));await assertFails(getDocs(collection(a,'kun_limited_art_v1')));
  await assertFails(setDoc(get(a,1),{engraving:'Ислам'},{merge:true}));
  await assertSucceeds(setDoc(get(a,1),{unpacked:true},{merge:true}));
  await assertFails(setDoc(get(a,1),{engraving:'name@example.test'},{merge:true}));
  await assertSucceeds(setDoc(get(a,1),{engraving:'Ислам'},{merge:true}));
  await assertFails(setDoc(get(a,1),{engraving:'Другое'},{merge:true}));
  await assertFails(setDoc(get(a,1),{serial:9},{merge:true}));await assertFails(deleteDoc(get(a,1)));
});

test('founder relief cards: owner-only get, no client grant, revision-bound art and no listing',async()=>{
 const receipt={uid:'alice',series:'founders',serial:1,revision:1,parts:1};const part={uid:'alice',revision:1,index:0,data:'fixture'};
 await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'kun_founder_claims_v1/alice'),receipt);await setDoc(doc(d,'kun_founder_art_v1/alice/parts/1-000'),part);await setDoc(doc(d,'kun_founder_art_v1/alice/parts/2-000'),{...part,revision:2});await setDoc(doc(d,'kun_founder_serial_private_v1/01'),{uid:'alice'});});
 await assertSucceeds(getDoc(doc(alice,'kun_founder_claims_v1/alice')));await assertFails(getDoc(doc(bob,'kun_founder_claims_v1/alice')));await assertFails(getDocs(collection(alice,'kun_founder_claims_v1')));
 await assertSucceeds(getDoc(doc(alice,'kun_founder_art_v1/alice/parts/1-000')));await assertFails(getDoc(doc(alice,'kun_founder_art_v1/alice/parts/2-000')));await assertFails(getDoc(doc(bob,'kun_founder_art_v1/alice/parts/1-000')));await assertFails(getDoc(doc(guest,'kun_founder_art_v1/alice/parts/1-000')));await assertFails(getDoc(doc(none,'kun_founder_art_v1/alice/parts/1-000')));await assertFails(getDocs(collection(alice,'kun_founder_art_v1/alice/parts')));
 await assertFails(setDoc(doc(alice,'kun_founder_claims_v1/alice'),{...receipt,serial:3}));await assertFails(setDoc(doc(bob,'kun_founder_claims_v1/bob'),{...receipt,uid:'bob'}));await assertFails(setDoc(doc(alice,'kun_founder_art_v1/alice/parts/1-000'),part));await assertFails(getDoc(doc(alice,'kun_founder_serial_private_v1/01')));await assertFails(setDoc(doc(alice,'kun_founder_serial_private_v1/01'),{uid:'alice'}));await assertFails(setDoc(doc(alice,'kun_founder_art_v1/alice'),{uid:'alice'}));
});

test('new-only cutover keeps old groups working while rejecting new legacy creates and protecting private group data',async()=>{
  const uid='group-v2-alice',other='group-v2-bob',client=env.authenticatedContext(uid,{firebase:{sign_in_provider:'password'}}).firestore(),friend=env.authenticatedContext(other,{firebase:{sign_in_provider:'password'}}).firestore();
  const member=name=>({name,avatar:'👤',done:[]}),old={name:'Existing',creator:uid,days:30,maxMembers:4,status:'open',memberOrder:[uid],members:{[uid]:member('One')},assign:{},created:1};
  const key=require('node:crypto').createHash('sha256').update(uid).digest('hex');
  const privateRows=['group_bridge_private_v2/'+uid,'group_bridge_private_v2/'+uid+'/rooms/123456','group_bridge_rooms_v2/123456','group_bridge_anchors_v2/123456','group_bridge_completions_v2/123456','group_bridge_member_maps_v2/123456/handles/p_fixture','group_bridge_erasure_v2/'+key,'group_bridge_rate_v2/'+key,'group_bridge_identity_v2/'+key,'group_bridge_archives_v2/123456','group_bridge_erasure_queue_v2/'+uid,'group_bridge_recovery_v2/active'];
  await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,'users/'+uid),{xp:5});await setDoc(doc(d,'users/'+other),{xp:2});await setDoc(doc(d,'khatm_rooms/123456'),old);await setDoc(doc(d,'group_bridge_policy_v1/active'),{newOnly:true,enabled:false,revision:2});for(const path of privateRows)await setDoc(doc(d,path),{uid,version:2,state:'active'});});
  try{
    await assertFails(setDoc(doc(client,'khatm_rooms/234567'),{...old,name:'New'}));
    await assertFails(setDoc(doc(client,'khatm_groups/234568'),{...old,name:'New'}));
    await assertSucceeds(getDoc(doc(client,'khatm_rooms/123456')));
    await assertSucceeds(runTransaction(friend,async tx=>{const ref=doc(friend,'khatm_rooms/123456');await tx.get(ref);tx.update(ref,{memberOrder:[uid,other],['members.'+other]:member('Two')});}));
    await assertSucceeds(deleteDoc(doc(client,'khatm_rooms/123456')));
    for(const path of privateRows){await assertFails(getDoc(doc(client,path)));await assertFails(setDoc(doc(client,path),{uid,version:2,state:'erased'},{merge:true}));await assertFails(deleteDoc(doc(client,path)));await assertFails(getDoc(doc(friend,path)));}
    await assertFails(deleteDoc(doc(client,'users/'+uid)));
    await env.withSecurityRulesDisabled(async c=>setDoc(doc(c.firestore(),'group_bridge_identity_v2/'+key),{version:2,state:'erased'}));
    await assertSucceeds(deleteDoc(doc(client,'users/'+uid)));
    await assertSucceeds(deleteDoc(doc(friend,'users/'+other)));
  }finally{await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await deleteDoc(doc(d,'group_bridge_policy_v1/active'));for(const path of privateRows)await deleteDoc(doc(d,path));await deleteDoc(doc(d,'khatm_rooms/123456'));await deleteDoc(doc(d,'users/'+uid));await deleteDoc(doc(d,'users/'+other));});}
});
