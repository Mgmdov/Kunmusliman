// XP-only public ranking — presentation + same-device public summary sync.
// Weekly leagues require a trusted server ledger; no synthetic league/rating or rewards.
(function(){
'use strict';
var COL='leaderboard',LIMIT=50,lastSig='',lastAt=0,tmr=null,loadEpoch=0;
function T(s){return (window.kunT&&window.kunT(s))||s;}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function publicText(value,fallback='Мусульманин'){return window.kunPublicIdentityText?window.kunPublicIdentityText(value,fallback):fallback;}
function validXP(x){return Number.isSafeInteger(x)&&x>=0;}
function fmt(n){return validXP(n)?new Intl.NumberFormat('ru-RU').format(n):'—';}
function ownReady(u){return !!(u&&!u.isAnonymous&&(window.__kunEntryReady===true&&window.__kunEntryUid===u.uid||window.kunManagedReadAllowed?.()===true)&&!window.kunDeletingAccount);}
function updLB(force){
  if(window.kunWalletLegacyMutationAllowed?.()===false)return Promise.resolve(false);
  var db=window._db,u=window._currentUser,ud=window.userData;
  if(!db||!ownReady(u)||!ud)return Promise.resolve(false);
  var hidden=!!ud.hideFromLeaderboard;
  // Do not turn missing/invalid XP into a public zero; hidden users delete XP.
  if(!hidden&&!validXP(ud.xp))return Promise.resolve(false);
  var data={name:publicText(ud.nickname),avatar:publicText(ud.avatar,'👤'),hidden:hidden};
  if(!hidden)data.xp=ud.xp;
  var sig=u.uid+':'+JSON.stringify(data),now=Date.now();
  if(!force&&sig===lastSig)return Promise.resolve(true);
  if(!force&&now-lastAt<45000){clearTimeout(tmr);tmr=setTimeout(function(){updLB();},45000-(now-lastAt)+200);return Promise.resolve(false);}
  lastSig=sig;lastAt=now;
  function retryNextSync(){if(lastSig===sig){lastSig='';lastAt=0;}return false;}
  try{
    var fv=firebase.firestore.FieldValue;data.ts=fv.serverTimestamp();
    // Public XP is the only ranking metric; no email, balance or other progress.
    ['email','stars','streak','level','pages','khatms','zikr','cards'].forEach(function(key){data[key]=fv.delete();});
    if(hidden)data.xp=fv.delete();
    return db.collection(COL).doc(u.uid).set(data,{merge:true}).then(function(){return true;},retryNextSync);
  }catch(e){return Promise.resolve(retryNextSync());}
}
window._updLB=updLB;
var origSave=window.saveData;
window.saveData=function(){var r;if(typeof origSave==='function')r=origSave.apply(this,arguments);updLB();return r;};
window.addEventListener?.('kun:entry-ready',function(){updLB(true);});
function avatarHTML(av,cls){var safe=publicText(av,'👤');return '<span class="lb-av '+(cls||'')+'">'+(window.kunAvatarHTML?window.kunAvatarHTML(safe):esc(safe))+'</span>';}
function shield(idx){
 var colors=[['#bd8860','#7e482e'],['#c8d3d5','#718691'],['#f5da99','#b78b41'],['#a6e2ba','#267d57'],['#c4ddff','#5675a1']][idx],id='lb104-shield-'+idx;
 return '<svg class="lbxp-shield" viewBox="0 0 70 82" aria-hidden="true"><defs><linearGradient id="'+id+'" x2="1" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset="1" stop-color="'+colors[1]+'"/></linearGradient></defs><path d="M35 3 65 15v31c0 14-13 25-30 33C18 71 5 60 5 46V15Z" fill="url(#'+id+')" stroke="#e6d5aa" stroke-width="2"/><path d="M35 10 58 20v25c0 11-9 20-23 27-14-7-23-16-23-27V20Z" fill="none" stroke="#fff" opacity=".55"/><path d="m35 21 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#fff6d8"/></svg>';
}
function leagueHTML(){
 var names=['Бронзовая','Серебряная','Золотая','Изумрудная','Сапфировая'];
 return '<section class="lbxp-league-card"><span class="lbxp-kicker">'+T('НЕДЕЛЬНЫЙ XP')+'</span><h2>'+T('Лиги готовятся')+'</h2><p>'+T('Реальный недельный рейтинг пока не открыт. Общий XP и достигнутый уровень сохраняются.')+'</p><div class="lbxp-league-ladder">'+names.map(function(n,i){return '<div>'+shield(i)+'<span>'+T(n)+'</span></div>';}).join('')+'</div><div class="lbxp-league-note"><strong>'+T('Повышение и понижение')+'</strong><p>'+T('Будут рассчитываться по XP за неделю после подключения защищённого учёта. Сейчас номер лиги и место игрока не назначаются.')+'</p></div></section>';
}
window.openLeaderboard=function(){
 var ex=document.getElementById('lbOverlay');if(ex)ex.remove();
 var o=document.createElement('div');o.id='lbOverlay';o.className='fullscreen-overlay lb-ov lb-xp';
 o.innerHTML='<div class="overlay-header"><button class="overlay-back-btn" type="button" aria-label="'+esc(T('Назад'))+'" onclick="document.getElementById(\'lbOverlay\').remove();">← '+esc(T('Назад'))+'</button><span class="overlay-title">Рейтинг XP</span><span style="width:60px;"></span></div>'
 +'<div class="overlay-body lb-body"><div class="lbxp-mode" role="group" aria-label="Рейтинг XP"><button id="lbXPButton" type="button" aria-pressed="true">'+T('Общий XP')+'</button><button id="lbLeagueButton" type="button" aria-pressed="false">'+T('Лиги')+'</button></div><div id="lbContent"></div><div id="lbLeague" hidden>'+leagueHTML()+'</div><p class="lbxp-note">'+T('Показаны участники с синхронизированным XP. Рейтинг отражает прогресс в приложении.')+'</p></div><div class="lbxp-mine" id="lbMine" role="status"></div>';
 document.body.appendChild(o);
 o.addEventListener('click',function(e){
  var target=e.target.closest?.('[data-lb-profile]');
  if(target&&o.contains(target)&&target.dataset.lbProfile)window._lbProfile(target.dataset.lbProfile);
 });
 var all=document.getElementById('lbXPButton'),league=document.getElementById('lbLeagueButton'),content=document.getElementById('lbContent'),panel=document.getElementById('lbLeague');
 if(all&&league&&content&&panel){
  function show(l){all.setAttribute('aria-pressed',String(!l));league.setAttribute('aria-pressed',String(l));content.hidden=l;panel.hidden=!l;}
  all.onclick=function(){show(false);};league.onclick=function(){show(true);};
 }
 if(window.kunWalletLegacyMutationAllowed?.()===false&&window.kunManagedReadAllowed?.())void Promise.resolve(window.kunManagedRanking?.()).then(()=>{if(document.getElementById('lbOverlay')===o)loadLB();});else void loadLB();
};
function ownFooter(items){
 var foot=document.getElementById('lbMine');if(!foot)return;
 var u=window._currentUser,ud=window.userData||{};
 if(!ownReady(u)){foot.innerHTML='<div class="lbxp-me-text"><small>'+T('ВАША ПОЗИЦИЯ')+'</small><b>'+T('Войдите в аккаунт')+'</b></div>';return;}
 var idx=items.findIndex(function(p){return p.id===u.uid;}),selfXP=validXP(ud.xp)?fmt(ud.xp)+' XP':'—';
 var rank=ud.hideFromLeaderboard?T('Скрыт'):idx>=0?'#'+(idx+1):'—';
 var label=ud.hideFromLeaderboard?T('Рейтинг скрыт'):idx>=0?T('В показанном рейтинге'):T('Пока нет в списке');
 foot.innerHTML=avatarHTML(ud.avatar)+'<div class="lbxp-me-text"><small>'+T('ВАША ПОЗИЦИЯ')+'</small><b>'+esc(selfXP)+'</b><small>'+esc(label)+'</small></div><strong>'+esc(rank)+'</strong>';
}
function crown(){return '<svg class="lbxp-crown" viewBox="0 0 30 24" fill="currentColor" aria-hidden="true"><path d="m3 5 6 7 6-10 6 10 6-7-4 14H7zM7 21h16v2H7z"/></svg>';}
function renderLB(c,items){
 var uid=(window._currentUser||{}).uid||'',h='<section class="lbxp-hero"><div class="lbxp-hero-head"><div><small>'+T('ЛИДЕРЫ · ТОП 3')+'</small><h2>'+T('Лидеры по XP')+'</h2></div><span>'+T('За всё время')+'</span></div>';
 if(items.length>=3){
  h+='<div class="lbxp-podium">';
  [1,0,2].forEach(function(idx){var p=items[idx],cl=idx===0?'gold':idx===1?'silver':'bronze';
   h+='<button type="button" class="lbxp-pod '+cl+(p.id===uid?' me':'')+'" data-lb-profile="'+esc(p.id)+'">'+(idx===0?crown():'')+avatarHTML(p.avatar,'big')+'<span class="lbxp-pn">'+esc(publicText(p.name))+'</span><span class="lbxp-pv">'+fmt(p.xp)+' <small>XP</small></span><span class="lbxp-step">'+(idx+1)+'</span></button>';
  });h+='</div>';
 }else if(items.length){
  h+='<div class="lbxp-few">'+items.map(function(p,i){return '<button type="button" data-lb-profile="'+esc(p.id)+'">'+avatarHTML(p.avatar)+'<b>#'+(i+1)+' · '+esc(publicText(p.name))+'</b><span>'+fmt(p.xp)+' XP</span></button>';}).join('')+'</div>';
 }else h+='<p class="lbxp-wait">'+T('Пока нет синхронизированных участников.')+'</p>';
 h+='</section><div class="lbxp-list-title"><h3>'+T('Участники')+'</h3><span>'+items.length+' / '+LIMIT+'</span></div>';
 if(items.length){
  h+='<div class="lbxp-list">';
  items.forEach(function(p,i){h+='<button type="button" class="lbxp-row'+(p.id===uid?' me':'')+'" data-lb-profile="'+esc(p.id)+'"><span class="lbxp-rk">'+(i+1)+'</span>'+avatarHTML(p.avatar)+'<span class="lbxp-nm">'+esc(publicText(p.name))+(p.id===uid?' <small>· '+T('Вы')+'</small>':'')+'</span><span class="lbxp-vl">'+fmt(p.xp)+' <small>XP</small></span></button>';});
  h+='</div>';
 }
 c.innerHTML=h;ownFooter(items);
}
async function loadLB(){
 var db=window._db,c=document.getElementById('lbContent'),epoch=++loadEpoch;if(!c)return;
 if(!db){c.innerHTML='<div class="lb-msg">'+T('Войдите в аккаунт')+'</div>';ownFooter([]);return;}
 c.innerHTML='<div class="lb-skel"></div><div class="lb-skel"></div><div class="lb-skel"></div>';ownFooter([]);
 try{
  // An offline pending write must never keep the ranking spinner open.
  var syncTimer;
  try{await Promise.race([updLB(true),new Promise(function(resolve){syncTimer=setTimeout(resolve,1500);})]);}finally{clearTimeout(syncTimer);}
  var snap=await db.collection(COL).orderBy('xp','desc').limit(LIMIT).get(),items=[];
  snap.forEach(function(d){var x=d.data();if(!x.hidden&&validXP(x.xp))items.push({id:d.id,name:x.name,avatar:x.avatar,xp:x.xp});});
  if(epoch===loadEpoch&&document.getElementById('lbContent')===c)renderLB(c,items);
 }catch(e){if(epoch===loadEpoch&&document.getElementById('lbContent')===c)c.innerHTML='<div class="lb-msg">'+T('Не удалось загрузить рейтинг XP')+'</div>';}
}
window._lbProfile=function(uid){
 var db=window._db;if(!db)return;
 db.collection(COL).doc(uid).get().then(function(doc){
  if(!doc.exists)return;var d=doc.data(),visible=!d.hidden&&validXP(d.xp);
  var o=document.createElement('div');o.className='lb-modal';o.onclick=function(e){if(e.target===o)o.remove();};
  var score=visible?'<div class="lb-cell"><b>'+fmt(d.xp)+'</b><span>XP</span></div>':'<div class="lb-cell"><span>'+T(d.hidden?'Рейтинг скрыт':'XP ещё не синхронизирован')+'</span></div>';
  o.innerHTML='<div class="lb-card lbxp-profile">'+avatarHTML(d.avatar,'huge')+'<div class="lb-cn">'+esc(publicText(d.name))+'</div><div class="lb-grid">'+score+'</div><button class="lb-close" onclick="this.closest(\'.lb-modal\').remove()">'+T('Закрыть')+'</button></div>';
  document.body.appendChild(o);
 }).catch(function(){});
};
setTimeout(function(){updLB(true);},6000);
})();
