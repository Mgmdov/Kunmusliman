import {artRef,serialId,serialText} from './limited-series-v100.mjs';
const types={front:'image/png',back:'image/png',model:'model/gltf-binary'};
const safeParts=60, maxBytes=20_000_000;
async function asset(db,key,alive){
 const doc=await artRef(db,'manifest').get({source:'server'}),spec=doc.exists?doc.data()?.files?.[key]:null;
 if(!spec||!Number.isInteger(spec.parts)||spec.parts<1||spec.parts>safeParts||!Number.isInteger(spec.bytes)||spec.bytes<1||spec.bytes>maxBytes||!alive())throw Error('art-unavailable');
 const out=new Uint8Array(spec.bytes);let offset=0;
 for(let base=0;base<spec.parts;base+=3){
  const n=Math.min(3,spec.parts-base),docs=await Promise.all(Array.from({length:n},(_,i)=>artRef(db,key+'-'+String(base+i).padStart(3,'0')).get({source:'server'})));
  for(const p of docs){if(!alive()||!p.exists)throw Error('art-unavailable');const data=p.data()?.data?.toUint8Array?.();if(!(data instanceof Uint8Array)||offset+data.length>out.length)throw Error('art-unavailable');out.set(data,offset);offset+=data.length}
 }
 if(offset!==out.length||!alive())throw Error('art-unavailable');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',out)),x=>x.toString(16).padStart(2,'0')).join('');if(digest!==spec.sha256)throw Error('art-integrity');
 return new Blob([out],{type:types[key]});
}
const d=document;
function make(tag,cls='',str=''){const e=d.createElement(tag);if(cls)e.className=cls;if(str)e.textContent=str;return e}
function button(str,fn){const b=make('button','',str);b.type='button';b.onclick=fn;return b}
function sizeCanvas(c,w,h){if(c.width!==w)c.width=w;if(c.height!==h)c.height=h}
function drawGold(a,str,x,y,size,weight=700){a.save();a.font=weight+' '+size+'px Georgia, serif';a.textAlign='center';a.textBaseline='middle';let g=a.createLinearGradient(0,y-size/2,0,y+size/2);g.addColorStop(0,'#fff0ba');g.addColorStop(.35,'#ffd77f');g.addColorStop(.7,'#c58125');g.addColorStop(1,'#ffecac');a.fillStyle=g;a.shadowColor='#432309';a.shadowBlur=1;a.shadowOffsetY=1;a.fillText(str,x,y);a.restore()}
function plate(a,x,y,w,h,r=8){a.save();a.beginPath();a.roundRect(x,y,w,h,r);let g=a.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#30201a');g.addColorStop(.53,'#160e12');g.addColorStop(1,'#35231b');a.fillStyle=g;a.fill();a.restore()}
function frontPrint(c,n,source){sizeCanvas(c,1024,1536);const a=c.getContext('2d');a.drawImage(source,0,0);plate(a,746,145,143,50);drawGold(a,serialText(n)+' / 10',817,168,46);a.save();a.beginPath();a.ellipse(534,752,42,37,0,0,Math.PI*2);const g=a.createRadialGradient(530,741,3,534,752,42);g.addColorStop(0,'#5e3817');g.addColorStop(1,'#1b100d');a.fillStyle=g;a.fill();a.restore();drawGold(a,serialText(n),534,753,58);plate(a,696,1210,139,47,7);drawGold(a,serialId(n),765,1234,43)}
function backPrint(c,n,source){sizeCanvas(c,1260,2000);const a=c.getContext('2d');a.drawImage(source,0,0);plate(a,443,1639,134,83,9);drawGold(a,serialText(n),510,1681,90);plate(a,530,1787,201,43,6);drawGold(a,serialId(n),630,1806,40)}
function edgePrint(c,n,name){sizeCanvas(c,1200,80);const a=c.getContext('2d');a.clearRect(0,0,1200,80);if(!name)return;let g=a.createLinearGradient(0,0,0,80);g.addColorStop(0,'#ad7627');g.addColorStop(.45,'#f8db94');g.addColorStop(1,'#ac7825');a.fillStyle=g;a.fillRect(0,0,1200,80);a.fillStyle='#653a0c';a.font='700 54px Georgia,serif';a.textAlign='center';a.textBaseline='middle';a.fillText(name+' · '+serialId(n),600,40,1180)}
const image=url=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=url});
function attachDrag(element,onRotate,onCut){let drag=null,rx=-5,ry=-12;const update=(x,y)=>{rx=x;ry=y;onRotate(rx,ry)};element.addEventListener('pointerdown',e=>{if(e.button!==0)return;const rect=element.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,rx,ry,cut:!!onCut&&e.clientY-rect.top<rect.height*.22};element.setPointerCapture?.(e.pointerId)});element.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.cut&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){drag=null;onCut();return}if(!drag.cut)update(Math.max(-85,Math.min(85,drag.rx-dy*.7)),drag.ry+dx*.9)});for(const n of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(n,()=>drag=null);return update}
export function showGoldView({dialog,db,claim,alive,onUnpack,onEngrave,validateName}){
 let disposed=false,urls=[],model,packController=null,facesPromise=null,active=()=>!disposed&&dialog.isConnected&&dialog.open&&alive();
 const cleanup=()=>{if(disposed)return;disposed=true;packController?.dispose();packController=null;if(model)model.remove();for(const url of urls)URL.revokeObjectURL(url);urls=[]};
 dialog.addEventListener('close',cleanup,{once:true});
 const urlFor=blob=>{const url=URL.createObjectURL(blob);urls.push(url);return url};
 const getFaces=()=>facesPromise??=(async()=>{const [f,b]=await Promise.all([asset(db,'front',active),asset(db,'back',active)]);if(!active())throw Error('art-unavailable');const im=await Promise.all([image(urlFor(f)),image(urlFor(b))]);return im})().catch(e=>{facesPromise=null;throw e});
 const content=make('section','kl-gold-view');dialog.append(content);
 const heading=make('h2','','Золотая серия · № '+serialText(claim.serial));content.append(heading);const status=make('p','kl-status','');status.setAttribute('role','status');
 const stage=make('div','kl-stage'),actions=make('div','kl-actions');content.append(stage,actions,status);let busy=false;
 function pack(){
  stage.replaceChildren();actions.replaceChildren();status.textContent='Вращай упаковку пальцем. Проведи по верхнему шву, чтобы раскрыть.';
  const pack=make('div','kl-pack'),body=make('div','kl-pack-body'),top=make('div','kl-pack-top'),back=make('div','kl-pack-back'),edge=make('div','kl-pack-edge'),center=make('div','kl-pack-center');
  center.append(make('small','','KUN MUSLIMAN'),make('strong','','GOLD EDITION'),make('span','','✧'),make('small','','№ '+serialText(claim.serial)+' / 10'));
  body.append(center);back.append(make('small','','KUN MUSLIMAN'),make('strong','','SEALED · LIMITED EDITION'));top.textContent='KUN MUSLIMAN';pack.append(body,back,top,edge);stage.append(pack);
  let rotate=attachDrag(pack,(x,y)=>{pack.style.setProperty('--rx',x+'deg');pack.style.setProperty('--ry',y+'deg')},unwrap);
  const btn=button('Открыть упаковку',unwrap);actions.append(btn);pack.tabIndex=0;
  getFaces().then(async([im])=>{if(!active()||busy||!pack.isConnected||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const fc=make('canvas');frontPrint(fc,claim.serial,im);const {mountGoldPack}=await import('../vendor/limited-gold-v100/pack3d.mjs');if(active()&&!busy&&pack.isConnected)packController=mountGoldPack(stage,{serial:claim.serial,open:unwrap,alive:active,cardCanvas:fc})}).catch(()=>{});pack.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();rotate(-5,e.key==='ArrowRight'?45:-45)}});
  async function unwrap(){if(busy||!active())return;busy=true;btn.disabled=true;status.textContent='Открываем упаковку…';try{const [im]=await getFaces();if(!active())return;await onUnpack();if(!active())return;claim={...claim,unpacked:true};if(packController){packController.cut()}else{const fc=make('canvas','kl-pull-card');frontPrint(fc,claim.serial,im);stage.prepend(fc);pack.classList.add('kl-unwrapping');rotate(0,0)}setTimeout(()=>{if(active()){packController?.dispose();packController=null;busy=false;render()}},matchMedia('(prefers-reduced-motion: reduce)').matches?0:1700)}catch(_){busy=false;btn.disabled=false;status.textContent='Не удалось сохранить открытие. Попробуй ещё раз.'}}
 }
 async function render(){
  stage.replaceChildren();actions.replaceChildren();status.textContent='Загружаем твой экземпляр…';
  let frontImage,backImage;
  try{[frontImage,backImage]=await getFaces();if(!active())return}catch(_){if(active()){status.textContent='Не удалось загрузить личную карточку. Номер сохранён.';actions.append(button('Повторить',render))}return}
  const fc=make('canvas'),bc=make('canvas'),ec=make('canvas');frontPrint(fc,claim.serial,frontImage);backPrint(bc,claim.serial,backImage);
  const slab=make('div','kl-slab'),front=make('canvas','kl-front'),back=make('canvas','kl-back'),left=make('div','kl-edge kl-left'),right=make('div','kl-edge kl-right'),top=make('div','kl-top'),bottom=make('div','kl-bottom');
  front.width=879;front.height=1391;front.getContext('2d').drawImage(fc,90,35,879,1391,0,0,879,1391);back.width=bc.width;back.height=bc.height;back.getContext('2d').drawImage(bc,0,0);slab.append(front,back,left,right,top,bottom);stage.append(slab);
  let txEdge=null,yaw=0;const sideText=()=>{const t=(claim.engraving||'KUNMUSLIMAN')+' · '+serialId(claim.serial);left.textContent=t;right.textContent=t;edgePrint(ec,claim.serial,claim.engraving);if(txEdge){try{const c=txEdge.source.element;sizeCanvas(c,ec.width,ec.height);const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(ec,0,0);txEdge.source.update()}catch(_){txEdge=null;model?.remove();model=null;stage.classList.remove('kl-model-ready')}}};
  sideText();const rotate=attachDrag(slab,(x,y)=>{yaw=y;slab.style.transform='rotateX('+x+'deg) rotateY('+y+'deg)';if(model?.loaded)model.cameraOrbit=(-y)+'deg '+(90+x)+'deg auto'});
  rotate(-3,0);for(const [name,y] of [['Лицевая',0],['Грань',90],['Оборот',180]])actions.append(button(name,()=>rotate(0,y)));
  status.textContent='Поворачивай карточку пальцем.';
  const engrave=button('Добавить именную гравировку',()=>{if(!active()||claim.engraving)return;const box=make('div','kl-engrave'),input=make('input');input.maxLength=24;input.placeholder='Имя или ник';input.autocomplete='off';const preview=make('p','kl-status','');const ok=button('Подтвердить навсегда',async()=>{const value=validateName(input.value);if(!value||busy)return;busy=true;ok.disabled=true;try{await onEngrave(value);if(!active())return;claim={...claim,engraving:value};sideText();box.remove();engrave.remove()}catch(_){preview.textContent='Имя не сохранено. Попробуй ещё раз.';ok.disabled=false}finally{busy=false}});ok.disabled=true;input.oninput=()=>{const value=validateName(input.value);preview.textContent=value?'Гравировка: '+value:'До 24 символов, без электронной почты';ok.disabled=!value};box.append(input,preview,ok,button('Позже',()=>box.remove()));engrave.after(box);input.focus()});if(!claim.engraving)content.append(engrave);
  // Only authenticated owners fetch the heavy GLB. The approved stable canvas faces stay visible until the model is ready.
  try{
   const gl=d.createElement('canvas').getContext('webgl2');if(!gl)return;gl.getExtension('WEBGL_lose_context')?.loseContext();
   const blob=await asset(db,'model',active);if(!active())return;await import('../vendor/chest-model-viewer-v98/model-viewer.min.js');await customElements.whenDefined('model-viewer');if(!active())return;
   model=make('model-viewer','kl-model');model.setAttribute('camera-controls','');model.setAttribute('interaction-prompt','none');model.setAttribute('environment-image','neutral');model.setAttribute('exposure','1.1');model.setAttribute('camera-orbit',(-yaw)+'deg 90deg auto');stage.append(model);
   model.addEventListener('load',()=>{if(!active())return;try{const materials=model.model.materials;for(const [id,canvas] of [['Obverse',fc],['Medallion',bc],['OwnerEdge',ec]]){const material=materials.find(m=>m.name===id);if(!material)throw Error('material');const texture=model.createCanvasTexture(),dst=texture.source.element;sizeCanvas(dst,canvas.width,canvas.height);dst.getContext('2d').drawImage(canvas,0,0);texture.source.update();material.pbrMetallicRoughness.baseColorTexture.setTexture(texture);if(id==='OwnerEdge')txEdge=texture}stage.classList.add('kl-model-ready')}catch(_){model.remove();model=null;stage.classList.remove('kl-model-ready')}},{once:true});
   model.addEventListener('error',()=>{model?.remove();model=null;stage.classList.remove('kl-model-ready')});model.src=urlFor(blob);
  }catch(_){if(active())stage.classList.remove('kl-model-ready')}
 }
 if(claim.unpacked)render();else pack();
 return cleanup;
}
