/* Owned card presentation only. Original 3D geometry / shader inspired by Card Renderer.
   Consumes an already permitted visible card face; the separate private art loader verifies access. */
(function(root){
'use strict';const d=root.document;if(!d)return;const src=d.currentScript?.src;let enginePromise=null,current=null;
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
function owner(){return root._currentUser?.uid||root.__kunEntryUid||'guest'}
function isSecret(c){return !!c&&(/^ee_/.test(c.id)||c.id==='p24'||c.id==='prophet_story'||c.id==='muhammad'||c.secret===true)}
function owns(id){try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id)}catch(_){return false}}
function eligible(card){return !!card&&typeof card.id==='string'&&(card.rarity==='mythic'||isSecret(card))&&owns(card.id)}
root.kunCardRendererEligible=eligible;
function living(s){return current===s&&s.overlay.isConnected&&!s.overlay.classList.contains('closing')&&s.account===owner()&&owns(s.id)}
function make(name,cls,text){const el=d.createElement(name);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function button(text,label,cls=''){const b=make('button',cls,text);b.type='button';b.setAttribute('aria-label',label||text);b.dataset.kunHaptic='selection';return b}
function round(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function frame(ctx,w,h,secret){ctx.strokeStyle=secret?'#a2ccb0':'#e0c779';ctx.lineWidth=2;round(ctx,12,12,w-24,h-24,33);ctx.stroke();ctx.globalAlpha=.6;round(ctx,27,27,w-54,h-54,23);ctx.stroke();ctx.globalAlpha=1;for(const [x,y,a] of [[40,40,0],[w-40,40,Math.PI/2],[w-40,h-40,Math.PI],[40,h-40,Math.PI*1.5]]){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(-14,-14);ctx.lineTo(22,-14);ctx.lineTo(22,-5);ctx.lineTo(-5,-5);ctx.lineTo(-5,22);ctx.lineTo(-14,22);ctx.closePath();ctx.stroke();ctx.restore()}}
function word(ctx,t,x,y,max,size,color,font='system-ui,sans-serif',weight='600'){if(!t)return;let n=size;ctx.font=`${weight} ${n}px ${font}`;while(n>16&&ctx.measureText(t).width>max){n--;ctx.font=`${weight} ${n}px ${font}`}ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y,max)}
function mandala(ctx,cx,cy,r,color,alpha){ctx.save();ctx.translate(cx,cy);ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=3;for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.strokeRect(-r/Math.sqrt(2),-r/Math.sqrt(2),r*Math.sqrt(2),r*Math.sqrt(2))}ctx.restore()}
function canvas(){const c=d.createElement('canvas');c.width=630;c.height=840;return c}
function backArt(secret){const c=canvas(),ctx=c.getContext('2d'),w=c.width,h=c.height,g=ctx.createRadialGradient(w/2,h/2,20,w/2,h/2,330);g.addColorStop(0,secret?'#31584b':'#426453');g.addColorStop(.8,'#143124');g.addColorStop(1,'#0d2017');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);for(let y=108;y<h-50;y+=98)for(let x=65;x<w;x+=105)mandala(ctx,x,y,27,secret?'#9bceb1':'#d1c985',.11);mandala(ctx,w/2,h/2,146,secret?'#a8d7c3':'#e7cf82',.58);mandala(ctx,w/2,h/2,98,secret?'#b8e3cf':'#f1d88a',.6);word(ctx,'KUNMUSLIMAN',w/2,80,w-100,25,'#e4d7a1','system-ui,sans-serif','700');word(ctx,'✧',w/2,h/2,w-100,104,'#e0ce84','serif','400');word(ctx,'КОЛЛЕКЦИЯ',w/2,756,w-100,24,'#e5d297','system-ui,sans-serif','700');frame(ctx,w,h,secret);return c}
function timeout(p,ms){return Promise.race([p,new Promise(resolve=>setTimeout(resolve,ms))])}
async function existingArt(face){
 const holder=face.querySelector('.chest-card-art');if(!holder)return null;if(root.kunSecretArt?.isSecret(holder.dataset.card)){await timeout(root.kunSecretArt.ensure(holder),6500);if(!holder.isConnected)return null;}const image=holder.querySelector('img.collection-illustration, img');
 // The existing element already loaded permitted artwork. This function never computes a path, fetches or asks for one.
 if(image){if(!image.complete)await timeout(image.decode?.().catch(()=>{})||Promise.resolve(),2200);if(image.naturalWidth>0)return image;if(!image.complete)return null /* keep the original live DOM if its real image is still loading */}
 const svg=holder.querySelector('svg');if(!svg||!root.XMLSerializer||!root.URL)return null;
 const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width','660');clone.setAttribute('height','450');
 for(const [a,b] of [[svg,clone],...[...svg.querySelectorAll('*')].map((el,i)=>[el,clone.querySelectorAll('*')[i]])]){if(!b)continue;const st=getComputedStyle(a);for(const key of ['color','fill','fill-opacity','stroke','stroke-width','stroke-opacity','opacity','stroke-linecap','stroke-linejoin']){const value=st.getPropertyValue(key);if(value&&!value.includes('url('))b.style.setProperty(key,value)}}
 let url,im;try{url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));im=new Image();im.src=url;await timeout(im.decode?.().catch(()=>{})||Promise.resolve(),1200);if(im.naturalWidth>0)return im}catch(_){}finally{if(url)URL.revokeObjectURL(url)}return null;
}
function label(face,cls){return face.querySelector(cls)?.textContent?.trim()||''}
function frontArt(face,art,secret){if(!art)return null;const c=canvas(),ctx=c.getContext('2d'),w=c.width,h=c.height,g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,secret?'#365d4d':'#2e5440');g.addColorStop(.42,'#152c22');g.addColorStop(1,'#0a1e16');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);const aw=art.naturalWidth||art.width,ah=art.naturalHeight||art.height,scale=Math.min((w-32)/aw,(h-170)/ah),dw=aw*scale,dh=ah*scale;ctx.drawImage(art,(w-dw)/2,Math.max(58,(h-55-dh)/2),dw,dh);const fade=ctx.createLinearGradient(0,0,0,h);fade.addColorStop(0,'#11271e');fade.addColorStop(.12,'#11271e66');fade.addColorStop(.20,'#11271e00');fade.addColorStop(.68,'#11271e00');fade.addColorStop(.86,'#11271eee');fade.addColorStop(1,'#11271e');ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);word(ctx,label(face,'.chest-card-series'),w/2,56,w-105,18,'#c7b98d','system-ui,sans-serif','600');word(ctx,label(face,'.chest-card-rarity-badge'),w/2,91,w-100,23,'#f1d88a','system-ui,sans-serif','700');ctx.shadowColor='#08130e';ctx.shadowBlur=14;word(ctx,label(face,'.chest-card-arabic'),w/2,secret?Math.round(h*.76):h/2,w-86,secret?64:78,'#fff0c4','Amiri,Scheherazade,serif','700');ctx.shadowBlur=0;word(ctx,label(face,'.chest-card-card-name'),w/2,744,w-74,39,'#f6ead0','system-ui,sans-serif','700');word(ctx,label(face,'.chest-card-card-title'),w/2,788,w-70,25,'#d7cba4');frame(ctx,w,h,secret);return c}
function fallbackBack(secret){const node=make('div','cr98-back');node.setAttribute('aria-hidden','true');node.append(make('i','cr98-back-ornament'),make('i','cr98-back-mark','✧'),make('small','cr98-back-brand','KUNMUSLIMAN'));return node}
function update(s){s.stage.style.setProperty('--cr98-rx',(s.state.rx*180/Math.PI)+'deg');s.stage.style.setProperty('--cr98-ry',(s.state.ry*180/Math.PI)+'deg');s.stage.style.setProperty('--cr98-flip',s.state.flipped?'180deg':'0deg');s.stage.classList.toggle('cr98-drag',s.state.drag);s.stage.classList.toggle('cr98-pearl',s.state.pearl);s.flip.textContent=s.state.flipped?'Лицевая сторона':'Перевернуть';s.flip.setAttribute('aria-pressed',String(s.state.flipped));s.foil.textContent=s.state.pearl?'Золотая фольга':'Перламутр';s.foil.setAttribute('aria-pressed',String(s.state.pearl))}
function stop(s,discard=false){if(!s||current!==s)return;current=null;s.dead=true;s.controller.abort();s.mo.disconnect();s.timer&&clearTimeout(s.timer);s.engine?.dispose();s.engine=null;if(!discard&&s.overlay.isConnected){s.face.classList.remove('cr98-original','km-final');s.wrapper.classList.remove('cr98-wrapper','km-wrapper');s.wrapper.replaceChildren(s.face);s.controls.remove();s.close.remove();s.overlay.classList.remove('cr98-detail','km-mythic-detail')}if(discard)s.overlay.remove()}
root.kunCardRendererStop=overlay=>{if(current?.overlay===overlay)stop(current)};root.kunCardRendererInvalidate=()=>{if(current?.secret)stop(current,true)};
function check(s){if(living(s))return true;if(current===s)stop(s,s.account!==owner()||!owns(s.id));return false}
function useFallback(s){if(!check(s))return;s.engine?.dispose();s.engine=null;s.stage.classList.remove('cr98-gpu');s.stage.dataset.renderer='css'}
async function load(s){try{if(!src||!check(s))return;const art=await existingArt(s.face);if(!art||!check(s))return;const front=frontArt(s.face,art,s.secret),back=backArt(s.secret);if(!front||!check(s))return;
 // A tainted canvas must not enter WebGL; the original card remains displayed in CSS mode.
 front.getContext('2d').getImageData(0,0,1,1);
 const module=await (enginePromise??=import(new URL('../vendor/card-renderer-v98/engine.mjs?rev=98',src).href).catch(()=>null));if(!module||!check(s))return;
 const engine=module.mountCard(s.stage,front,back,{secret:s.secret,state:s.state,reduced,alive:()=>living(s),onLost:()=>useFallback(s),onDead:()=>check(s)});if(!engine)return;if(!check(s)){engine.dispose();return}s.engine=engine;s.stage.classList.add('cr98-gpu');s.stage.dataset.renderer='webgl';
 }catch(_){if(check(s))useFallback(s)}}
