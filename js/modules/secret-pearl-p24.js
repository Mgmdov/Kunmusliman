/* Private visual replacement of the existing p24 card only. No issuance, profile writes or new catalog ID. */
(function(root){
'use strict';
const d=root.document,src=d?.currentScript?.src;
const prefixFor=mode=>(mode==='fixture'?'http://127.0.0.1:8183/v1/projects/demo-kun-wallet-v3':'https://firestore.googleapis.com/v1/projects/muslim-tracker-2d567')+'/databases/(default)/documents/kun_secret_art_v1/p24/pearl/';
const VERSION='p24-pearl-v1',PART_BYTES=480000,MAX_MODEL=16000000,MAX_IMAGE=1500000;
const types={front:'image/webp',back:'image/webp',model:'model/gltf-binary'};
let current=null,modelModule=null,pool=null,inline=null,glAvailable;
const owns=()=>{try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has('p24')}catch(_){return false}};
function readMode(u=root._currentUser){if(!u||root.kunDeletingAccount||root._auth?.currentUser?.uid!==u.uid)return null;if(root.__kunEntryReady&&root.__kunEntryUid===u.uid)return 'legacy';const mode=root.kunManagedPrivateReadMode?.();return ['fixture','production'].includes(mode)?mode:null;}
function user(){const u=root._currentUser;return readMode(u)&&owns()?u:null}
const valid=(s)=>!!s&&!s.dead&&!s.controller.signal.aborted&&user()?.uid===s.uid&&readMode()===s.mode;
function live(s){return current===s&&valid(s)&&s.overlay.isConnected&&!s.overlay.classList.contains('closing')}
function assertLive(s,alive){if(!valid(s)||!alive())throw Error('account')}
function int(v){const x=Number(v?.integerValue);return Number.isSafeInteger(x)?x:-1}
function validSpec(fields,key){
 const x=fields?.files?.mapValue?.fields?.[key]?.mapValue?.fields;
 const bytes=int(x?.bytes),parts=int(x?.parts),sha=x?.sha256?.stringValue,limit=key==='model'?MAX_MODEL:MAX_IMAGE;
 if(!Number.isInteger(bytes)||bytes<16||bytes>limit||parts!==Math.ceil(bytes/PART_BYTES)||typeof sha!=='string'||!(/^[a-f0-9]{64}$/).test(sha))throw Error('manifest');
 return {bytes,parts,sha};
}
function bytes(s,max){
 if(typeof s!=='string'||s.length>Math.ceil(max/3)*4||!s.length)throw Error('chunk');
 const raw=atob(s),x=Uint8Array.from(raw,c=>c.charCodeAt(0));
 if(x.length!==max)throw Error('chunk');
 return x;
}
function magic(key,data){
 const b=new DataView(data.buffer,data.byteOffset,data.byteLength);
 if(key==='model')return b.getUint32(0,true)===0x46546c67&&b.getUint32(4,true)===2&&b.getUint32(8,true)===data.length;
 return b.getUint32(0,false)===0x52494646&&b.getUint32(8,false)===0x57454250&&b.getUint32(4,true)+8===data.length;
}
async function document(s,part,alive){
 assertLive(s,alive);const token=await s.user.getIdToken();assertLive(s,alive);
 const ctl=new AbortController(),abort=()=>ctl.abort();s.controller.signal.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,10000);
 try{
  const res=await fetch(prefixFor(s.mode)+part,{method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal});assertLive(s,alive);
  if(!res.ok)throw Error('unavailable');const j=await res.json();assertLive(s,alive);if(ctl.signal.aborted)throw Error('timeout');return j?.fields;
 }finally{clearTimeout(timer);s.controller.signal.removeEventListener('abort',abort)}
}
async function manifest(s,alive){
 const fields=await document(s,'manifest',alive);
 if(fields?.version?.stringValue!==VERSION)throw Error('manifest');
 return Object.fromEntries(Object.keys(types).map(key=>[key,validSpec(fields,key)]));
}
async function asset(s,key,spec,alive){
 if(!Object.hasOwn(types,key)||!spec)throw Error('manifest');
 assertLive(s,alive);const out=new Uint8Array(spec.bytes);let offset=0;
 for(let base=0;base<spec.parts;base+=3){
  const n=Math.min(3,spec.parts-base);
  const fields=await Promise.all(Array.from({length:n},(_,i)=>document(s,key+'-'+String(base+i).padStart(3,'0'),alive)));
  for(const field of fields){assertLive(s,alive);const len=Math.min(PART_BYTES,spec.bytes-offset);const data=bytes(field?.data?.bytesValue,len);out.set(data,offset);offset+=data.length}
 }
 if(offset!==out.length||!magic(key,out))throw Error('integrity');
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',out))].map(x=>x.toString(16).padStart(2,'0')).join('');assertLive(s,alive);
 if(hash!==spec.sha)throw Error('integrity');
 return new Blob([out],{type:types[key]});
}
/* One in-memory, account-scoped asset pool. Server rules still authorize each exact GET.
 * Share verified bytes between prefetch, active collection slide and detail, never persistent storage. */
