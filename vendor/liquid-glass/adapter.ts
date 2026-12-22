/* Adapted from Liquid Glass UI / GlassLens, MIT (see LICENSE). */
import {getGlassEngine,stepSpring,SPRINGS,lerp,clamp,surfaceColorOf,type GlassView} from './engine'
import {drawDom} from './dom-snapshot'

function install() {
 const nav=document.querySelector<HTMLElement>('.tab-bar')
 if(!nav || nav.dataset.kunGlassInstalled) return
 nav.dataset.kunGlassInstalled='1'
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const pill=document.createElement('span')
 pill.className='kun-liquid-pill';pill.setAttribute('aria-hidden','true')
 nav.prepend(pill)
 const canvas=document.createElement('canvas')
 canvas.className='kun-liquid-canvas';canvas.setAttribute('aria-hidden','true')
 nav.prepend(canvas)
 let engine:ReturnType<typeof getGlassEngine>=null, view:GlassView|null=null, ready=false, idlePending=false
 let frame=0, deadline=0, last=0, started=0, snapshotDirty=true, moving=false, prev:HTMLElement|null=null
 const sx={x:0,v:0}, sy={x:0,v:0}, sw={x:0,v:0}, sh={x:0,v:0}, swell={x:0,v:0}
 let goal={x:0,y:0,w:0,h:0}
 let pointer:number|null=null, dragTarget:HTMLElement|null=null, ignoreClickUntil=0
 let startX=0,startY=0,dragging=false
 const coarse=matchMedia('(pointer: coarse)')
 const tabs=()=>Array.from(nav!.querySelectorAll<HTMLElement>('.tab-item'))
 function nearest(clientX:number){
  return tabs().filter(el=>!el.hasAttribute('disabled')).reduce<HTMLElement|null>((best,el)=>{
   const center=(x:HTMLElement)=>{const r=x.getBoundingClientRect();return r.left+r.width/2}
   return !best||Math.abs(center(el)-clientX)<Math.abs(center(best)-clientX)?el:best
  },null)
 }
 function resetDrag(){
  const id=pointer;pointer=null;dragTarget=null;dragging=false;
  delete nav!.dataset.kunGlassDrag;tabs().forEach(el=>delete el.dataset.kunGlassPreview)
  if(id!==null&&nav!.hasPointerCapture(id))nav!.releasePointerCapture(id)
 }
 function updateDrag(e:PointerEvent){
  const next=nearest(e.clientX);if(!next)return;
  dragTarget=next;
  tabs().forEach(el=>{if(el===next)el.dataset.kunGlassPreview='1';else delete el.dataset.kunGlassPreview})
  nav!.dataset.kunGlassDrag=next.dataset.tab||'';
  nav!.dataset.kunGlassSlide='1';delete nav!.dataset.kunGlassGpu;
  const b=box(next),r=nav!.getBoundingClientRect(),first=box(tabs()[0]),lastBox=box(tabs().at(-1)!);
  place({...b,x:Math.max(first.x,Math.min(lastBox.x,e.clientX-r.left-nav!.clientLeft))})
 }
 function endDrag(e:PointerEvent,commit:boolean){
  if(e.pointerId!==pointer)return;
  if(commit&&dragging)updateDrag(e)
  const wasDragging=dragging;
  const rect=nav!.getBoundingClientRect();
  const next=commit&&e.clientY>=rect.top-24&&e.clientY<=rect.bottom+24&&e.clientX>=rect.left-24&&e.clientX<=rect.right+24?dragTarget:null;
  e.preventDefault();ignoreClickUntil=performance.now()+500;
  resetDrag();
  if(wasDragging){clear();if(next&&next!==selected())next.click();sync(false)}
  else if(next&&next!==selected())next.click();
 }
 nav.addEventListener('pointerdown',e=>{
  if(!enabled()||!e.isPrimary||e.button!==0||pointer!==null||!((e.target as Element).closest('.tab-item')))return;
  e.preventDefault();pointer=e.pointerId;startX=e.clientX;startY=e.clientY;dragTarget=nearest(e.clientX);nav!.setPointerCapture(e.pointerId)
 },{passive:false});
 nav.addEventListener('pointermove',e=>{if(e.pointerId===pointer){e.preventDefault();if(!dragging&&Math.hypot(e.clientX-startX,e.clientY-startY)>6){dragging=true;clear()}if(dragging)updateDrag(e)}},{passive:false});
 nav.addEventListener('pointerup',e=>endDrag(e,true),{passive:false});
 nav.addEventListener('pointercancel',e=>endDrag(e,false),{passive:false});
 nav.addEventListener('lostpointercapture',e=>{if(e.pointerId===pointer){resetDrag();sync(false)}});
 nav.addEventListener('click',e=>{if(e.isTrusted&&e.detail!==0&&performance.now()<ignoreClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);

 function selected(){return nav!.querySelector<HTMLElement>('.tab-item.active')}
 function enabled(){return document.body.classList.contains('glass-on')&&!media.matches&&!document.hidden}
 function box(el:HTMLElement){return {x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2,w:el.offsetWidth,h:el.offsetHeight}}
 function paint(){const w=sw.x*(1+swell.x*.09),h=sh.x*(1+swell.x*.15);pill.style.width=w+'px';pill.style.height=h+'px';pill.style.transform='translate3d('+(sx.x-w/2)+'px,'+(sy.x-h/2)+'px,0)'}
 function clear(){
  cancelAnimationFrame(frame);clearTimeout(deadline);deadline=0;frame=0;moving=false;last=0;started=0;
  delete nav!.dataset.kunGlassSlide;delete nav!.dataset.kunGlassGpu;
  if(view){view.dirty=true;engine?.wake()}
 }
 function place(b:typeof goal){sx.x=b.x;sy.x=b.y;sw.x=b.w;sh.x=b.h;sx.v=sy.v=sw.v=sh.v=swell.v=0;swell.x=0;paint()}
 function gpu(){
  idlePending=false;
  if(ready||!enabled()||moving||coarse.matches||pointer!==null) return;ready=true
  try{
   const before=performance.now();engine=getGlassEngine();const ctx=canvas.getContext('2d')
   if(!engine||!ctx)return;
   // Slow GPU setup is not worth delaying the page; leave the CSS lens available.
   if(performance.now()-before>150){engine=null;return}
   view={canvas,ctx,visible:true,dirty:false,
     step:()=>false,
     lens:()=>{
      if(!moving||!enabled()||!nav!.offsetWidth)return null
      const w=nav!.offsetWidth,h=nav!.offsetHeight,pt=9,p=clamp(swell.x);
      const bg=engine!.resolveColor(getComputedStyle(document.body).getPropertyValue('--ku-fluid-fill')||'#204237');
      const surface=engine!.resolveColor(surfaceColorOf(nav));
      const origin=nav!.getBoundingClientRect();
      return {left:-pt,top:-pt,width:w+2*pt,height:h+2*pt,unit:Math.max(.15,sh.x/80),cx:sx.x+pt,cy:sy.x+pt,hx:Math.max(1,sw.x/2*(1+.09*p)),hy:Math.max(1,sh.x/2*(1+.15*p)),radius:Math.min(14,sh.x/2),bodyX:0,bevel:22,shadow:0.05,shadowSoftness:18,shadowOffset:7,strength:.6*p,color:[bg[0],bg[1],bg[2]],surface:[surface[0],surface[1],surface[2]],edgeClear:0,borderAlpha:.35,borderWidth:.8,
       refraction:{paint:(back)=>{if(!snapshotDirty)return false;snapshotDirty=false;back.translate(pt,pt);drawDom(back,nav!,{origin,skip:el=>el===canvas||el===pill,onStale:()=>{if(view&&moving){snapshotDirty=true;view.dirty=true;engine?.wake()}},cacheKey:document.body.className})},refract:lerp(2,17,p),magnify:.07*p,dispersion:.035*p,blurCenter:1,blurEdge:2,frost:1-p*.65},cursorLight:false,pointerLight:false,screenX:origin.left+sx.x,screenY:origin.top+sy.x}
     },
     drawn:()=>{if(moving&&enabled())nav!.dataset.kunGlassGpu='1'},
     lost:()=>{delete nav!.dataset.kunGlassGpu;view=null;engine=null}
   }
   engine.add(view)
  }catch{view=null;engine=null}
 }
 function prime(){
  if(!enabled()||ready||idlePending||moving||coarse.matches||pointer!==null)return;idlePending=true;
  if('requestIdleCallback' in window)window.requestIdleCallback(gpu);else window.setTimeout(gpu,250);
 }
 function step(t:number){
  frame=0
  if(!enabled()||!selected()||!nav!.offsetWidth){clear();return}
  if(started && t-started>700){clear();place(goal);prime();return}
  const elapsed=last?(t-last)/1000:1/60;
  if(elapsed>.12&&view){try{engine?.remove(view)}catch{}view=null;engine=null;delete nav!.dataset.kunGlassGpu}
  const dt=Math.max(.001,Math.min(.12,elapsed));last=t
  const mx=stepSpring(sx,goal.x,SPRINGS.slide,dt)
  const my=stepSpring(sy,goal.y,SPRINGS.slide,dt)
  const mw=stepSpring(sw,goal.w,SPRINGS.slide,dt)
  const mh=stepSpring(sh,goal.h,SPRINGS.slide,dt)
  const a=stepSpring(swell,Math.abs(sx.x-goal.x)>goal.w*.12?1:0,SPRINGS.press,dt)
  paint()
  if(view){view.dirty=true;engine?.wake()}
  if(mx||my||mw||mh||a){frame=requestAnimationFrame(step)}else{clear();place(goal);prime()}
 }
 function sync(animate:boolean){
  if(pointer!==null){if(enabled()){if(dragging)return}else resetDrag()}
  const next=selected(), old=prev
  prev=next
  if(!next){clear();return}
  goal=box(next)
  if(!enabled()||!animate||!old||!goal.w||!goal.h){clear();place(goal);prime();return}
  if(next===old){prime();return}
  if(!moving) place(box(old))
  moving=true;started=performance.now();snapshotDirty=true;nav!.dataset.kunGlassSlide='1';clearTimeout(deadline);deadline=window.setTimeout(()=>{if(moving){clear();place(goal);prime()}},700)
  if(!frame){last=0;frame=requestAnimationFrame(step)}
 }
 const mutation=new MutationObserver(records=>{
  if(records.some(r=>r.target===document.body)){sync(false);return}
  sync(true)
 })
 mutation.observe(document.body,{attributes:true,attributeFilter:['class']})
 mutation.observe(nav,{subtree:true,attributes:true,attributeFilter:['class']})
 const resize=new ResizeObserver(()=>sync(false));resize.observe(nav)
 nav.querySelectorAll('.tab-item').forEach(el=>resize.observe(el))
 media.addEventListener?.('change',()=>sync(false))
 document.addEventListener('visibilitychange',()=>sync(false))
 window.addEventListener('orientationchange',()=>sync(false))
 sync(false)
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install()
