import {getPosition} from 'suncalc';
import Granim from 'granim';

// Visual only. This module reads the active prayer location and UTC instant,
// never writes the schedule, prayer settings, prayer clock, or notifications.
const palettes={dawn:['#3b527c','#d9988b','#f4d6a5'],day:['#589abc','#95c7d2','#faecc1'],sunset:['#3b567e','#cf736d','#ffd18a'],twilight:['#192e50','#6e6c94','#c99287'],night:['#071b32','#1c3958','#42676c']};
const states=Object.fromEntries(Object.entries(palettes).map(([k,p])=>[k,{gradients:[p,p],transitionSpeed:1,loop:false}]));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function getSolarVisualState(now,context){
 if(!context||typeof context.lat!=='number'||typeof context.lng!=='number'||!Number.isFinite(context.lat)||!Number.isFinite(context.lng)||Math.abs(context.lat)>90||Math.abs(context.lng)>180||typeof context.tz!=='string')return null;
 const date=new Date(now);if(!Number.isFinite(date.getTime()))return null;
 try{new Intl.DateTimeFormat('en-GB',{timeZone:context.tz}).format(date);}catch(_){return null;}
 const solar=getPosition(date,context.lat,context.lng),previous=getPosition(new Date(date.getTime()-5*60000),context.lat,context.lng);
 if(!Number.isFinite(solar.altitude)||!Number.isFinite(solar.azimuth))return null;
 const rising=solar.altitude>=previous.altitude,alt=solar.altitude;
 const phase=alt< -12?'night':rising&&alt<6?'dawn':alt>=6?'day':alt>=-2?'sunset':'twilight';
 return {phase,altitude:alt,azimuth:solar.azimuth,x:clamp(50+(solar.azimuth-180)*(80/180),6,94),y:clamp(63-alt*.48,8,90),visible:alt>=-.7,glow:clamp((alt+10)/12,0,1)};
}
function mount(){
 const d=document,hero=d.querySelector('.em-home-hero');if(!hero||hero.querySelector('.kun-sun-scene'))return;
 const home=d.getElementById('homeScreen');if(!home)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const scene=d.createElement('div');scene.className='kun-sun-scene';scene.hidden=true;scene.setAttribute('aria-hidden','true');
 scene.innerHTML='<canvas class="kun-sun-gradient"></canvas><div class="kun-sun-stars"></div><div class="kun-sun-glow"></div><div class="kun-sun-disc"></div><svg class="kun-sun-mountains" viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="kunSunNear95" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#28594a"/><stop offset="1" stop-color="#12382f"/></linearGradient></defs><path d="M0 113L43 92 70 99 118 46 148 72 182 12 203 32 222 26 268 78 296 54 330 88 365 68 400 98V180H0Z" fill="#527e77" opacity=".8"/><path d="M118 46L141 68 149 64 148 72 182 12 198 30 203 32 222 26 254 62 235 58 222 40 205 46 180 31 171 56 154 82Z" fill="#eff3db" opacity=".72"/><path d="M0 128L41 95 75 119 111 92 142 122 194 74 245 118 290 90 325 109 366 91 400 115V180H0Z" fill="#356556"/><path d="M0 145C40 128 76 129 116 144S198 139 233 131 315 126 400 150V180H0Z" fill="url(#kunSunNear95)"/><g fill="#e1dbc0" stroke="#1b473c" stroke-width="1.2"><path d="M262 145v-30h13v30M315 145v-32h12v32"/><path d="M264 115v-17l5-6 5 6v17M317 113V96l4-7 5 7v17"/><path d="M269 93v-7m52 3v-6"/><path d="M273 128h43v17h-43z"/><path d="M279 128c0-22 30-22 30 0z"/><path d="M294 107v-7"/><path d="M290 144v-10q4-6 8 0v10" fill="#4a7663"/></g><path d="M0 168q50-22 88 3 35-5 65 9H0zm400-5q-52-28-86 7-25 0-43 10h129z" fill="#123d31"/></svg>';
 hero.prepend(scene);
 const canvas=scene.querySelector('canvas');let granim=null,lastPhase='',lastKey='',visible=false,raf=0,sceneInView=true;
 function pause(){granim?.pause();}
 function hide(){
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(!scene.hidden)scene.hidden=true;
  delete hero.dataset.sunSceneActive;visible=false;lastKey='';pause();
 }
 function makeGradient(phase){
  if(granim)return;
  try{
   if(!canvas.getContext('2d'))throw Error('No 2D context');
   granim=new Granim({element:canvas,direction:'top-bottom',defaultStateName:phase,states,stateTransitionSpeed:reduced.matches?1:900,isPausedWhenNotInView:false,onEnd(){granim?.pause();}});
   lastPhase=phase;
  }catch(_){granim=null;canvas.hidden=true;}
 }
 function refresh(){
  raf=0;
  if(hero.dataset.scene!=='live-gradient'||d.hidden||home.classList.contains('hidden')||!sceneInView||!hero.getClientRects().length){hide();return;}
  const context=window.kunPrayerVisualContext?.(),now=Date.now();
  if(!context){hide();return;}
  const key=[context.lat,context.lng,context.tz,Math.floor(now/60000)].join('|');
  if(visible&&lastKey===key)return;
  const value=getSolarVisualState(now,context);if(!value){hide();return;}
  const showing=!visible;visible=true;lastKey=key;hero.dataset.sunSceneActive='true';scene.hidden=false;
  scene.dataset.phase=value.phase;scene.style.setProperty('--ks-x',value.x+'%');scene.style.setProperty('--ks-y',value.y+'%');scene.style.setProperty('--ks-visible',value.visible?'1':'0');scene.style.setProperty('--ks-glow',String(value.glow));
  makeGradient(value.phase);
  if(granim){if(showing)granim.setSizeAttributes();if(lastPhase!==value.phase){granim.stateTransitionSpeed=reduced.matches?1:900;granim.changeState(value.phase);lastPhase=value.phase;}else if(showing&&granim.isPaused&&granim.progress<granim.activetransitionSpeed)granim.play();}
 }
 // Existing scheduler events may be emitted each second. Only recompute per
 // minute, on selected city change, or when returning to this screen.
 function schedule(){if(!raf)raf=requestAnimationFrame(refresh);}
 d.addEventListener('kunmusliman:prayer-times',schedule);d.addEventListener('kunmusliman:prayer-scene',schedule);d.addEventListener('visibilitychange',()=>{if(d.hidden)hide();else schedule();});window.addEventListener('pageshow',schedule);window.addEventListener('pagehide',hide);
 new MutationObserver(schedule).observe(hero,{attributes:true,attributeFilter:['data-scene']});
 new MutationObserver(schedule).observe(home,{attributes:true,attributeFilter:['class']});
 if('IntersectionObserver' in window)new IntersectionObserver(records=>{sceneInView=records.some(r=>r.isIntersecting);schedule();}).observe(hero);
 reduced.addEventListener('change',()=>{lastKey='';if(granim)granim.stateTransitionSpeed=reduced.matches?1:900;schedule();});
 schedule();
}
if(typeof document!=='undefined'){
 // A deferred ES module executes while readyState is interactive, BEFORE the
 // classic Emerald DOMContentLoaded boot creates the hero. Try both phases.
 mount();
 if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',mount,{once:true});
}

