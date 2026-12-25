/* Approved physical GLB preview, original CSS chest retained as fallback.
 * Presentation only. Never spends, draws, awards, saves or changes history. */
(function(root){
'use strict';
const d=root?.document;
const TYPES=new Set(['wooden','silver','gold','emerald','sapphire']);
const COLORS=Object.freeze({
 wooden:{jade:[.22,.065,.016],panel:[.38,.13,.03],dark:[.075,.022,.005],gold:[.42,.22,.07],bright:[.73,.45,.15],brown:[.16,.06,.02],velvet:[.09,.025,.007],gem:[.12,.06,.025],bodyMetal:0,bodyRough:.78},
 silver:{jade:[.065,.105,.13],panel:[.13,.19,.23],dark:[.018,.027,.04],gold:[.64,.70,.76],bright:[.91,.96,1],brown:[.22,.30,.34],velvet:[.02,.04,.055],gem:[.095,.20,.25],bodyMetal:.42,bodyRough:.37},
 gold:{jade:[.035,.13,.105],panel:[.065,.21,.17],dark:[.015,.043,.033],gold:[.94,.66,.17],bright:[1,.84,.42],brown:[.31,.15,.025],velvet:[.065,.028,.007],gem:[.58,.26,.027],bodyMetal:.42,bodyRough:.29},
 emerald:{jade:[.020,.18,.104],panel:[.033,.245,.144],dark:[.012,.065,.045],gold:[.83,.56,.165],bright:[1,.76,.32],brown:[.29,.145,.036],velvet:[.007,.032,.024],gem:[.018,.36,.19],bodyMetal:.42,bodyRough:.27},
 sapphire:{jade:[.018,.055,.18],panel:[.026,.105,.30],dark:[.008,.018,.065],gold:[.49,.62,.77],bright:[.8,.90,1],brown:[.14,.24,.39],velvet:[.01,.018,.055],gem:[.027,.20,.58],bodyMetal:.4,bodyRough:.28}
});
const MATERIALS=Object.freeze({'Deep jade enamel':'jade','Polished emerald':'panel','Shadow green':'dark','Brushed antique brass':'gold','Gold highlights':'bright','Dark bronze':'brown','Velvet lining':'velvet','Emerald inlay':'gem'});
const valid=(type)=>TYPES.has(type);
const paletteFor=type=>valid(type)?COLORS[type]:null;
if(typeof module==='object'&&module.exports)module.exports={paletteFor,MATERIALS};
if(!d)return;
const src=d.currentScript?.src||new URL('./js/modules/chest-model-viewer-v98.js',location.href).href;
const lib=new URL('../vendor/chest-model-viewer-v98/model-viewer.min.js?rev=98',src).href;
const glb=new URL('../../images/emerald/treasure-chest-v98.glb?rev=98',src).href;
let engine=null,webgl=null,active=null;
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
function supportsGL(){
 if(webgl!==null)return webgl;
 try{const c=d.createElement('canvas'),ctx=c.getContext('webgl2',{failIfMajorPerformanceCaveat:false});webgl=!!ctx;ctx?.getExtension('WEBGL_lose_context')?.loseContext();}catch{webgl=false;}
 return webgl;
}
function loadEngine(){
 if(!supportsGL())return Promise.resolve(false);
 if(root.customElements?.get('model-viewer'))return Promise.resolve(true);
 return engine??=import(lib).then(()=>!!root.customElements?.get('model-viewer')).catch(()=>false);
}
function applyPalette(v,type){
 const p=paletteFor(type);if(!p||!v.model?.materials)return false;
 try{
  let matched=0;
  for(const mat of v.model.materials){const k=MATERIALS[mat.name];if(!k)continue;matched++;const pbr=mat.pbrMetallicRoughness;pbr.setBaseColorFactor([...p[k],1]);
   if(k==='jade'||k==='panel'){pbr.setMetallicFactor(p.bodyMetal);pbr.setRoughnessFactor(p.bodyRough);}
  }
  return matched===Object.keys(MATERIALS).length;
 }catch{return false;}
}
function setTime(v,n){
 if(!v||!(v.duration>0))return;
 v.pause();v.currentTime=Math.max(0,Math.min(v.duration-.005,v.duration*n));
}
function stop(s){
 if(!s||s.stopped)return;s.stopped=true;if(active===s)active=null;
 s.observer?.disconnect();s.removal?.disconnect();s.mql?.removeEventListener?.('change',s.motionChange);
 clearTimeout(s.timer);if(s.raf)cancelAnimationFrame(s.raf);
 s.viewer?.pause?.();s.viewer?.remove();s.host?.classList.remove('kun-glb-ready');
 s.dialog?.close?.();s.dialog?.remove();
 if(s.restoreFocus?.isConnected&&s.preview)try{s.restoreFocus.focus({preventScroll:true});}catch{}
}
function alive(s){return active===s&&!s.stopped&&s.host.isConnected&&s.overlay.isConnected&&!s.overlay.classList.contains('closing')&&(!s.stage||!s.stage.classList.contains('chest-stage-revealed'));}
function animate(s,to,duration){
 if(s.raf)cancelAnimationFrame(s.raf);s.raf=0;const v=s.viewer;if(!s.ready||!v)return;
 const from=v.duration>0?v.currentTime/v.duration:0;const start=performance.now();
 if(reduced()||duration<=0){setTime(v,to);return;}
 const tick=t=>{if(!alive(s)||d.hidden)return;let n=Math.min(1,(t-start)/duration);setTime(v,from+(to-from)*(n*n*(3-2*n)));if(n<1)s.raf=requestAnimationFrame(tick);else s.raf=0;};
 s.raf=requestAnimationFrame(tick);
}
function phase(s){
 if(!alive(s)){stop(s);return;}
 if(!s.ready){if(!s.stage.classList.contains('chest-stage-shaking'))stop(s);return;}
 if(s.stage.classList.contains('chest-stage-flight')){if(!s.opened){s.opened=true;}animate(s,1,0);}
 else if(s.stage.classList.contains('chest-stage-opening')&&!s.opened){s.opened=true;animate(s,1,425);}
}
function mountNative(s){
 // The CSS geometry stays in place until the GLB and its animation are genuinely ready.
 if(!alive(s))return;
 void loadEngine().then(ok=>{
  if(!ok||!alive(s)||(!s.preview&&(!s.stage.classList.contains('chest-stage-shaking')||reduced()))){if(s.preview&&alive(s))s.label.textContent='Доступен обычный просмотр';else if(!s.preview)stop(s);return;}
  const v=d.createElement('model-viewer');v.className='kun-glb-viewer';s.viewer=v;
  v.setAttribute('alt','Объёмный сундук');v.setAttribute('loading','eager');v.setAttribute('reveal','manual');v.setAttribute('animation-name','OpenLid');v.setAttribute('camera-orbit','35deg 67deg 5.6m');v.setAttribute('camera-target','0m .96m 0m');v.setAttribute('field-of-view','38deg');v.setAttribute('shadow-intensity','.7');v.setAttribute('shadow-softness','.85');v.setAttribute('exposure','1.04');
  if(s.preview){v.setAttribute('camera-controls','');v.setAttribute('disable-pan','');v.setAttribute('touch-action','pan-y');}
  v.addEventListener('load',()=>{
   if(v!==s.viewer||!v.isConnected)return;
   if(!alive(s)||(!s.preview&&(!s.stage.classList.contains('chest-stage-shaking')||reduced()))){stop(s);return;}
   if(!v.availableAnimations?.includes('OpenLid')||!(v.duration>0)||!applyPalette(v,s.type)){
    if(s.preview){v.remove();s.viewer=null;s.label.textContent='Доступен обычный просмотр';}else stop(s);return;
   }
   clearTimeout(s.timer);s.ready=true;s.host.classList.add('kun-glb-ready');v.dismissPoster();setTime(v,Number(s.opened));
   if(s.preview){s.label.textContent='3D-модель · проведите пальцем';s.reset.disabled=false;}
  },{once:true});
  v.addEventListener('error',()=>{if(v!==s.viewer)return;if(s.preview&&alive(s)){v.remove();s.viewer=null;s.host.classList.remove('kun-glb-ready');s.ready=false;s.reset.disabled=true;s.label.textContent='Доступен обычный просмотр';}else stop(s);},{once:true});
  s.host.append(v);v.setAttribute('src',glb);
  if(s.preview)s.timer=setTimeout(()=>{if(!s.ready&&alive(s)){v.remove();s.viewer=null;s.label.textContent='Доступен обычный просмотр';}},9000);
 });
}
function watch(s){
 s.removal=new MutationObserver(()=>{if(!alive(s))stop(s);});
 s.removal.observe(d.body,{childList:true,subtree:true});
}
const names={wooden:'Деревянный',silver:'Серебряный',gold:'Золотой',emerald:'Изумрудный',sapphire:'Сапфировый'};
function preview(overlay,trigger,type){
 if(!overlay?.isConnected||!valid(type))return false;
 if(active)stop(active);
 const dlg=d.createElement('dialog');dlg.className='kun-glb-dialog';dlg.setAttribute('aria-labelledby','kunGlbTitle');
 dlg.innerHTML='<header><div><small>ПРОСМОТР · БЕЗ СПИСАНИЯ</small><h2 id="kunGlbTitle">'+names[type]+' сундук</h2></div><button type="button" class="kun-glb-close" data-kun-haptic="selection" aria-label="Закрыть просмотр">×</button></header>'+
 '<div class="kun-glb-preview-art"><div class="kun-glb-static">'+(root.renderKunChestModel?.(type,{large:true,animated:true})||'')+'</div></div>'+
 '<p class="kun-glb-label" role="status">Загружается 3D · можно продолжать просмотр</p>'+
 '<div class="kun-glb-controls"><button type="button" class="kun-glb-demo" data-kun-haptic="selection" aria-expanded="false">Пробное открытие</button><button type="button" class="kun-glb-reset" data-kun-haptic="selection" title="Вернуть ракурс" aria-label="Вернуть ракурс" disabled>↺</button></div><p class="kun-glb-note">Только просмотр. Звёзды не расходуются.</p>';
 d.body.append(dlg);const host=dlg.querySelector('.kun-glb-preview-art'),label=dlg.querySelector('.kun-glb-label'),reset=dlg.querySelector('.kun-glb-reset'),demo=dlg.querySelector('.kun-glb-demo');
 const s={preview:true,overlay,host,dialog:dlg,restoreFocus:trigger,type,label,reset,opened:false,ready:false};active=s;
 dlg.addEventListener('cancel',e=>{e.preventDefault();stop(s);});dlg.addEventListener('close',()=>stop(s),{once:true});dlg.querySelector('.kun-glb-close').addEventListener('click',()=>stop(s));
 dlg.addEventListener('click',e=>{if(e.target===dlg)stop(s);});dlg.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();stop(s);}});
 demo.addEventListener('click',()=>{if(!alive(s))return;s.opened=!s.opened;host.classList.toggle('chest-stage-opening',s.opened);demo.setAttribute('aria-expanded',String(s.opened));demo.textContent=s.opened?'Закрыть крышку':'Пробное открытие';animate(s,Number(s.opened),650);});
 reset.addEventListener('click',()=>{if(!s.ready)return;const v=s.viewer;v.cameraOrbit='35deg 67deg 5.6m';v.cameraTarget='0m .96m 0m';v.fieldOfView='38deg';v.jumpCameraToGoal();});
 try{dlg.showModal();}catch{stop(s);return false;}
 watch(s);mountNative(s);return true;
}
root.kunChestViewerSelector=function(overlay){
 if(!overlay?.isConnected||overlay.dataset.kunGlbSelector)return false;overlay.dataset.kunGlbSelector='1';
 for(const host of overlay.querySelectorAll('.chest-svg-wrapper[data-chest-model]')){
  const type=host.dataset.chestModel;if(!valid(type))continue;host.classList.add('kun-glb-trigger');host.setAttribute('role','button');host.setAttribute('aria-haspopup','dialog');host.dataset.kunHaptic='selection';host.tabIndex=0;host.setAttribute('aria-label','Посмотреть 3D: '+names[type]+' сундук');
  const badge=d.createElement('span');badge.className='kun-glb-badge';badge.textContent='3D';badge.setAttribute('aria-hidden','true');host.append(badge);
  host.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();preview(overlay,host,type);});
  host.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();preview(overlay,host,type);}});
 }
 // Download shared engine once without creating four model-viewer elements.
 if(!reduced()&&!d.hidden)void loadEngine();
 return true;
};
root.kunChestViewerOpening=function(overlay,type){
 if(!overlay?.isConnected||!valid(type)||reduced()||d.hidden)return false;
 const stage=overlay.querySelector('.chest-opening-stage'),host=stage?.querySelector('.chest-svg-large');
 if(!stage||!host||!stage.classList.contains('chest-stage-shaking'))return false;
 if(active)stop(active);
 const s={preview:false,overlay,stage,host,type,opened:false,ready:false};active=s;
 s.observer=new MutationObserver(()=>phase(s));s.observer.observe(stage,{attributes:true,attributeFilter:['class']});s.observer.observe(overlay,{attributes:true,attributeFilter:['class']});
 s.mql=root.matchMedia?.('(prefers-reduced-motion: reduce)');s.motionChange=e=>{if(e.matches)stop(s)};s.mql?.addEventListener?.('change',s.motionChange);
 watch(s);mountNative(s);return true;
};
root.kunChestViewerStop=function(overlay){if(active?.overlay===overlay)stop(active);};
d.addEventListener('visibilitychange',()=>{if(d.hidden&&active)stop(active);});
root.addEventListener('pagehide',()=>{if(active)stop(active);});
root.addEventListener('kun:entry-ready',()=>{if(active)stop(active);});
})(typeof window==='object'?window:null);
