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