// v97: separate, decorative Azkar surface using the same actual SunCalc +
// Granim libraries. The selected azkar pack changes the visual palette, not the
// schedule, prayer settings, reading data, or reward day. No geometry animation.
const azkarPalettes={
 morning:{dawn:['#9cb9be','#f5d6a5'],day:['#b5dfcd','#f5e6b5'],sunset:['#c9b9bd','#efd29d'],twilight:['#9baec7','#e7c2b9'],night:['#7294a5','#c6d6c6'],fallback:['#b5dfcd','#f5e6b5']},
 evening:{dawn:['#a4a8cc','#e8c1aa'],day:['#9cb3cc','#e2c6af'],sunset:['#7c89bb','#e6b2ac'],twilight:['#536b9a','#b79ebe'],night:['#344e77','#8da4a6'],fallback:['#768bb7','#cdb0c7']}
};
const azkarStates=Object.fromEntries(Object.entries(azkarPalettes).flatMap(([pack,phases])=>Object.entries(phases).map(([phase,p])=>[pack+'-'+phase,{gradients:[p,p],transitionSpeed:1,loop:false}])));
export function getAzkarSolarState(now,context,pack){
 const phase=getSolarVisualState(now,context)?.phase||'fallback';
 return (pack==='evening'?'evening':'morning')+'-'+phase;
}
function mountAzkarSolar(){
 const module=document.getElementById('module-azkar');
 if(!module||module.dataset.az97SolarMounted)return;
 module.dataset.az97SolarMounted='true';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let canvas=null,gradient=null,last='',lastVisualKey='',raf=0,visible=false;
 function pause(){gradient?.pause();visible=false;}
 function refresh(){
  raf=0;
  const segment=module.querySelector('.az97-segment'),next=segment?.querySelector('canvas');
  const reading=module.querySelector('#azkarContent');
  if(document.hidden||!module.classList.contains('active')||!next||!segment.getClientRects().length||reading?.style.display==='none'){pause();return;}
  if(next!==canvas){
   gradient?.destroy();gradient=null;canvas=next;last='';lastVisualKey='';visible=false;
  }
  const now=Date.now(),context=window.kunPrayerVisualContext?.(),visualKey=[segment.dataset.pack,context?.lat,context?.lng,context?.tz,Math.floor(now/60000)].join('|');
  // Embla changes transforms at frame rate; compute the actual solar phase only
  // once per minute, after a pack/location change, or upon returning.
  if(visible&&lastVisualKey===visualKey)return;
  lastVisualKey=visualKey;const key=getAzkarSolarState(now,context,segment.dataset.pack);
  segment.dataset.solarState=key;
  try{
   if(!gradient){
    if(!canvas.getContext('2d'))throw Error('No 2D context');
    gradient=new Granim({element:canvas,direction:'left-right',defaultStateName:key,states:azkarStates,stateTransitionSpeed:reduced.matches?1:850,isPausedWhenNotInView:false,onEnd(){gradient?.pause();}});
    last=key;
   }else{
    if(!visible)gradient.setSizeAttributes();
    if(last!==key){gradient.stateTransitionSpeed=reduced.matches?1:850;gradient.changeState(key);last=key;}
    else if(!visible&&gradient.isPaused&&gradient.progress<gradient.activetransitionSpeed)gradient.play();
   }
   canvas.hidden=false;visible=true;
  }catch(_){canvas.hidden=true;gradient?.destroy();gradient=null;}
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(refresh);}
 new MutationObserver(schedule).observe(module,{subtree:true,childList:true,attributes:true,attributeFilter:['class','data-pack','style']});
 document.addEventListener('kunmusliman:prayer-times',schedule);
 document.addEventListener('visibilitychange',()=>document.hidden?pause():schedule());
 window.addEventListener('pageshow',schedule);window.addEventListener('pagehide',pause);
 reduced.addEventListener('change',()=>{if(gradient)gradient.stateTransitionSpeed=reduced.matches?1:850;schedule();});
 setInterval(schedule,60000);schedule();
}
if(typeof document!=='undefined'){
 mountAzkarSolar();
 if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',mountAzkarSolar,{once:true});
}
