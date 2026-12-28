import {founderClaimRef,isFounderClaim,founderNumber,mountFounderInline} from './founder-inline-v117.mjs?rev=131';
import {LETTERS,WORD,wordFrom,validEngraving,claimRef,configRef,eligibilityRef,counterRef,serialText,isClaim} from './limited-series-v100.mjs';
import {nrClaimRef,nrCount,nrSerial,isNrClaim} from './limited-nur-v101.mjs?rev=122';
let nrInline=null,founderInline=null,ownedRenderKey=null;
function disposeFounderInline(){const old=founderInline;founderInline=null;old?.stop?.();ownedRenderKey=null;}
function disposeNrInline(){const old=nrInline;nrInline=null;old?.stop?.();}
let state={uid:null,config:null,eligible:false,claim:null,nrClaim:null,founderClaim:null,nrConfig:null,nrIssued:null,soldOut:false,signs:new Set()},gen=0,dialog=null,dispose=null;
const d=document,root=window;
const managedMode=()=>root.kunManagedPrivateReadMode?.();
const claimAllowed=()=>!managedMode()||root.kunManagedLimitedClaimsEnabled?.()===true;
const nrAllowed=()=>root.kunNrClaimsAllowed?.()===true;
const registered=()=>{const u=root._auth?.currentUser;return !root.kunDeletingAccount&&u&&!u.isAnonymous&&root._currentUser?.uid===u.uid&&((root.__kunEntryReady&&root.__kunEntryUid===u.uid)||['fixture','production'].includes(managedMode()))?u:null};
const alive=(uid,g)=>registered()?.uid===uid&&state.uid===uid&&gen===g;
const owned=id=>{try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id)}catch(_){return false}};
const refData=async ref=>{const s=await ref.get({source:'server'});return s.exists?s.data():null};
const make=(tag,cls,str)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(str)e.textContent=str;return e};
function b(text,fn){const el=make('button','',text);el.type='button';el.onclick=fn;return el}
function close(){const old=dialog,clean=dispose;dialog=null;dispose=null;clean?.();if(old?.open)old.close();old?.remove()}
function slot(){return d.getElementById('kl-collection-slot')}
function reset(){gen++;close();disposeNrInline();disposeFounderInline();state={uid:null,config:null,eligible:false,claim:null,nrClaim:null,founderClaim:null,nrConfig:null,nrIssued:null,soldOut:false,signs:new Set()};slot()?.remove();d.querySelectorAll('.kl-hidden-mark').forEach(el=>el.remove());renderSlot()}
function puzzleApi(){const api=root.kunGoldPuzzleApi;return api&&typeof api.progress==='function'&&typeof api.inspectCard==='function'?api:null}
function canonicalSigns(raw){return new Set(Array.isArray(raw)?raw.filter(letter=>LETTERS.includes(letter)):[])}
function enabled(){return claimAllowed()&&state.config?.enabled===true&&state.config?.artReady===true&&!!puzzleApi()}
const inspectedFaces=new WeakSet();
let refreshing=false;
async function refresh(){
 const u=registered();if(!u){reset();return}if(state.uid!==u.uid){reset();state.uid=u.uid}if(refreshing)return;
 const uid=u.uid,g=gen;refreshing=true;
 try{
  const [gold,nur,founder]=await Promise.allSettled([refData(claimRef(root._db,uid)),refData(nrClaimRef(root._db,uid)),refData(founderClaimRef(root._db,uid))]);if(!alive(uid,g))return;
  const c=gold.status==='fulfilled'?gold.value:null,n=nur.status==='fulfilled'?nur.value:null;state.claim=isClaim(c)?c:null;state.nrClaim=isNrClaim(n)?n:null;state.founderClaim=founder.status==='fulfilled'&&isFounderClaim(founder.value,uid)?founder.value:null;
  const nrConfigRef=root._db.collection('kun_limited_nr_config_v1').doc('second'),nrCounterRef=root._db.collection('kun_limited_nr_counter_v1').doc('second');
  const [nc,ni]=await Promise.allSettled([refData(nrConfigRef),refData(nrCounterRef)]);if(!alive(uid,g))return;
  state.nrConfig=nc.status==='fulfilled'?nc.value:null;state.nrIssued=ni.status==='fulfilled'&&Number.isInteger(ni.value?.issued)&&ni.value.issued>=0&&ni.value.issued<=10?ni.value.issued:null;
  if(!state.claim){const config=await refData(configRef(root._db));if(!alive(uid,g))return;state.config=config;if(enabled()){const [e,count,progress]=await Promise.all([refData(eligibilityRef(root._db,uid)),refData(counterRef(root._db)),puzzleApi().progress()]);if(!alive(uid,g))return;state.eligible=progress?.eligible===true||(e?.qualified===true&&e.revision===config.revision);state.soldOut=Number.isInteger(count?.issued)&&count.issued>=10;state.signs=canonicalSigns(progress?.letters)}}
 }catch(_){/* No new rules/backend yet: do not display a demo, grant or fallback ownership. */}finally{refreshing=false;if(alive(uid,g)){renderSlot();scan(d)}else if(registered())queueMicrotask(refresh)}
}
function openDialog(label){close();dialog=make('dialog','kl-dialog');dialog.setAttribute('aria-label',label);const head=make('header','kl-head');head.append(make('strong','',label),b('×',close));dialog.append(head);const current=dialog;current.addEventListener('close',()=>{if(dialog===current){dispose?.();dispose=null;dialog=null}current.remove()},{once:true});d.body.append(current);current.showModal();return current}
function renderSeriesCabinet(grid){
 grid.classList.add('kl-series-mode');
 const current=registered()?.uid===state.uid;
 const gold=current&&isClaim(state.claim)?state.claim:null,nur=current&&isNrClaim(state.nrClaim)?state.nrClaim:null;
 const heading=make('header','kl-series-heading');heading.append(make('small','','KUNMUSLIMAN · COLLECTION'),make('h2','','Лимитированные'),make('p','',current&&isFounderClaim(state.founderClaim,state.uid)?'Три серии. По 10 уникальных экземпляров.':'Две серии. По 10 уникальных экземпляров.'));
 const shelf=make('div','kl-series-shelf');
 const definitions=[
  {kind:'gold',name:'Золотая серия',edition:'ПЕРВАЯ СЕРИЯ · GOLD',mark:'اقرأ',receipt:gold,serial:gold?serialText(gold.serial)+' / 10':'',browse:showOwned},
  {kind:'nur',name:'Свет веры',edition:'ВТОРАЯ СЕРИЯ · ЖЕМЧУГ',mark:'نور',receipt:nur,serial:nur?nrCount(nur.serial):'',browse:showNurOwned}
 ];
 if(current&&isFounderClaim(state.founderClaim,state.uid))definitions.push({kind:'founder',name:'У истоков KunMusliman',edition:'ИМЕННАЯ КОЛЛЕКЦИЯ',mark:'✧',receipt:{...state.founderClaim,unpacked:true},serial:founderNumber(state.founderClaim.serial),browse:goOwnedCategory});
 for(const item of definitions){
  const article=make('article','kl-series-card kl-series-'+item.kind+(item.receipt?' kl-series-owned':' kl-series-locked'));
  article.setAttribute('aria-label',item.name+(item.receipt?' — получена':' — пока закрыта'));
  const cabinet=make('div','kl-cabinet'),visual=make('div','kl-cabinet-cover'),ring=make('div','kl-cabinet-ring'),glass=make('div','kl-cabinet-glass');
  cabinet.setAttribute('aria-hidden','true');
  visual.append(make('small','','KUNMUSLIMAN'),ring,make('span','kl-cabinet-mark',item.mark),make('strong','',item.kind==='gold'?'GOLD EDITION':item.kind==='founder'?'У ИСТОКОВ':'СВЕТ ВЕРЫ'),make('small','','LIMITED · 10'));
  // This is a reduced, frosted center-only display preview, not any awarded or protected original.
  const preview=make('img','kl-cabinet-preview');preview.alt='';preview.draggable=false;preview.onload=()=>visual.classList.add('kl-preview-loaded');
  if(item.kind!=='founder'){preview.src='images/limited-preview/'+item.kind+'-display.webp?rev=101';visual.append(preview);}
  cabinet.append(visual,glass);
  if(!item.receipt){const lock=make('span','kl-cabinet-lock');lock.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 118 0v3M12 14v3"/></svg>';cabinet.append(lock)}
  article.append(cabinet,make('small','kl-series-edition',item.edition),make('h3','',item.name));
  if(item.receipt){
   article.append(make('p','kl-series-status','№ '+item.serial),b(item.receipt.unpacked?'К карточке':'Открыть упаковку',item.receipt.unpacked?goOwnedCategory:item.browse));
  }else if(item.kind==='gold'&&current&&enabled()&&state.signs.size===4){
   article.append(make('p','kl-series-status','Найдены все четыре знака'),b('Собери слово',puzzle));
  }else{
   article.append(make('p','kl-series-status',item.kind==='nur'?(current&&nrAllowed()&&state.nrConfig?.enabled===true&&state.nrConfig?.artReady===true?(state.nrIssued===10?'Все экземпляры получены':'Экземпляр пока не получен'):'Получение пока закрыто'):'Получение пока закрыто'));
  }
  if(item.kind==='nur'&&current&&nrAllowed()&&state.nrConfig?.enabled===true&&state.nrConfig?.artReady===true&&state.nrIssued!==null)article.append(make('small','kl-series-edition','Выдано '+state.nrIssued+' из 10'));
  shelf.append(article);
 }
 grid.replaceChildren(heading,shelf,make('p','kl-cabinet-note','Личная карточка, номер и гравировка доступны только после подтверждённого получения.'));
}
function ownedCount(){if(registered()?.uid!==state.uid)return 0;return Number(isClaim(state.claim)&&state.claim.unpacked===true)+Number(isNrClaim(state.nrClaim)&&state.nrClaim.unpacked===true)+Number(isFounderClaim(state.founderClaim,state.uid))}
function goOwnedCategory(){
 const cat=d.querySelector('.collection-tab[data-collection="limited-owned"]');const open=d.querySelector('.collection-ownership-tab[data-ownership="open"]');
 if(!cat)return false;if(open&&!open.classList.contains('active'))open.click();cat.click();return true;
}
function renderOwnedShelf(grid){
 grid.classList.add('kl-series-mode');const current=registered()?.uid===state.uid,u=state.uid,g=gen;
 const c=current&&isNrClaim(state.nrClaim)&&state.nrClaim.unpacked?state.nrClaim:null;
 const key=c?u+'|'+c.serial+'|'+c.engraving:null;
 const f=current&&isFounderClaim(state.founderClaim,u)?state.founderClaim:null;const nextKey=JSON.stringify([u,key,f?.serial,f?.revision,state.claim?.serial,state.claim?.unpacked]);
 if(ownedRenderKey===nextKey&&grid.querySelector('.kl-owned-shelf'))return;
 disposeNrInline();disposeFounderInline();ownedRenderKey=nextKey;
 const heading=make('header','kl-series-heading kl-owned-heading');heading.append(make('small','','KUNMUSLIMAN · COLLECTION'),make('h2','','Мои лимитированные карточки'));
 const shelf=make('div','kl-owned-shelf');
 if(c){const card=make('article','kl-owned-card kl-inline-card kl-nr-owned-card'),host=make('div','kl-owned-live');card.setAttribute('aria-label','Свет веры · № '+nrCount(c.serial));host.append(make('small','kl-status','Готовим твою 3D-карточку…'));card.append(host,make('strong','','Свет веры'),make('span','','№ '+nrCount(c.serial)));shelf.append(card);
  if(!c.engraving){const engrave=b('Гравировка',()=>{if(!alive(u,g)||state.nrClaim?.engraving||card.querySelector('.kl-engrave'))return;const box=make('div','kl-engrave'),input=make('input'),status=make('p','kl-status');input.placeholder='Имя или ник';input.maxLength=24;const ok=b('Подтвердить навсегда',async()=>{const name=input.value.trim();if(ok.disabled||!validEngraving(name)||!alive(u,g))return;ok.disabled=true;try{await nrClaimRef(root._db,u).update({engraving:name});if(!alive(u,g))return;state.nrClaim={...state.nrClaim,engraving:name};renderSlot()}catch(_){if(alive(u,g)){status.textContent='Не удалось сохранить имя.';ok.disabled=false}}});ok.disabled=true;input.addEventListener('input',()=>ok.disabled=!validEngraving(input.value.trim()));box.append(input,ok,b('Позже',()=>box.remove()),status);card.append(box);input.focus()});card.append(engrave)}
  const session={key,host,stop:null};nrInline=session;
  import('./limited-nur-view-v101.mjs?rev=122').then(m=>{if(nrInline!==session||!alive(u,g)||!host.isConnected)return;session.stop=m.mountNurInline({host,db:root._db,claim:c,alive:()=>nrInline===session&&alive(u,g)&&host.isConnected&&state.nrClaim?.serial===c.serial})}).catch(()=>{if(nrInline===session&&alive(u,g)&&host.isConnected)host.replaceChildren(make('small','kl-status','Карточка сохранена. 3D пока недоступно.'))});
 }
 if(f){const card=make('article','kl-owned-card kl-inline-card kl-founder-owned-card'),host=make('div','kl-owned-live');card.setAttribute('aria-label','У истоков KunMusliman · № '+founderNumber(f.serial));card.append(host,make('strong','','У истоков KunMusliman'),make('span','','№ '+founderNumber(f.serial)));shelf.append(card);const session={host,stop:null};founderInline=session;queueMicrotask(()=>{if(founderInline===session&&host.isConnected&&alive(u,g))session.stop=mountFounderInline({host,db:root._db,claim:f,uid:u,alive:()=>founderInline===session&&alive(u,g)&&host.isConnected&&state.founderClaim?.revision===f.revision});});}
 if(current&&isClaim(state.claim)&&state.claim.unpacked){const c=state.claim,card=b('',showOwned);card.className='kl-owned-card';card.append(make('strong','','Золотая серия'),make('span','','№ '+serialText(c.serial)+' / 10'));shelf.append(card);}
 if(!shelf.children.length)shelf.append(make('p','collection-empty-state','Пока нет вскрытых лимитированных карточек.'));
 grid.replaceChildren(heading,shelf);
}
function renderSlot(){
 const grid=d.getElementById('collectionGrid');if(!grid)return;slot()?.remove();
 const cnt=d.querySelector('[data-cnt="limited-owned"]');if(cnt)cnt.textContent=String(ownedCount());
 const inLimited=d.querySelector('.collection-ownership-tab.active')?.dataset.ownership==='limited';
 const inOwned=d.querySelector('.collection-tab.active')?.dataset.collection==='limited-owned';
 if(inLimited){disposeNrInline();disposeFounderInline();renderSeriesCabinet(grid)}else if(inOwned){renderOwnedShelf(grid)}else{disposeNrInline();disposeFounderInline();grid.classList.remove('kl-series-mode');}
}
function scan(node){
 const api=puzzleApi();if(!enabled()||state.claim||!registered()||!node?.querySelectorAll||!api)return;
 for(const face of [...(node.matches?.('.chest-opening .chest-card')?[node]:[]),...node.querySelectorAll('.chest-opening .chest-card')]){
  const id=face.querySelector('.chest-card-art')?.dataset.card;if(!id||!owned(id)||inspectedFaces.has(face))continue;
  inspectedFaces.add(face);const uid=state.uid,g=gen;
  Promise.resolve(api.inspectCard(id,false)).then(info=>{
   if(!alive(uid,g)||!face.isConnected||!enabled()||!info||!LETTERS.includes(info.letter)||info.found===true||state.signs.has(info.letter)||!owned(id))return;
   const mark=b(info.letter,async()=>{if(!alive(uid,g)||!enabled()||!owned(id)||mark.disabled)return;mark.disabled=true;
    try{const answer=await api.inspectCard(id,true);if(!alive(uid,g)||answer?.found!==true||answer?.letter!==info.letter){mark.disabled=false;return}
     state.eligible=answer.eligible===true;state.signs.add(answer.letter);mark.classList.add('kl-mark-fly');setTimeout(()=>{if(!alive(uid,g))return;mark.remove();renderSlot();if(state.signs.size===4)puzzle()},450)
    }catch(_){mark.disabled=false}
   });
   mark.className='kl-hidden-mark';mark.lang='ar';mark.setAttribute('aria-label','Скрытый знак');mark.addEventListener('pointerdown',e=>e.stopPropagation());mark.addEventListener('click',e=>e.stopPropagation());face.append(mark);
  }).catch(()=>inspectedFaces.delete(face));
 }
}
function puzzle(){
 if(!enabled()||state.signs.size!==4||!registered())return;const el=openDialog('Первая тайна'),body=make('section','kl-puzzle');el.append(body);
 body.append(make('h2','','Собери слово'),make('p','','Расставь четыре найденные буквы справа налево.'));
 const slots=make('div','kl-letter-slots'),available=make('div','kl-letter-bank'),message=make('p','kl-status','');slots.dir='rtl';available.dir='rtl';message.setAttribute('role','status');
 const letters=[...state.signs].map(letter=>({letter})),chosen=[];
 const check=b('Проверить',async()=>{
  if(chosen.length!==4||!registered()||check.disabled)return;if(wordFrom(chosen.map(x=>x.letter))!==WORD){message.textContent='Порядок неверный. Попробуй ещё раз.';return}
  if(!state.eligible){message.textContent='Слово верное: اقْرَأْ. Для получения необходимо завершить обычную коллекцию.';return}
  if(state.soldOut){message.textContent='Все десять экземпляров уже нашли владельцев.';return}
  check.disabled=true;message.textContent='Подтверждаем уникальный номер…';const uid=state.uid,g=gen;
  try{const api=puzzleApi();if(typeof api?.claim!=='function')throw Error('not-open');const assigned=await api.claim(WORD);if(!alive(uid,g))return;const receipt=await refData(claimRef(root._db,uid));if(!alive(uid,g)||!isClaim(receipt)||receipt.serial!==assigned.serial)throw Error('invalid-claim');state.claim=receipt;renderSlot();if(el.isConnected&&el.open)showOwned()}
  catch(e){if(!alive(uid,g))return;message.textContent=e.message==='sold-out'?'Все десять экземпляров уже получены.':e.message==='not-qualified'?'Требуется полная подтверждённая коллекция.':'Не удалось проверить выдачу. Повтори позже.';check.disabled=false}
 });
 function paint(){slots.replaceChildren();available.replaceChildren();for(let i=0;i<4;i++){const item=chosen[i],btn=b(item?.letter||'·',()=>{if(item){chosen.splice(i,1);paint()}});btn.disabled=!item;slots.append(btn)}for(const it of letters){const btn=b(it.letter,()=>{chosen.push(it);paint()});btn.hidden=chosen.includes(it);available.append(btn)}check.disabled=chosen.length!==4}
 body.append(slots,available,check,b('Очистить',()=>{chosen.length=0;message.textContent='';paint()}),message);paint();
}
async function showOwned(){
 const u=registered(),c=state.claim;if(!u||!isClaim(c))return;const uid=u.uid,g=gen,el=openDialog('Gold Edition');const loading=make('p','kl-status','Загрузка…');el.append(loading);
 try{const {showGoldView}=await import('./limited-gold-view-v100.mjs');if(!alive(uid,g)||!el.isConnected||!el.open)return;loading.remove();dispose=showGoldView({dialog:el,db:root._db,claim:c,alive:()=>alive(uid,g),validateName:validEngraving,onUnpack:async()=>{if(!alive(uid,g))throw Error('account');await claimRef(root._db,uid).update({unpacked:true});if(!alive(uid,g))throw Error('account');state.claim={...state.claim,unpacked:true};renderSlot()},onEngrave:async name=>{if(!alive(uid,g)||!validEngraving(name))throw Error('account');await claimRef(root._db,uid).update({engraving:name});if(!alive(uid,g))throw Error('account');state.claim={...state.claim,engraving:name};renderSlot()}})}
 catch(_){if(el.isConnected)loading.textContent='Не удалось открыть карточку. Номер сохранён.'}
}
async function showNurOwned(){
 const u=registered(),c=state.nrClaim;if(!u||!isNrClaim(c))return false;const uid=u.uid,g=gen;if(!alive(uid,g))return false;if(c.unpacked)return goOwnedCategory();
 const el=openDialog('Свет веры · Жемчуг');const loading=make('p','kl-status','Загрузка…');el.append(loading);
 try{
  const {showNurView}=await import('./limited-nur-view-v101.mjs?rev=122');if(!alive(uid,g)||!el.isConnected||!el.open)return false;loading.remove();
  dispose=showNurView({dialog:el,db:root._db,claim:c,alive:()=>alive(uid,g),validateName:validEngraving,onOpened:()=>{if(!alive(uid,g))return;close();goOwnedCategory()},
   onUnpack:async()=>{if(!alive(uid,g))throw Error('account');await nrClaimRef(root._db,uid).update({unpacked:true});if(!alive(uid,g))throw Error('account');state.nrClaim={...state.nrClaim,unpacked:true};renderSlot()},
   onEngrave:async name=>{if(!alive(uid,g)||!validEngraving(name))throw Error('account');await nrClaimRef(root._db,uid).update({engraving:name});if(!alive(uid,g))throw Error('account');state.nrClaim={...state.nrClaim,engraving:name};renderSlot()}});return true;
 }catch(_){if(el.isConnected)loading.textContent='Не удалось открыть карточку. Номер сохранён.';return false}
}
async function openConfirmedNur(expectedSerial){
 const u=registered();if(!u||!Number.isInteger(expectedSerial)||expectedSerial<1||expectedSerial>10)return false;
 if(state.uid!==u.uid){reset();state.uid=u.uid;}const uid=u.uid,g=gen;
 try{const receipt=await refData(nrClaimRef(root._db,uid));if(!alive(uid,g)||!isNrClaim(receipt)||receipt.serial!==expectedSerial)return false;state.nrClaim=receipt;renderSlot();if(receipt.unpacked){goOwnedCategory();return true;}return await showNurOwned();}catch(_){return false;}
}
root.kunLimitedCollection=Object.freeze({renderSlot,refresh,openConfirmedNur,ownedCount});
const init=()=>{new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)scan(n)}).observe(d.body,{childList:true,subtree:true});root._auth?.onAuthStateChanged(()=>{reset();refresh()});root.addEventListener('kun:entry-ready',refresh);root.addEventListener('kun:managed-read-ready',refresh);root.addEventListener('kun:managed-read-closed',reset);root.addEventListener('online',refresh);root.addEventListener('pagehide',reset);refresh()};
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
