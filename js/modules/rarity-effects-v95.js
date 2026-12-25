/* Visual-only five-rarity materials. Real ownership/receipt remains in chest.js. */
(function(root){
'use strict';
const d=root.document;if(!d)return;
const tiers=Object.freeze({
common:Object.freeze({edge:'#aebfb3',rgb:[174,191,179],strength:.10,particles:['dust']}),
rare:Object.freeze({edge:'#79c6da',rgb:[121,198,218],strength:.24,particles:['glitter']}),
epic:Object.freeze({edge:'#b89ae7',rgb:[184,154,231],strength:.38,particles:['spiral','glitter']}),
legendary:Object.freeze({edge:'#e5bf72',rgb:[229,191,114],strength:.51,particles:['embers','sparks']}),
mythic:Object.freeze({edge:'#f0d47a',rgb:[240,212,122],strength:.63,particles:[]})
});
root.kunRarityEffectPolicy=rarity=>Object.hasOwn(tiers,rarity)?tiers[rarity]:tiers.common;
const states=new Map();
const src=d.currentScript?.src;let engines=null;
const media=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
const uid=()=>root._currentUser?.uid||'guest';
function load(){return engines??=(import(new URL('../vendor/rarity-v95/engines.mjs?rev=95',src).href).catch(()=>null))}
const alive=s=>states.get(s.overlay)===s&&s.overlay.isConnected&&!s.overlay.classList.contains('closing')&&s.owner===uid();
function make(cls,where){const node=d.createElement('span');node.className=cls;node.setAttribute('aria-hidden','true');where.append(node);return node;}
function stop(s){if(!s)return;states.delete(s.overlay);s.observer?.disconnect();s.controller.abort();s.cinema?.();s.shader?.dispose();s.engine?.clearEffects(s.particles);s.particles?.remove();s.ink.remove();s.paper.remove();s.border.remove();s.face.classList.remove('kr95-material');s.face.style.removeProperty('--kr95-x');s.face.style.removeProperty('--kr95-y');s.face.style.removeProperty('--kr95-shine');s.control?.remove();}
root.kunRarityStop=overlay=>stop(states.get(overlay));
function reset(s){s.face.style.setProperty('--kr95-x','50%');s.face.style.setProperty('--kr95-y','50%');}
function pause(s){s.face.dataset.kr95Active='false';s.shader?.setSpeed(0);s.cinema?.();s.engine?.clearEffects(s.particles);s.layerArt?.style.removeProperty('transform');s.face.style.removeProperty('--kr95-shine');reset(s);}
function resume(s){s.face.dataset.kr95Active='true';s.shader?.setSpeed(.42);}
function setActive(s,on){s.enabled=on&&!media();s.control.setAttribute('aria-pressed',String(s.enabled));s.control.textContent=s.enabled?'Эффекты карточки: вкл.':'Эффекты карточки: выкл.';if(s.enabled&&!d.hidden)resume(s);else pause(s);}
root.kunRarityMount=function(overlay,card,opts={}){
 if(!overlay||!card?.id||!overlay.isConnected||states.has(overlay))return false;
 try{if(typeof collectionOwnedCardIds!=='function'||!collectionOwnedCardIds().has(card.id))return false;}catch(_){return false;}
 const face=opts.mythic?overlay.querySelector('.km-final'):overlay.querySelector('.chest-card-wrapper .chest-card');
 if(!face||face.hidden)return false;
 const policy=root.kunRarityEffectPolicy(card.rarity);
 const tier=Object.hasOwn(tiers,card.rarity)?card.rarity:'common';
 const imageArea=opts.mythic?face:face.querySelector('.chest-card-art')||face;
 face.classList.add('kr95-material');face.dataset.kr95Tier=tier;face.style.setProperty('--kr95-edge',policy.edge);face.style.setProperty('--kr95-rgb',policy.rgb.join(','));face.style.setProperty('--kr95-power',String(policy.strength));face.style.setProperty('--kr95-duration',({common:13,rare:10,epic:8,legendary:6,mythic:5})[tier]+'s');
 const paper=make('kr95-paper',face),ink=make('kr95-ink',imageArea),border=make('kr95-border',face);
 border.style.backgroundImage='radial-gradient(transparent,transparent,'+policy.edge+',#fff4c4,transparent,transparent)';
 const holder=overlay.querySelector('.chest-card-wrapper'),particles=make('rco-fx-layer kr95-fx',holder||face);
 const control=d.createElement('button');control.type='button';control.className='kr95-toggle';control.setAttribute('aria-label','Переключить эффекты редкости');holder?.after(control);
 const controller=new AbortController(),s={overlay,face,ink,paper,border,particles,control,controller,owner:uid(),enabled:!media(),layerArt:imageArea.querySelector?.('img,svg')||null};
 states.set(overlay,s);
 control.addEventListener('click',()=>setActive(s,!s.enabled),{signal:controller.signal});
 face.addEventListener('pointermove',ev=>{if(!s.enabled||d.hidden)return;const r=face.getBoundingClientRect();const clamp=x=>Math.min(100,Math.max(0,x));face.style.setProperty('--kr95-x',clamp((ev.clientX-r.left)/r.width*100)+'%');face.style.setProperty('--kr95-y',clamp((ev.clientY-r.top)/r.height*100)+'%');},{passive:true,signal:controller.signal});
 for(const name of ['pointerleave','pointerup','pointercancel'])face.addEventListener(name,()=>reset(s),{passive:true,signal:controller.signal});
 setActive(s,s.enabled);
 s.observer=new MutationObserver(()=>{if(!alive(s))stop(s)});s.observer.observe(d.body,{childList:true,subtree:true});s.observer.observe(overlay,{attributes:true,attributeFilter:['class']});
 if(!s.enabled||d.hidden||(!opts.receipt&&['common','rare'].includes(tier)))return true;
 load().then(async engine=>{
  if(!engine||!alive(s)||!s.enabled||d.hidden)return;s.engine=engine;
  if(['epic','legendary','mythic'].includes(tier)){
   try{s.shader=new engine.ShaderMount(paper,engine.liquidMetalFragmentShader,{u_colorBack:[.05,.10,.08,1],u_colorTint:[...policy.rgb.map(x=>x/255),1],u_repetition:3.4,u_shiftRed:.12,u_shiftBlue:.10,u_softness:.38,u_distortion:.13,u_contour:.18,u_angle:35,u_shape:0,u_isImage:false,u_fit:2,u_scale:1,u_rotation:0,u_originX:.5,u_originY:.5,u_offsetX:0,u_offsetY:0,u_worldWidth:0,u_worldHeight:0},{alpha:true,antialias:false},.42,0,1,160000);}catch(_){paper.replaceChildren();}
  }
  if(opts.receipt&&tier!=='mythic'&&policy.particles.length){
    try{engine.playEffects(particles,policy.particles,{at:face,tone:policy.edge,accent:'#fff2c2',blend:'add'});}catch(_){}
    try{s.cinema=await engine.playCinema(v=>{s.layerArt?.style.setProperty('transform','translateX('+v.x+'%) scale('+v.zoom+')');face.style.setProperty('--kr95-shine',String(v.shine));},()=>alive(s)&&s.enabled&&!d.hidden);if(!alive(s)||!s.enabled||d.hidden)s.cinema?.();}catch(_){}
  }
 }).catch(()=>{});
 return true;
};
d.addEventListener('visibilitychange',()=>{for(const s of states.values())d.hidden?pause(s):s.enabled&&resume(s)});
root.addEventListener('pagehide',()=>{for(const s of [...states.values()])stop(s)});
root.addEventListener('kun:entry-ready',()=>{for(const s of [...states.values()])if(s.owner!==uid())stop(s)});
})(window);
