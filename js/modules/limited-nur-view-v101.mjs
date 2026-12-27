import {nrArtRef,nrSerial,nrCount,isNrClaim,drawNrFace,sizeCanvas} from './limited-nur-v101.mjs';
const types={front:'image/png',back:'image/png',model:'model/gltf-binary'};
const d=document;
const make=(tag,cls='',str='')=>{const e=d.createElement(tag);if(cls)e.className=cls;if(str)e.textContent=str;return e};
function b(text,fn){const el=make('button','',text);el.type='button';el.onclick=fn;return el}
const loadImage=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url});
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Use lower-cost texture uploads on touch devices; model-first like P24.
const mobileView=()=>matchMedia('(pointer: coarse)').matches||/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function loadManifest(db,alive){if(!alive())throw Error('art-unavailable');const d=await nrArtRef(db,'manifest').get({source:'server'});if(!alive()||!d.exists)throw Error('art-unavailable');return d.data()}
async function asset(db,key,alive,readManifest=()=>loadManifest(db,alive)){
 if(!alive()||!Object.hasOwn(types,key))throw Error('art-unavailable');
 const m=await readManifest(),spec=m?.files?.[key];
 if(m?.series!=='second'||!spec||!Number.isInteger(spec.parts)||spec.parts<1||spec.parts>60||!Number.isInteger(spec.bytes)||spec.bytes<1||spec.bytes>20_000_000||!/^[a-f0-9]{64}$/.test(spec.sha256)||!alive())throw Error('art-unavailable');
 const out=new Uint8Array(spec.bytes);let offset=0;
 for(let base=0;base<spec.parts;base+=3){
  const n=Math.min(3,spec.parts-base),docs=await Promise.all(Array.from({length:n},(_,i)=>nrArtRef(db,key+'-'+String(base+i).padStart(3,'0')).get({source:'server'})));
  for(const doc of docs){if(!alive()||!doc.exists)throw Error('art-unavailable');const data=doc.data()?.data?.toUint8Array?.();if(!(data instanceof Uint8Array)||offset+data.length>out.length)throw Error('art-unavailable');out.set(data,offset);offset+=data.length}
 }
 if(offset!==out.length||!alive())throw Error('art-unavailable');
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',out))].map(x=>x.toString(16).padStart(2,'0')).join('');if(digest!==spec.sha256||!alive())throw Error('art-integrity');
 return new Blob([out],{type:types[key]});
}
function rotateWithDrag(element,update,onCut){let drag=null,x=-5,y=-14,frame=0;
 const turn=(rx,ry)=>{if(frame){cancelAnimationFrame(frame);frame=0}x=rx;y=ry;update(x,y)};
 const during=(rx,ry)=>{x=rx;y=ry;if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(element.isConnected)update(x,y)})};
 const stop=e=>{if(!drag||drag.id!==e.pointerId)return;drag=null;element.classList.remove('kl-dragging');if(frame){cancelAnimationFrame(frame);frame=0;if(element.isConnected)update(x,y)}};
 element.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest?.('button,input'))return;const rect=element.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,rx:x,ry:y,cut:!!onCut&&e.clientY-rect.top<rect.height*.22};element.classList.add('kl-dragging');try{element.setPointerCapture?.(e.pointerId)}catch(_){}});
 element.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.cut&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){stop(e);onCut();return}if(!drag.cut)during(Math.max(-55,Math.min(55,drag.rx-dy*.7)),drag.ry+dx*.9)});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(name,stop);
 element.tabIndex=0;element.addEventListener('keydown',e=>{const a={ArrowLeft:[0,-30],ArrowRight:[0,30],ArrowUp:[-30,0],ArrowDown:[30,0]}[e.key];if(a){e.preventDefault();turn(Math.max(-85,Math.min(85,x+a[0])),y+a[1])}});
 return turn;
}
function edgePrint(c,n,name){sizeCanvas(c,1200,80);const a=c.getContext('2d');a.clearRect(0,0,1200,80);if(!name)return;const g=a.createLinearGradient(0,0,0,80);g.addColorStop(0,'#a75231');g.addColorStop(.4,'#ffe0ce');g.addColorStop(1,'#b76843');a.fillStyle=g;a.fillRect(0,0,1200,80);a.fillStyle='#622d20';a.font='700 54px Georgia, serif';a.textAlign='center';a.textBaseline='middle';a.fillText(name+' · '+nrSerial(n),600,40,1180)}
export async function makeNrOwnedPreview({db,claim,alive}){if(!isNrClaim(claim)||!claim.unpacked||!alive())throw Error('account');const blob=await asset(db,'front',alive),url=URL.createObjectURL(blob);try{const im=await loadImage(url);if(!alive())throw Error('account');const c=make('canvas');drawNrFace(c,'front',claim.serial,im);return c;}finally{URL.revokeObjectURL(url)}}
export function showNurView({dialog,db,claim,alive,onUnpack,onEngrave,validateName,onOpened}){
 if(!isNrClaim(claim)||!alive())return ()=>{};
 let disposed=false,urls=[],model=null,facesPromise=null,modelTexture=null,timer=null,loadTimer=null,manifestPromise=null;const active=()=>!disposed&&dialog.isConnected&&dialog.open&&alive();
 const cleanup=()=>{if(disposed)return;disposed=true;clearTimeout(timer);clearTimeout(loadTimer);model?.removeAttribute('src');model?.remove();model=null;modelTexture=null;for(const url of urls)URL.revokeObjectURL(url);urls=[]};
 dialog.addEventListener('close',cleanup,{once:true});const urlFor=blob=>{if(!active())throw Error('account');const url=URL.createObjectURL(blob);urls.push(url);return url};
 const readManifest=()=>manifestPromise??=loadManifest(db,active).catch(e=>{manifestPromise=null;throw e});
 const getFaces=()=>facesPromise??=(async()=>{const f=await Promise.all([asset(db,'front',active,readManifest),asset(db,'back',active,readManifest)]);if(!active())throw Error('account');return Promise.all(f.map(x=>loadImage(urlFor(x))))})().catch(err=>{facesPromise=null;throw err});
 const content=make('section','kl-gold-view kl-nur-view');content.append(make('h2','','Свет веры · № '+nrCount(claim.serial)));
 const mobile=mobileView(),stage=make('div','kl-stage kl-nur-stage'),actions=make('div','kl-actions'),status=make('p','kl-status','');status.setAttribute('role','status');content.append(stage,actions,status);dialog.append(content);
 let busy=false;
 function pack(){
  if(!active())return;stage.replaceChildren();actions.replaceChildren();status.textContent='Вращай упаковку пальцем. Проведи по верхнему шву, чтобы раскрыть.';
  const pack=make('div','kl-pack kl-nur-pack'),front=make('div','kl-pack-body'),back=make('div','kl-pack-back'),top=make('div','kl-pack-top'),edge=make('div','kl-pack-edge'),center=make('div','kl-pack-center');
  center.append(make('small','','KUNMUSLIMAN'),make('strong','','СВЕТ ВЕРЫ'),make('span','','نور'),make('small','','ЖЕМЧУГ · '+nrCount(claim.serial)));front.append(center);back.append(make('small','','KUNMUSLIMAN'),make('strong','','ВТОРАЯ СЕРИЯ'),make('small','','НЕ ВСКРЫТО'));top.textContent='KUNMUSLIMAN';pack.append(front,back,top,edge);stage.append(pack);
  const rotate=rotateWithDrag(pack,(x,y)=>{pack.style.setProperty('--rx',x+'deg');pack.style.setProperty('--ry',y+'deg')},unwrap),open=b('Открыть упаковку',unwrap);actions.append(open);
  async function unwrap(){
   if(busy||!active())return;busy=true;open.disabled=true;status.textContent='Открываем упаковку…';
   try{const [im]=await getFaces();if(!active())return;await onUnpack();if(!active())return;claim={...claim,unpacked:true};const fc=make('canvas','kl-pull-card');drawNrFace(fc,'front',claim.serial,im);stage.prepend(fc);pack.classList.add('kl-unwrapping');rotate(0,0);timer=setTimeout(()=>{if(active()){busy=false;if(typeof onOpened==='function')onOpened();else render()}},reduced()?0:1700)}
   catch(_){if(active()){busy=false;open.disabled=false;status.textContent='Не удалось сохранить открытие. Попробуй ещё раз.'}}
  }
 }
 async function render(){
  if(!active())return;stage.replaceChildren();actions.replaceChildren();actions.hidden=true;status.textContent='Готовим твою 3D-карточку…';
  let modelTask=null;try{const gl=d.createElement('canvas').getContext('webgl2');if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();modelTask=Promise.all([asset(db,'model',active,readManifest),import('../vendor/chest-model-viewer-v98/model-viewer.min.js')]).catch(()=>null)}}catch(_){}
  let frontImage,backImage;try{[frontImage,backImage]=await getFaces();if(!active())return}catch(_){if(active()){status.textContent='Не удалось загрузить личную карточку. Номер сохранён.';actions.hidden=false;actions.append(b('Повторить',render))}return}
  const fc=make('canvas'),bc=make('canvas'),ec=make('canvas');drawNrFace(fc,'front',claim.serial,frontImage);drawNrFace(bc,'back',claim.serial,backImage);
  const slab=make('div','kl-slab'),front=make('canvas','kl-front'),back=make('canvas','kl-back'),left=make('div','kl-edge kl-left'),right=make('div','kl-edge kl-right'),top=make('div','kl-top'),bottom=make('div','kl-bottom');
  front.width=879;front.height=1391;front.getContext('2d').drawImage(fc,86,35,879,1391,0,0,879,1391);back.width=879;back.height=1391;back.getContext('2d').drawImage(bc,87,35,879,1391,0,0,879,1391);slab.append(front,back,left,right,top,bottom);slab.hidden=true;stage.append(slab);
  let renderer='pending';const useFallback=()=>{if(!active())return;clearTimeout(loadTimer);model?.removeAttribute('src');model?.remove();model=null;modelTexture=null;renderer='css';stage.classList.remove('kl-model-ready');stage.classList.add('kl-nur-css');slab.hidden=false;actions.hidden=false;status.textContent='Поворачивай карточку пальцем. '+nrSerial(claim.serial)};
  function edge(){const text=(claim.engraving||'KUNMUSLIMAN')+' · '+nrSerial(claim.serial);left.textContent=text;right.textContent=text;edgePrint(ec,claim.serial,claim.engraving);if(modelTexture){try{const dst=modelTexture.source.element;sizeCanvas(dst,ec.width,ec.height);const ctx=dst.getContext('2d');ctx.clearRect(0,0,dst.width,dst.height);ctx.drawImage(ec,0,0);modelTexture.source.update()}catch(_){useFallback()}}}
  edge();let yaw=0;const rotate=rotateWithDrag(slab,(x,y)=>{yaw=y;slab.style.transform='rotateX('+x+'deg) rotateY('+y+'deg)';if(model?.loaded)model.cameraOrbit=(-y)+'deg '+(90+x)+'deg auto'});
  rotate(-3,0);for(const [label,y] of [['Лицевая',0],['Грань',90],['Оборот',180]])actions.append(b(label,()=>{if(renderer==='pending')return;if(renderer==='model'){model.cameraOrbit=(-y)+'deg 90deg auto';yaw=y;return}const norm=((yaw%360)+360)%360,raw=y-norm;let delta=((raw+180)%360+360)%360-180;if(delta===-180&&raw>0)delta=180;rotate(0,yaw+delta)}));
  if(!claim.engraving){
   const engrave=b('Добавить именную гравировку',()=>{if(!active()||claim.engraving||content.querySelector('.kl-engrave'))return;
    const box=make('div','kl-engrave'),input=make('input'),preview=make('p','kl-status','');input.maxLength=24;input.placeholder='Имя или ник';input.autocomplete='off';
    const ok=b('Подтвердить навсегда',async()=>{const value=validateName(input.value);if(!value||busy)return;busy=true;ok.disabled=true;try{await onEngrave(value);if(!active())return;claim={...claim,engraving:value};edge();box.remove();engrave.remove()}catch(_){if(active()){preview.textContent='Имя не сохранено. Попробуй ещё раз.';ok.disabled=false}}finally{busy=false}});ok.disabled=true;
    input.oninput=()=>{const value=validateName(input.value);preview.textContent=value?'Гравировка: '+value:'До 24 символов, без электронной почты';ok.disabled=!value};
    box.append(input,preview,ok,b('Позже',()=>box.remove()));engrave.after(box);input.focus()
   });content.append(engrave);
  }
  // P24-style model first: no interactive CSS card before GPU textures finish.
  // Only a failed model switches to the stable single-slab fallback.
  try{
   if(!modelTask){useFallback();return}const result=await modelTask;if(!active())return;if(!result){useFallback();return}const [blob]=result;await customElements.whenDefined('model-viewer');if(!active())return;
   model=make('model-viewer','kl-model');const pendingModel=model;model.setAttribute('camera-controls','');model.setAttribute('interaction-prompt','none');model.setAttribute('environment-image','neutral');model.setAttribute('exposure','1.1');model.setAttribute('disable-pan','');model.setAttribute('loading','eager');model.setAttribute('alt','Свет веры · '+nrSerial(claim.serial));model.setAttribute('camera-orbit','0deg 90deg auto');stage.append(model);
   model.addEventListener('load',()=>{if(!active()||model!==pendingModel||renderer!=='pending')return;try{
    for(const [name,canvas] of [['Pearl',fc],['Medallion',bc],['OwnerEdge',ec]]){const material=model.model.materials.find(m=>m.name===name);if(!material)throw Error('material');const texture=model.createCanvasTexture(),dst=texture.source.element;const scale=mobile&&name!=='OwnerEdge'?0.75:1;sizeCanvas(dst,Math.round(canvas.width*scale),Math.round(canvas.height*scale));const ctx=dst.getContext('2d');ctx.clearRect(0,0,dst.width,dst.height);ctx.drawImage(canvas,0,0,dst.width,dst.height);texture.source.update();material.pbrMetallicRoughness.baseColorTexture.setTexture(texture);if(name==='OwnerEdge')modelTexture=texture}clearTimeout(loadTimer);renderer='model';stage.classList.add('kl-model-ready');actions.hidden=false;status.textContent='Вращай и приближай карточку пальцами. '+nrSerial(claim.serial);
   }catch(_){useFallback()}},{once:true});
   model.addEventListener('error',()=>{if(model===pendingModel)useFallback()},{once:true});model.src=urlFor(blob);loadTimer=setTimeout(()=>{if(active()&&model===pendingModel&&renderer==='pending')useFallback()},20000)
  }catch(_){if(active())useFallback()}
 }
 if(claim.unpacked)render();else pack();
 return cleanup;
}
