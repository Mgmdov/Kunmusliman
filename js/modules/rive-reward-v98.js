/* Special receipt presentation only. Does not read/write rewards, balances or storage. */
(function(root){
'use strict';
const d=root.document;if(!d)return;
const scriptSrc=d.currentScript?.src;if(!scriptSrc)return;
const vendor=new URL('../vendor/rive-v98/',scriptSrc),asset=name=>new URL(name,vendor).href;
const media=root.matchMedia?.('(prefers-reduced-motion: reduce)');
const states=new Map(),seen=new WeakSet();let loader=null,configured=false;
const uid=()=>root._currentUser?.uid||'guest';
const own=id=>{try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id);}catch(_){return false;}};
const eligible=card=>!!card?.id&&(card.rarity==='mythic'||card.secret===true||/^ee_/.test(card.id)||['p24','prophet_story'].includes(card.id));
const alive=s=>states.get(s.overlay)===s&&s.overlay.isConnected&&s.holder.isConnected&&!s.overlay.classList.contains('closing')&&s.account===uid()&&!d.hidden&&!media?.matches;
function configure(){const lib=root.rive;if(!lib?.Rive||!lib.RuntimeLoader)return null;if(!configured){lib.RuntimeLoader.setWasmUrl(asset('rive.wasm'));lib.RuntimeLoader.setWasmFallbackUrl(asset('rive_fallback.wasm'));configured=true;}return lib;}
function load(){
 if(configured)return Promise.resolve(root.rive);
 if(loader)return loader;
 loader=new Promise(resolve=>{
  try{const current=configure();if(current){resolve(current);return;}}catch(_){}
  let done=false;const el=d.createElement('script');el.async=true;el.src=asset('rive.js');
  const finish=lib=>{if(done)return;done=true;clearTimeout(timer);el.onload=el.onerror=null;if(!lib){el.remove();loader=null;}resolve(lib);};
  el.onload=()=>{try{finish(configure());}catch(_){finish(null);}};
  el.onerror=()=>finish(null);
  const timer=setTimeout(()=>finish(null),2500);
  (d.head||d.documentElement).append(el);
 });
 return loader;
}
function stop(overlay){
 const s=states.get(overlay);if(!s)return false;
 states.delete(overlay);clearTimeout(s.timer);s.observer?.disconnect();
 try{s.instance?.cleanup();}catch(_){}
 s.layer.remove();s.holder.classList.remove('kr98-rive-holder');
 return true;
}
function timeout(s,fn,ms){clearTimeout(s.timer);s.timer=setTimeout(fn,ms);}
function fallback(s){
 if(!alive(s)){stop(s.overlay);return;}
 if(s.fallback)return;
 s.fallback=true;try{s.instance?.cleanup();}catch(_){}s.instance=null;
 s.canvas.remove();s.layer.dataset.visual='fallback';timeout(s,()=>stop(s.overlay),850);
}
root.kunRiveRewardEligible=eligible;
root.kunRiveRewardPreload=function(card,options={}){if(options.receipt!==true||!eligible(card)||!own(card.id)||media?.matches||d.hidden)return false;load();return true;};
root.kunRiveRewardStop=stop;
root.kunRiveRewardMount=function(overlay,card,options={}){
 if(options.receipt!==true||!eligible(card)||!own(card.id)||!overlay?.isConnected||seen.has(overlay)||media?.matches||d.hidden)return false;
 const holder=overlay.querySelector('.chest-card-wrapper');
 if(!holder||!holder.querySelector('.chest-card'))return false;
 seen.add(overlay);
 const layer=d.createElement('span');layer.className='kr98-rive-halo';layer.setAttribute('aria-hidden','true');
 const canvas=d.createElement('canvas');canvas.width=360;canvas.height=440;canvas.tabIndex=-1;layer.append(canvas);
 holder.classList.add('kr98-rive-holder');holder.append(layer);
 const s={overlay,holder,layer,canvas,account:uid(),instance:null,observer:null,timer:null,fallback:false};
 states.set(overlay,s);
 s.observer=new MutationObserver(()=>{if(!alive(s))stop(overlay);});
 s.observer.observe(d.body,{childList:true,subtree:true});s.observer.observe(overlay,{attributes:true,attributeFilter:['class']});
 timeout(s,()=>fallback(s),1600);
 load().then(lib=>{
  if(!alive(s)||s.fallback)return;
  if(!lib){fallback(s);return;}
  try{
   s.instance=new lib.Rive({src:asset('emerald-halo.riv'),canvas,artboard:'Emerald Halo',animations:'Reveal',autoplay:false,automaticallyHandleEvents:false,layout:new lib.Layout({fit:lib.Fit.Contain,alignment:lib.Alignment.Center}),onLoad:()=>{
    if(!alive(s)||s.fallback)return;
    try{s.instance.resizeDrawingSurfaceToCanvas();s.instance.play('Reveal');s.layer.dataset.visual='rive';timeout(s,()=>stop(overlay),1260);}catch(_){fallback(s);}
   },onLoadError:()=>fallback(s)});
  }catch(_){fallback(s);}
 }).catch(()=>fallback(s));
 return true;
};
function cancelAll(){for(const overlay of [...states.keys()])stop(overlay);}
d.addEventListener('visibilitychange',()=>{if(d.hidden)cancelAll();});
media?.addEventListener?.('change',()=>{if(media.matches)cancelAll();});
root.addEventListener('pagehide',cancelAll);
root.addEventListener('kun:entry-ready',()=>{for(const s of states.values())if(s.account!==uid())stop(s.overlay);});
})(window);
