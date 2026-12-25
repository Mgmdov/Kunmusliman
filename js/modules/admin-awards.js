(function(){
  'use strict';
  const uidPattern=/^[A-Za-z0-9_-]{20,128}$/;
  const cardPattern=/^(?!(?:ee_|battle_))[A-Za-z0-9_-]{1,60}$/;
  const lockedCards=new Set(['p24','muhammad','prophet_story','ch36','ch38','ch39','ch43']);
  const authUser=()=>window._auth?.currentUser;
  const validUser=()=>{const u=authUser();return u&&!u.isAnonymous&&u.uid===window._currentUser?.uid?u:null;};
  const get=(col,id)=>window._db.collection(col).doc(id);
  const ts=()=>firebase.firestore.FieldValue.serverTimestamp();
  const safeName=value=>(window.kunPublicIdentityText?.(value,'Пользователь')||'Пользователь').slice(0,60);
  async function emailHash(email){
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email.toLowerCase()));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function isAdmin(){
    const u=validUser(); if(!u||!window._db)return false;
    try {
      const row=await get('admin_roles',u.uid).get({source:'server'});
      return validUser()?.uid===u.uid&&row.exists&&row.data().enabled===true;
    } catch(_) { return false; }
  }
  async function requireAdmin(){
    const u=validUser();
    if(!u||!await isAdmin()||validUser()?.uid!==u.uid)throw Error('admin-required');
    return u;
  }
  async function findPlayer(input){
    const admin=await requireAdmin();
    const q=String(input||'').trim();
    let uid=q,hash='';
    if(q.includes('@')){
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)||q.length>254)return null;
      hash=await emailHash(q);
      const entry=await get('admin_email_index',hash).get({source:'server'});
      if(!entry.exists)return null;
      uid=entry.data().uid;
    }
    if(!uidPattern.test(uid))return null;
    const profile=await get('admin_directory',uid).get({source:'server'});
    if(validUser()?.uid!==admin.uid||!profile.exists||(hash&&profile.data().hash!==hash))return null;
    return {uid,name:safeName(profile.data().name)};
  }
  function listCards(){
    const all=(typeof window.getAllCollectionCards==='function'?window.getAllCollectionCards():window.ALL_COLLECTION_CARDS)||[];
    return all.filter(c=>c&&!c.secret&&!lockedCards.has(c.id)&&!window.kunIsArmyExclusiveCard?.(c.id)&&cardPattern.test(c.id)).map(c=>({
      id:c.id,name:String(c.name||'Карточка'),title:String(c.title||''),rarity:String(c.rarity||''),card:c
    })).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  }
  async function grant(request){
    const a=await requireAdmin();
    const {uid,kind,amount,cardId,requestId}=request||{};
    if(uid===a.uid)throw Error('self-grant-forbidden');
    const reason=String(request?.reason||'').trim();
    if(!uidPattern.test(uid||'')||!/^[a-f0-9]{32}$/.test(requestId||'')||!reason||reason.length>160||reason.normalize('NFKC').includes('@'))
      throw Error('invalid-grant');
    const stars=kind==='stars'&&Number.isInteger(amount)&&amount>=1&&amount<=10000;
    const card=kind==='card'&&listCards().some(c=>c.id===cardId);
    if(!stars&&!card)throw Error('invalid-reward');
    const log=get('admin_reward_log',requestId),wallet=get('admin_reward_wallets',uid);
    return window._db.runTransaction(async tx=>{
      const prior=await tx.get(log);
      if(validUser()?.uid!==a.uid)throw Error('account-changed');
      if(prior.exists){
        const p=prior.data();
        if(p.uid===uid&&p.kind===kind&&p.reason===reason&&p.actor===a.uid&&(stars?p.amount===amount:p.cardId===cardId))
          return {status:'already-granted'};
        throw Error('distinct-grant-id');
      }
      const snap=await tx.get(wallet);
      if(validUser()?.uid!==a.uid)throw Error('account-changed');
      const prev=snap.exists?snap.data():{stars:0,cards:{}};
      if(card&&prev.cards?.[cardId]===true)throw Error('card-already-gifted');
      tx.set(log,{uid,actor:a.uid,kind,reason,createdAt:ts(),...(stars?{amount}:{cardId})});
      tx.set(wallet,{stars:(prev.stars||0)+(stars?amount:0),cards:{...prev.cards,...(card?{[cardId]:true}:{})},lastGrant:requestId});
      return {status:'granted'};
    });
  }
  async function history(){
    const a=await requireAdmin();
    const snap=await window._db.collection('admin_reward_log').orderBy('createdAt','desc').limit(30).get({source:'server'});
    if(validUser()?.uid!==a.uid)return [];
    return snap.docs.map(d=>d.data());
  }
  window.kunAdminAPI=Object.freeze({isAdmin,findPlayer,listCards,grant,history});
  let stop=null, watched='';
  function stopWatching(){if(stop)stop();stop=null;watched='';}
  async function announce(){
    const u=validUser();if(!u||!window._db||!window.__kunEntryReady||window.__kunEntryUid!==u.uid)return;
    const hash=u.emailVerified&&u.email?await emailHash(u.email):'';
    if(validUser()?.uid!==u.uid)return;
    const b=window._db.batch();
    b.set(get('admin_directory',u.uid),{name:safeName(window.userData?.nickname),hash,updatedAt:ts()});
    if(hash)b.set(get('admin_email_index',hash),{uid:u.uid,updatedAt:ts()});
    await b.commit();
  }
  function startOwnRewards(){
    const u=validUser(); if(!u||!window._db||watched===u.uid||!window.__kunEntryReady||window.__kunEntryUid!==u.uid)return;
    stopWatching();watched=u.uid;
    announce().catch(()=>{});
    stop=get('admin_reward_wallets',u.uid).onSnapshot(snap=>{
      if(validUser()?.uid!==u.uid||window.__kunEntryUid!==u.uid||snap.metadata.fromCache||!snap.exists)return;
      window.kunApplyAdminGiftWallet?.(u.uid,snap.data());
    },()=>{});
  }
  window.addEventListener('kun:entry-ready',startOwnRewards);
  window._auth?.onAuthStateChanged(u=>{if(u?.uid!==watched)stopWatching();});
  if(window.__kunEntryReady)startOwnRewards();
})();
