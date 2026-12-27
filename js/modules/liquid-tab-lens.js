/* Visual-only lens observes the existing navigation and scrub state. No synthetic input or route handlers. */
(()=>{
'use strict';
const d=document,html=d.documentElement;
function mount(){
 const nav=d.querySelector('nav.tab-bar'),tabs=nav&&[...nav.querySelectorAll('.tab-item')];
 if(!nav||!tabs.length||nav.classList.contains('km-liquid-ready'))return;
 const lens=d.createElement('span');lens.className='km-liquid-lens';lens.setAttribute('aria-hidden','true');nav.prepend(lens);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),transparency=matchMedia('(prefers-reduced-transparency: reduce)');
 const glass=()=>!transparency.matches&&html.dataset.kunGlass!=='off'&&!html.classList.contains('km-solid');
 const springEase=()=>getComputedStyle(html).getPropertyValue('--kun-motion-rebound').trim()||'ease-out';
 const animate=()=>glass()&&!reduced.matches&&!html.classList.contains('km-still')&&typeof lens.animate==='function';
 let running=null,goal=null,span=0,geometry='',scrubbing=false;
 const transform=(x,sx=1,sy=1)=>'translate3d('+x+'px,0,0) scale('+sx+','+sy+')';
 function sync(force=false){
   const active=tabs.findIndex(t=>t.classList.contains('active'));
   if(active<0)return;
   const box=nav.getBoundingClientRect(),first=tabs[0].getBoundingClientRect(),last=tabs[tabs.length-1].getBoundingClientRect();
   if(box.width===0||first.width===0)return;
   const unit=(last.left-first.left)/Math.max(1,tabs.length-1)||first.width;
   const width=Math.max(42,unit-8),base=first.left-box.left+4;
   let scrub=nav.classList.contains('km-scrub'),slot=scrub?Number(nav.style.getPropertyValue('--km-travel')):active;
   if(!Number.isFinite(slot))slot=active;
   const next=base+unit*Math.max(0,Math.min(tabs.length-1,slot));
   const signature=[box.width.toFixed(2),unit.toFixed(2),glass()].join(':');
   const resize=signature!==geometry;geometry=signature;
   if(resize){span=width;lens.style.width=width+'px'}
   lens.style.visibility='visible';
   if(!resize&&!force&&goal===next&&scrubbing===scrub)return;
   let from=goal==null?next:goal,previous=scrub?'none':getComputedStyle(lens).transform;
   try{if(previous&&previous!=='none')from=new DOMMatrixReadOnly(previous).m41}catch{}
   if(running){running.cancel();running=null}
   const released=scrubbing&&!scrub;goal=next;scrubbing=scrub;
   // Direct manipulation during scrubbing. A committed route stretches then settles without moving the hit targets.
   const end=transform(next,scrub&&glass()?1.105:1,scrub&&glass()?1.04:1);
   lens.style.transform=end;
   if(!animate()||resize||force||scrub||(!released&&Math.abs(next-from)<.5))return;
   if(released){
      running=lens.animate([{transform:previous},{transform:transform(next,.96,1.04),offset:.7},{transform:end}],{duration:180,easing:springEase()});
      const motion=running;motion.onfinish=()=>{if(running===motion)running=null};return;
   }
   const dx=next-from,stretch=1+Math.min(.28,Math.max(.15,Math.abs(dx)/span*.10));
   // Preserve the actual rendered starting transform on rapid successive taps.
   const start=previous&&previous!=='none'?previous:transform(from);
   const over=Math.sign(dx)*Math.min(5,Math.abs(dx)*.08);
   running=lens.animate([
      {transform:start,offset:0,easing:'cubic-bezier(.22,.75,.22,1)'},
      {transform:transform(from+dx*.53,stretch,.87),offset:.40,easing:'cubic-bezier(.18,.68,.26,1)'},
      {transform:transform(next+over,.98,1.035),offset:.79,easing:springEase()},
      {transform:end,offset:1}
   ],{duration:280,fill:'none'});
   const motion=running;motion.onfinish=()=>{if(running===motion)running=null};
 }
 nav.classList.add('km-liquid-ready');
 new MutationObserver(()=>sync()).observe(nav,{attributes:true,attributeFilter:['class','style']});
 const watch=new MutationObserver(()=>sync());tabs.forEach(t=>watch.observe(t,{attributes:true,attributeFilter:['class']}));
 const settings=new MutationObserver(()=>sync(true));settings.observe(html,{attributes:true,attributeFilter:['class','data-kun-glass']});
 reduced.addEventListener?.('change',()=>sync(true));transparency.addEventListener?.('change',()=>sync(true));
 if(window.ResizeObserver)new ResizeObserver(()=>sync()).observe(nav);
 else addEventListener('resize',()=>sync(),{passive:true});
 sync(true);
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',mount);else mount();
})();