function clearPool(){
 const old=pool;pool=null;if(!old)return;
 old.dead=true;old.controller.abort();clearTimeout(old.timer);old.assets.clear();old.manifest=null;
}
function scopePool(){
 const u=user();if(!u){clearPool();return null}
 if(pool&&!valid(pool))clearPool();
 if(!pool){
  const s={uid:u.uid,user:u,mode:readMode(u),controller:new AbortController(),assets:new Map(),manifest:null,dead:false,timer:null};
  pool=s;
  if(d?.body){const tick=()=>{if(pool!==s)return;if(!valid(s)){clearPool();return}s.timer=setTimeout(tick,1000)};s.timer=setTimeout(tick,1000)}
 }
 return pool;
}
async function loadPrivate(key){
 if(!Object.hasOwn(types,key))throw Error('asset');
 const s=scopePool();if(!s)throw Error('account');
 const alive=()=>pool===s&&valid(s);
 if(!s.manifest){
  s.manifest=manifest(s,alive).catch(e=>{s.manifest=null;throw e});
 }
 if(!s.assets.has(key)){
  const task=(async()=>{const m=await s.manifest;assertLive(s,alive);return await asset(s,key,m[key],alive)})().catch(e=>{if(s.assets.get(key)===task)s.assets.delete(key);throw e});
  s.assets.set(key,task);
 }
 const result=await s.assets.get(key);assertLive(s,alive);return result;
}
function viewerReady(){
 if(!src)throw Error('module');
 if(!modelModule)modelModule=import(new URL('../vendor/chest-model-viewer-v98/model-viewer.min.js',src).href).catch(e=>{modelModule=null;throw e});
 return modelModule.then(()=>customElements.whenDefined('model-viewer'));
}
function webglReady(){return glAvailable??=(webgl())}
function prefetch(){
 if(!user()||!src||!webglReady())return;
 const s=scopePool();if(!s||s.prefetchStarted)return;s.prefetchStarted=true;
 // Module and binary download in parallel; no image request blocks the 3D model.
 viewerReady().catch(()=>{});loadPrivate('model').catch(()=>{});
}
const create=(name,cls='',str='')=>{const el=d.createElement(name);if(cls)el.className=cls;if(str)el.textContent=str;return el};
function btn(label,fn){const b=create('button','kp-view-btn',label);b.type='button';b.dataset.kunHaptic='selection';b.addEventListener('click',fn);return b}
function urlFor(s,blob){const url=URL.createObjectURL(blob);s.urls.add(url);return url}
function clear(s,discard=false){if(!s||current!==s)return;current=null;s.dead=true;s.nrMedallion?.dispose();s.controller.abort();s.observer?.disconnect();clearTimeout(s.timer);clearTimeout(s.loadTimer);if(s.model){s.model.removeAttribute('src');s.model.remove();s.model=null}for(const url of s.urls)URL.revokeObjectURL(url);s.urls.clear();s.stage.replaceChildren();s.stage.remove();s.controls.remove();s.status.remove();if(discard){s.overlay.remove();return}if(s.overlay.isConnected){s.face.hidden=false;s.wrapper.classList.remove('kp-wrapper');s.overlay.classList.remove('kp-detail')}if(!discard&&user())setTimeout(()=>root.kunCollectionCarousel?.refreshActive?.(),20)}
function check(s){if(live(s))return true;if(current===s)clear(s,true);return false}
function orient(s,yaw,pitch=0){
 if(!check(s))return;s.yaw=yaw;s.pitch=pitch;const norm=((yaw%360)+360)%360,angle=Math.min(norm,360-norm);
 s.piece.style.transform='rotateX('+pitch+'deg) rotateY('+yaw+'deg)';
 s.stage.dataset.side=angle<45?'front':angle>135?'back':'edge';
 if(s.model?.loaded)s.model.cameraOrbit=(-yaw)+'deg '+Math.max(4,Math.min(176,90+pitch))+'deg auto';
}
function fallback(s){if(!check(s))return;s.nrMedallion?.dispose();s.nrMedallion=null;clearTimeout(s.loadTimer);if(s.model){s.model.removeAttribute('src');s.model.remove();s.model=null}for(const u of s.urls)URL.revokeObjectURL(u);s.urls.clear();s.stage.classList.remove('kp-model-ready')}
function webgl(){try{const c=d.createElement('canvas'),gl=c.getContext('webgl2');if(!gl)return false;gl.getExtension('WEBGL_lose_context')?.loseContext();return true}catch(_){return false}}
function modelFor(cls,alt,yaw=0,pitch=0){
 const model=create('model-viewer',cls);
 model.setAttribute('camera-controls','');model.setAttribute('interaction-prompt','none');
 model.setAttribute('environment-image','neutral');model.setAttribute('exposure','1.1');
 model.setAttribute('disable-pan','');model.setAttribute('loading','eager');
 model.setAttribute('camera-orbit',(-yaw)+'deg '+Math.max(4,Math.min(176,90+pitch))+'deg auto');
 model.setAttribute('alt',alt);return model;
}
async function renderFallback(s){
 try{
  const [front,back]=await Promise.all([loadPrivate('front'),loadPrivate('back')]);if(!check(s))return;
  const show=blob=>{const im=create('img','kp-face');im.alt='';im.draggable=false;im.src=urlFor(s,blob);return im};
  const f=show(front),b=show(back);f.classList.add('kp-front');b.classList.add('kp-back');s.piece.append(f,b);
  await Promise.all([f.decode?.(),b.decode?.()]);if(!check(s))return;if(!f.naturalWidth||!b.naturalWidth)throw Error('image');
  s.face.hidden=true;s.stage.hidden=false;s.controls.hidden=false;s.status.textContent='Перламутровое оформление · вращай пальцем';orient(s,0);s.nrMedallion=root.kunNrP24Medallion?.mount({stage:s.stage,piece:s.piece,controls:s.controls,alive:()=>live(s),signal:s.controller.signal,turn:()=>orient(s,180)})||null;
 }catch(_){if(check(s)){s.face.hidden=false;s.stage.hidden=true;s.controls.hidden=true;s.status.textContent='Новый 3D-вид пока недоступен. Твоя карточка сохранена.'}}
}
async function render(s){
 if(!src||!webglReady()){await renderFallback(s);return}
 // Prefer the actual GLB first, rather than showing a picture and transforming it later.
 s.face.hidden=true;s.stage.hidden=false;
 try{
  const [glb]=await Promise.all([loadPrivate('model'),viewerReady()]);if(!check(s))return;
  const model=modelFor('kp-model','Мухаммад ﷺ — Печать пророков, трёхмерная карточка',s.yaw,s.pitch);s.model=model;s.stage.append(model);
  model.addEventListener('load',()=>{if(s.model===model&&check(s)){clearTimeout(s.loadTimer);s.stage.classList.add('kp-model-ready');s.controls.hidden=false;s.status.textContent='Вращай и приближай карточку пальцами.';s.nrMedallion=root.kunNrP24Medallion?.mount({stage:s.stage,piece:s.piece,model:s.model,controls:s.controls,alive:()=>live(s),signal:s.controller.signal,turn:()=>orient(s,180)})||null;}},{once:true,signal:s.controller.signal});
  model.addEventListener('error',()=>{if(s.model===model&&check(s)){fallback(s);renderFallback(s)}},{once:true,signal:s.controller.signal});
  model.src=urlFor(s,glb);s.loadTimer=setTimeout(()=>{if(s.model===model&&check(s)&&!model.loaded){fallback(s);renderFallback(s)}},20000);
 }catch(_){if(check(s)){fallback(s);await renderFallback(s)}}
}
/* At most one interactive GLB in the collection, only the active owned P24.
 * While loading use a neutral status instead of replacing a picture before the eyes.
 * Inside the model Swiper must not interpret touch as flipping to a different card. */