root.kunCardRendererMount=function(overlay,card){
 if(!eligible(card)||!overlay?.isConnected||!overlay.querySelector('.collection-card-detail-content'))return false;
 const wrapper=overlay.querySelector('.chest-card-wrapper'),face=wrapper?.querySelector('.chest-card');if(!face||face.hidden)return false;
 if(current)stop(current,current.overlay!==overlay);root.kunMythicStop?.(overlay);root.kunRarityStop?.(overlay);
 const secret=isSecret(card),stage=make('div','cr98-stage'),flipper=make('div','cr98-flipper'),controls=make('div','cr98-controls'),flip=button('Перевернуть','Перевернуть карточку','cr98-flip'),foil=button('Перламутр','Изменить вид фольги','cr98-foil'),close=button('×','Закрыть карточку','cr98-close');
 overlay.classList.add('cr98-detail');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',label(face,'.chest-card-card-name')||'Карточка');if(card.rarity==='mythic'){overlay.classList.add('km-mythic-detail');wrapper.classList.add('km-wrapper');face.classList.add('km-final')}
 wrapper.classList.add('cr98-wrapper');face.classList.add('cr98-original');stage.dataset.renderer='css';stage.setAttribute('aria-label','Проведите пальцем по карточке для наклона');stage.dataset.secret=String(secret);face.querySelectorAll('img').forEach(im=>im.draggable=false);flipper.append(face,fallbackBack(secret));stage.append(flipper);wrapper.replaceChildren(stage);controls.append(flip,foil);wrapper.after(controls);overlay.append(close);
 const s={overlay,wrapper,face,stage,flipper,controls,flip,foil,close,secret,id:card.id,account:owner(),state:{rx:0,ry:0,drag:false,flipped:false,pearl:false},controller:new AbortController(),engine:null,dead:false,timer:null,mo:null};current=s;update(s);const opt={signal:s.controller.signal};let pointer=null;
 function run(action){if(check(s))action()}
 function rotate(){s.state.flipped=!s.state.flipped;s.state.rx=s.state.ry=0;update(s)}
 flip.addEventListener('click',()=>run(rotate),opt);foil.addEventListener('click',()=>run(()=>{s.state.pearl=!s.state.pearl;update(s)}),opt);close.addEventListener('click',()=>run(()=>root.closeChestOpening?.()),opt);
 stage.addEventListener('pointerdown',e=>{if(!check(s)||e.button!==0||reduced())return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,type:e.pointerType};if(e.pointerType!=='touch'){stage.setPointerCapture?.(e.pointerId);s.state.drag=true;update(s)}},opt);
 stage.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId||!check(s))return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(pointer.type==='touch'&&!s.state.drag){if(Math.abs(dy)>18&&Math.abs(dy)>Math.abs(dx)){pointer=null;return}if(Math.abs(dx)<9)return;stage.setPointerCapture?.(e.pointerId);s.state.drag=true}if(!s.state.drag)return;s.state.ry=Math.max(-.55,Math.min(.55,dx*.006));s.state.rx=Math.max(-.4,Math.min(.4,dy*.007));update(s)},opt);
 const reset=()=>{pointer=null;s.state.rx=s.state.ry=0;s.state.drag=false;update(s)};for(const k of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(k,reset,opt);
 stage.addEventListener('dblclick',e=>{e.preventDefault();run(rotate)},opt);stage.addEventListener('dragstart',e=>e.preventDefault(),opt);
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();root.closeChestOpening?.()}},opt);
 // Stop/discard immediately when an account changes or the source card is no longer owned.
 s.mo=new MutationObserver(()=>check(s));s.mo.observe(d.body,{childList:true});s.mo.observe(overlay,{attributes:true,attributeFilter:['class']});
 const verify=()=>{if(check(s))s.timer=setTimeout(verify,1000)};s.timer=setTimeout(verify,1000);
 root.addEventListener('kun:entry-ready',()=>check(s),opt);root.addEventListener('pagehide',()=>stop(s,true),{signal:s.controller.signal,once:true});
 // Edge back remains a separate gesture, not a tilt on the card's surface.
 let edge=null;overlay.addEventListener('touchstart',e=>{const p=e.touches[0];edge=e.touches.length===1&&p.clientX<=26&&!e.target.closest?.('button,a,input,.cr98-stage')?{x:p.clientX,y:p.clientY}:null},{passive:true,...opt});overlay.addEventListener('touchcancel',()=>edge=null,{passive:true,...opt});overlay.addEventListener('touchend',e=>{const p=e.changedTouches[0],start=edge;edge=null;if(start&&p.clientX-start.x>75&&p.clientX-start.x>1.5*Math.abs(p.clientY-start.y)){if(e.cancelable)e.preventDefault();e.stopPropagation();root.closeChestOpening?.()}},{passive:false,...opt});
 // Reduced motion defaults to the original DOM face; explicit flip is instant, no idle animation.
 if(!reduced())load(s);return true;
};
})(window);
