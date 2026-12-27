/* A single content scroller. Chrome, sheets and the full-screen reader stay outside it. */
(()=>{
'use strict';
const d=document, html=d.documentElement;
const android=/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android';
const memory=Number(navigator.deviceMemory)||0,cores=Number(navigator.hardwareConcurrency)||0;
const lite=android&&((memory>0&&memory<=4)||(cores>0&&cores<=4));
html.classList.toggle('km-android',android);
html.classList.toggle('km-android-lite',lite);
const byId=id=>d.getElementById(id);
function mount(){
 const bar=byId('navBar'), body=d.body, tabs=body.querySelector('nav.tab-bar');
 if(!bar||!tabs||byId('kmViewport'))return;
 const view=d.createElement('div'); view.id='kmViewport';
 const screens=[...body.children].filter(e=>e.id==='homeScreen'||e.classList.contains('module-screen')||e.localName==='footer');
 if(!screens.length)return;
 screens[0].before(view);view.append(...screens);
 // Keep the existing reward channel in the same header when an achievement arrives.
 if(!byId('kunNoticeDock')){
    const wrap=d.createElement('div'), dock=d.createElement('div');
    wrap.className='kun-notice-chrome';dock.id='kunNoticeDock';dock.className='kun-reward-dock';dock.hidden=true;
    bar.before(wrap);wrap.append(bar,dock);
 }
 html.classList.add('km-frame');
 const up=d.createElement('button');
 up.type='button';up.className='km-up';up.setAttribute('aria-label','В начало раздела');up.hidden=true;
 up.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M5 10 12 3l7 7M12 4v16"/></svg>';
 bar.querySelector('.nav-bar-right')?.append(up);
 const top=()=>view.scrollTo({top:0,behavior:still()?'instant':'smooth'});
 up.onclick=top;
 const sync=()=>{
   const down=view.scrollTop>60;
   if(body.classList.contains('em-reference-scrolled')!==down)body.classList.toggle('em-reference-scrolled',down);
   if(up.hidden===down)up.hidden=!down;
 };
 view.addEventListener('scroll',sync,{passive:true});
 sync();
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(prefers-reduced-transparency: reduce)');
 const glass=()=>html.dataset.kunGlass!=='off'&&!contrast.matches;
 const still=()=>motion.matches||html.classList.contains('km-still');
 const svgNS='http://www.w3.org/2000/svg';
 function svg(name,attrs){
   const el=d.createElementNS(svgNS,name);
   for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;
 }
 const defs=svg('svg',{width:0,height:0,'aria-hidden':'true',focusable:'false'});
 defs.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden';body.append(defs);
 const nativeLens=!lite&&Boolean(window.chrome)&&!(/iP(hone|ad|od)/i.test(navigator.userAgent))&&CSS.supports('backdrop-filter','url("#km-lens") blur(1px)');
 const layers=[];
 for(const node of [bar,tabs]){
    const layer=d.createElement('span');layer.setAttribute('aria-hidden','true');layer.className='km-optics';node.prepend(layer);
    layers.push({layer,id:'kmLens'+layers.length,last:'',epoch:0});
 }
 // Meapri's Snell-law surface maps only need to change when the bar dimensions do.
 // Safari uses a native saturating blur, with the same specular texture over it.
 async function prepare(row){
    const {layer,id}=row;
    const w=layer.offsetWidth,h=layer.offsetHeight;
    if(lite||layer.parentElement===tabs||!glass()||!window.kmMaps||!w||!h||w>850||h>135)return;
    const cache=w+'x'+h;if(row.last===cache)return;
    const n=++row.epoch;
    row.last=cache;
    const config={width:w,height:h,radius:h/2,thickness:21,pixelRatio:Math.min(1.75,devicePixelRatio||1)};
    try{
       const rim=await kmMaps.rim({...config,intensity:.62});
       if(n!==row.epoch)return;
       layer.style.setProperty('--rim','url("'+rim+'")');
       if(!nativeLens)return;
       const map=await kmMaps.displacement({...config,refraction:10});
       if(n!==row.epoch)return;
       const f=svg('filter',{id,x:-map.padding,y:-map.padding,width:map.totalWidth,height:map.totalHeight,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
       f.append(svg('feImage',{href:map.url,x:-map.padding,y:-map.padding,width:map.totalWidth,height:map.totalHeight,preserveAspectRatio:'none',result:'field'}),
                svg('feDisplacementMap',{in:'SourceGraphic',in2:'field',scale:20,xChannelSelector:'R',yChannelSelector:'G'}));
       byId(id)?.remove();defs.append(f);
       layer.style.setProperty('--optical-filter','url("#'+id+'")');
    }catch{row.last='';layer.style.removeProperty('--optical-filter')}
 }
 let task;
 const schedule=()=>{clearTimeout(task);task=setTimeout(()=>layers.forEach(prepare),85)};
 if('ResizeObserver'in window){const obs=new ResizeObserver(schedule);for(const r of layers)obs.observe(r.layer)}
 else window.addEventListener('resize',schedule,{passive:true});
 const refresh=()=>{
   html.classList.toggle('km-solid',!glass());
   if(glass())schedule();
 };
 new MutationObserver(refresh).observe(html,{attributes:true,attributeFilter:['data-kun-glass']});
 contrast.addEventListener?.('change',refresh);refresh();
 // Short highlights follow a deliberate touch. No device motion permissions or animation loop.
 const glossy='#navBar,nav.tab-bar,.km-round,.km-quick .icon-item,.home-hub-grid .icon-item,.hub-action,#homePrayerTimes,.km-modes button,.az-reading,.kun-settings-group>button,.v47-coll';
 let held=null;
 function release(){if(held){held.classList.remove('km-reflect');held=null}}
 function glow(e){
   if(!held)return;
   const r=held.getBoundingClientRect();
   held.style.setProperty('--km-x',Math.round(e.clientX-r.left)+'px');
   held.style.setProperty('--km-y',Math.round(e.clientY-r.top)+'px');
 }
 d.addEventListener('pointerdown',e=>{
    release();if(lite||!e.isPrimary||!glass()||still())return;
    held=e.target.closest(glossy);if(!held||held===tabs){held=null;return;}
    glow(e);held.classList.add('km-reflect');
 },{passive:true,capture:true});
 d.addEventListener('pointermove',e=>{if(held&&e.isPrimary)glow(e)},{passive:true});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(type,release,{capture:true,passive:true});
 window.addEventListener('blur',release);
 // Drag the selection along the dock. Normal taps and keyboard activation use the original buttons.
 const buttons=[...tabs.querySelectorAll('.tab-item')];
 let start=null,blockClick=false,suppressTimer;
 tabs.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!e.target.closest('.tab-item'))return;
    const first=buttons[0].getBoundingClientRect(),last=buttons[buttons.length-1].getBoundingClientRect();
    const unit=(last.left-first.left)/Math.max(1,buttons.length-1)||first.width;
    clearTimeout(suppressTimer);blockClick=false;start={id:e.pointerId,x:e.clientX,y:e.clientY,left:first.left,unit,drag:false};
 });
 tabs.addEventListener('pointermove',e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!start.drag){
      if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){start=null;return}
      if(Math.abs(dx)<9)return;
      start.drag=true;try{tabs.setPointerCapture(e.pointerId)}catch{start=null;return}tabs.classList.add('km-scrub');
    }
    const distance=Math.max(0,Math.min(buttons.length-1,(e.clientX-start.left)/start.unit-.5));
    tabs.style.setProperty('--km-travel',String(distance));
    start.target=Math.round(distance);
    buttons.forEach((b,i)=>b.classList.toggle('km-pick',i===start.target));
 });
 function end(e){
    // Touch pointers are implicitly captured by the tapped icon. Transferring capture to the dock
    // emits a bubbling lostpointercapture from that icon; it must not cancel the scrub.
    if(e.type==='lostpointercapture'&&e.target!==tabs)return;
    if(!start||(e.pointerId!=null&&e.pointerId!==start.id))return;
    const swipe=start;start=null;
    if(!swipe.drag)return;
    tabs.classList.remove('km-scrub');tabs.style.removeProperty('--km-travel');
    buttons.forEach(b=>b.classList.remove('km-pick'));
    if(e.type==='pointerup'){
       blockClick=true;clearTimeout(suppressTimer);suppressTimer=setTimeout(()=>{blockClick=false},360);
       const bounds=tabs.getBoundingClientRect();
       const inside=e.clientX>=bounds.left-9&&e.clientX<=bounds.right+9&&e.clientY>=bounds.top-20&&e.clientY<=bounds.bottom+20;
       const slot=Math.max(0,Math.min(buttons.length-1,Math.round((e.clientX-swipe.left)/swipe.unit-.5)));
       if(inside&&buttons[slot]&&!buttons[slot].classList.contains('active')){
          const route=buttons[slot].dataset.tab;
          if(route==='home') window.goHome();
          else if(route) window.openModule(route);
       }
    }
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])tabs.addEventListener(type,end);
 window.addEventListener('blur',end);
 tabs.addEventListener('click',e=>{if(e.isTrusted&&blockClick&&e.detail>0){e.stopImmediatePropagation();e.preventDefault();blockClick=false}},true);
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',mount);else mount();
})();
