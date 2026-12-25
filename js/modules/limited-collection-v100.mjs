import {LETTERS,WORD,wordFrom,validEngraving,claimLimited,claimRef,configRef,eligibilityRef,counterRef,serialText,isClaim} from './limited-series-v100.mjs';
let state={uid:null,config:null,eligible:false,claim:null,soldOut:false,signs:new Set()},gen=0,dialog=null,dispose=null;
const d=document,root=window;
const registered=()=>{const u=root._auth?.currentUser;return !root.kunDeletingAccount&&u&&!u.isAnonymous&&root._currentUser?.uid===u.uid&&root.__kunEntryReady&&root.__kunEntryUid===u.uid?u:null};
const alive=(uid,g)=>registered()?.uid===uid&&state.uid===uid&&gen===g;
const owned=id=>{try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id)}catch(_){return false}};
const refData=async ref=>{const s=await ref.get({source:'server'});return s.exists?s.data():null};
const make=(tag,cls,str)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(str)e.textContent=str;return e};
function b(text,fn){const el=make('button','',text);el.type='button';el.onclick=fn;return el}
function close(){const old=dialog,clean=dispose;dialog=null;dispose=null;clean?.();if(old?.open)old.close();old?.remove()}
function slot(){return d.getElementById('kl-collection-slot')}
function reset(){gen++;close();state={uid:null,config:null,eligible:false,claim:null,soldOut:false,signs:new Set()};slot()?.remove();d.querySelectorAll('.kl-hidden-mark').forEach(el=>el.remove())}
function storageKey(uid){return 'kun-limited-first-signs:'+uid}
function readSigns(uid){try{const arr=JSON.parse(localStorage.getItem(storageKey(uid))||'[]');return new Set(Array.isArray(arr)?arr.filter(id=>Object.hasOwn(LETTERS,id)&&owned(id)):[])}catch(_){return new Set()}}
function saveSigns(){if(state.uid)try{localStorage.setItem(storageKey(state.uid),JSON.stringify([...state.signs]))}catch(_){}}
function enabled(){return state.config?.enabled===true&&state.config?.artReady===true}
let refreshing=false;
async function refresh(){
 const u=registered();if(!u){reset();return}if(state.uid!==u.uid){reset();state.uid=u.uid;state.signs=readSigns(u.uid)}if(refreshing)return;
 const uid=u.uid,g=gen;refreshing=true;
 try{
  const c=await refData(claimRef(root._db,uid));if(!alive(uid,g))return;state.claim=isClaim(c)?c:null;
  if(!state.claim){const config=await refData(configRef(root._db));if(!alive(uid,g))return;state.config=config;if(enabled()){const [e,count]=await Promise.all([refData(eligibilityRef(root._db,uid)),refData(counterRef(root._db))]);if(!alive(uid,g))return;state.eligible=e?.qualified===true&&e.revision===config.revision;state.soldOut=Number.isInteger(count?.issued)&&count.issued>=10}}
 }catch(_){/* No new rules/backend yet: do not display a demo, grant or fallback ownership. */}finally{refreshing=false;if(alive(uid,g)){renderSlot();scan(d)}else if(registered())queueMicrotask(refresh)}
}
function openDialog(label){close();dialog=make('dialog','kl-dialog');dialog.setAttribute('aria-label',label);const head=make('header','kl-head');head.append(make('strong','',label),b('×',close));dialog.append(head);const current=dialog;current.addEventListener('close',()=>{if(dialog===current){dispose?.();dispose=null;dialog=null}current.remove()},{once:true});d.body.append(current);current.showModal();return current}
function renderSlot(){
 const grid=d.getElementById('collectionGrid');if(!grid)return;let el=slot();
 const show=!!registered()&&(!!state.claim||(enabled()&&state.signs.size===4));
 if(!show){el?.remove();return}if(!el){el=make('section','kl-collection-slot');el.id='kl-collection-slot';grid.before(el)}
 el.replaceChildren();if(state.claim){const title=make('strong','','Золотая серия · № '+serialText(state.claim.serial)+' / 10');const text=make('small','','Твой уникальный экземпляр');const open=b(state.claim.unpacked?'Рассмотреть карточку':'Открыть упаковку',showOwned);el.append(title,text,open)}
 else{el.append(make('strong','','Первая тайна'),make('small','','Найдены все четыре знака'),b('Собери слово',puzzle))}
}
function scan(node){
 if(!enabled()||state.claim||!registered()||!node?.querySelectorAll)return;
 for(const face of [...(node.matches?.('.chest-opening .chest-card')?[node]:[]),...node.querySelectorAll('.chest-opening .chest-card')]){
  const id=face.querySelector('.chest-card-art')?.dataset.card;if(!Object.hasOwn(LETTERS,id)||state.signs.has(id)||!owned(id)||face.querySelector('.kl-hidden-mark'))continue;
  const mark=b(LETTERS[id],()=>{if(!registered()||!owned(id)||state.signs.has(id))return;state.signs.add(id);saveSigns();mark.classList.add('kl-mark-fly');mark.disabled=true;setTimeout(()=>{mark.remove();renderSlot();if(state.signs.size===4&&registered())puzzle()},450)});
  mark.className='kl-hidden-mark';mark.lang='ar';mark.setAttribute('aria-label','Скрытый знак');mark.addEventListener('pointerdown',e=>e.stopPropagation());mark.addEventListener('click',e=>e.stopPropagation());face.append(mark);
 }
}
function puzzle(){
 if(!enabled()||state.signs.size!==4||!registered())return;const el=openDialog('Первая тайна'),body=make('section','kl-puzzle');el.append(body);
 body.append(make('h2','','Собери слово'),make('p','','Расставь четыре найденные буквы справа налево.'));
 const slots=make('div','kl-letter-slots'),available=make('div','kl-letter-bank'),message=make('p','kl-status','');slots.dir='rtl';available.dir='rtl';message.setAttribute('role','status');
 const letters=[...state.signs].map(id=>({id,letter:LETTERS[id]})),chosen=[];
 const check=b('Проверить',async()=>{
  if(chosen.length!==4||!registered()||check.disabled)return;if(wordFrom(chosen.map(x=>x.letter))!==WORD){message.textContent='Порядок неверный. Попробуй ещё раз.';return}
  if(!state.eligible){message.textContent='Слово верное: اقْرَأْ. Для получения необходимо завершить обычную коллекцию.';return}
  if(state.soldOut){message.textContent='Все десять экземпляров уже нашли владельцев.';return}
  check.disabled=true;message.textContent='Подтверждаем уникальный номер…';const uid=state.uid,g=gen;
  try{const receipt=await claimLimited({db:root._db,uid,word:WORD,timestamp:()=>root.firebase.firestore.FieldValue.serverTimestamp(),alive:()=>alive(uid,g)});if(!alive(uid,g))return;state.claim=receipt;renderSlot();if(el.isConnected&&el.open)showOwned()}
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
root.kunLimitedCollection=Object.freeze({renderSlot,refresh});
const init=()=>{new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)scan(n)}).observe(d.body,{childList:true,subtree:true});root._auth?.onAuthStateChanged(()=>{reset();refresh()});root.addEventListener('kun:entry-ready',refresh);root.addEventListener('online',refresh);root.addEventListener('pagehide',reset);refresh()};
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