function inlineAlive(s){return inline===s&&valid(s)&&s.slide.isConnected&&s.stage.isConnected&&s.active()&&!!s.slide.closest('#module-collection.active')}
function stopInline(){
 const s=inline;if(!s)return;inline=null;s.dead=true;s.nrMedallion?.dispose();s.controller.abort();
 clearTimeout(s.timer);clearTimeout(s.loadTimer);s.observer?.disconnect();
 if(s.model){s.model.removeAttribute('src');s.model.remove();s.model=null}
 for(const u of s.urls)URL.revokeObjectURL(u);s.urls.clear();
 s.stage.remove();if(s.face.isConnected){const authorized=!!user()&&user().uid===s.uid;s.face.hidden=!authorized;s.face.tabIndex=authorized&&s.active()?0:-1}
}
function checkInline(s){if(inlineAlive(s))return true;if(inline===s)stopInline();return false}
function inlineError(s){
 if(!checkInline(s))return;s.nrMedallion?.dispose();s.nrMedallion=null;clearTimeout(s.loadTimer);
 if(s.model){s.model.removeAttribute('src');s.model.remove();s.model=null}
 for(const u of s.urls)URL.revokeObjectURL(u);s.urls.clear();
 s.stage.classList.remove('kp-inline-ready');s.stage.classList.add('kp-inline-error');
 s.status.textContent='3D недоступно · можно открыть изображение';s.face.hidden=false;s.face.tabIndex=0;
}
async function renderInline(s){
 try{
  const [glb]=await Promise.all([loadPrivate('model'),viewerReady()]);if(!checkInline(s))return;
  const model=modelFor('kp-inline-model','Мухаммад ﷺ — Печать пророков, вращай в 3D',7,-2);s.model=model;
  model.addEventListener('load',()=>{if(s.model===model&&checkInline(s)){clearTimeout(s.loadTimer);s.stage.classList.add('kp-inline-ready');s.status.textContent='Вращай пальцем · листай стрелками';s.nrMedallion=root.kunNrP24Medallion?.mount({stage:s.stage,model:s.model,controls:s.status,alive:()=>inlineAlive(s),signal:s.controller.signal,turn:()=>{model.cameraOrbit='180deg 90deg auto'}})||null;}},{once:true,signal:s.controller.signal});
  model.addEventListener('error',()=>{if(s.model===model)inlineError(s)},{once:true,signal:s.controller.signal});
  s.stage.prepend(model);model.src=urlFor(s,glb);s.loadTimer=setTimeout(()=>{if(s.model===model&&checkInline(s)&&!model.loaded)inlineError(s)},20000);
 }catch(_){inlineError(s)}
}
function mountInline(slide,card,active=()=>true){
 const u=user();if(card?.id!=='p24'||!u||current||!slide?.isConnected||!active()||!slide.closest('#module-collection.active')){stopInline();return false}
 if(inline?.slide===slide&&inlineAlive(inline))return true;stopInline();
 const face=slide.querySelector('button.chest-card-mini');if(!face)return false;
 const stage=create('div','kp-inline-stage swiper-no-swiping'),status=create('p','kp-inline-status',webglReady()?'Готовим 3D-карточку…':'3D недоступно на этом устройстве');
 status.setAttribute('role','status');stage.setAttribute('aria-label','Перламутровая карточка — вращение');stage.append(status);
 slide.append(stage);face.hidden=true;face.tabIndex=-1;
 const s={slide,face,stage,status,active,user:u,uid:u.uid,mode:readMode(u),controller:new AbortController(),urls:new Set(),dead:false,model:null,timer:null,observer:null};
 inline=s;
 // Fallback touch handling and delegated click cannot navigate or open an overlay over a drag.
 stage.addEventListener('click',e=>e.stopPropagation(),{signal:s.controller.signal});
 if(typeof MutationObserver==='function'){s.observer=new MutationObserver(()=>checkInline(s));s.observer.observe(slide,{childList:true});const mod=slide.closest('#module-collection');if(mod)s.observer.observe(mod,{attributes:true,attributeFilter:['class']})}
 const tick=()=>{if(checkInline(s))s.timer=setTimeout(tick,600)};s.timer=setTimeout(tick,600);
 if(!src||!webglReady())inlineError(s);else renderInline(s);
 return true;
}
function mount(overlay,card,opts={}){
 const u=user();if(card?.id!=='p24'||!u||!overlay?.isConnected||opts.reward===true)return false;
 const wrapper=overlay.querySelector('.collection-card-detail-content .chest-card-wrapper'),face=wrapper?.querySelector('.chest-card');if(!face)return false;
 if(current)clear(current,true);stopInline();
 const stage=create('div','kp-stage'),piece=create('div','kp-piece'),control=create('div','kp-controls'),status=create('p','kp-status','Загружаем твою карточку…');
 stage.tabIndex=0;stage.hidden=true;control.hidden=true;stage.setAttribute('aria-label','Перламутровая карточка — вращение');status.setAttribute('role','status');
 for(const edge of ['left','right','top','bottom'])piece.append(create('i','kp-edge kp-'+edge));
 stage.append(piece);wrapper.append(stage);wrapper.after(control,status);wrapper.classList.add('kp-wrapper');overlay.classList.add('kp-detail');
 const s={overlay,wrapper,face,stage,piece,controls:control,status,user:u,uid:u.uid,mode:readMode(u),controller:new AbortController(),urls:new Set(),observer:null,timer:null,dead:false,model:null,yaw:0,pitch:0};
 current=s;control.append(btn('Лицевая',()=>orient(s,0)),btn('Грань',()=>orient(s,90)),btn('Оборот',()=>orient(s,180)));
 const opt={signal:s.controller.signal};let drag=null;
 stage.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary||s.model?.loaded||!check(s))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:s.yaw,pitch:s.pitch};stage.setPointerCapture?.(e.pointerId);stage.classList.add('kp-drag')},opt);
 stage.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)orient(s,drag.yaw+(e.clientX-drag.x),Math.max(-80,Math.min(80,drag.pitch-(e.clientY-drag.y)*.75)))},opt);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,()=>{drag=null;stage.classList.remove('kp-drag')},opt);
 stage.addEventListener('keydown',e=>{const k={ArrowLeft:[-30,0],ArrowRight:[30,0],ArrowUp:[0,-15],ArrowDown:[0,15]}[e.key];if(k){e.preventDefault();orient(s,s.yaw+k[0],Math.max(-80,Math.min(80,s.pitch+k[1])))}} ,opt);
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();root.closeChestOpening?.()}},opt);
 root.addEventListener('pagehide',()=>clear(s,true),{signal:s.controller.signal,once:true});root.addEventListener('kun:entry-ready',()=>check(s),opt);
 s.observer=new MutationObserver(()=>check(s));s.observer.observe(d.body,{childList:true});s.observer.observe(overlay,{attributes:true,attributeFilter:['class']});
 const tick=()=>{if(check(s))s.timer=setTimeout(tick,700)};s.timer=setTimeout(tick,700);render(s);return true;
}
root.kunPearlMount=mount;root.kunPearlStop=overlay=>{if(current?.overlay===overlay)clear(current)};root.kunPearlInvalidate=()=>{stopInline();if(current)clear(current,true);clearPool()};
root.kunPearlInline=Object.freeze({mount:mountInline,stop:stopInline,prefetch});
root.addEventListener?.('kun:entry-ready',()=>{if(pool&&!valid(pool))clearPool();if(user()){prefetch();root.kunCollectionCarousel?.refreshActive?.()}});
root.addEventListener?.('pageshow',e=>{if(e.persisted&&user()){prefetch();root.kunCollectionCarousel?.refreshActive?.()}});
root.addEventListener?.('kun:managed-read-ready',()=>{if(pool&&!valid(pool))clearPool();if(user())prefetch()});
root.addEventListener?.('kun:managed-read-closed',()=>root.kunPearlInvalidate());
root.addEventListener?.('pagehide',()=>root.kunPearlInvalidate());
})(window);
