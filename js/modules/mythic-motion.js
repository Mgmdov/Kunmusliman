/* Presentation only. An intact, already-owned card rises into a quiet golden reveal. */
(function(root){
'use strict';
const d=root.document;if(!d)return;
const active=new Map(),pending=new Map();let queueTimer=null,owner=null;
const uid=()=>root._currentUser?.uid||'guest';
const isOwned=id=>{try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id);}catch(_){return false;}};
const find=id=>{try{return (root.CHEST_CARDS||[]).find(c=>c.id===id)||(typeof getAllCollectionCards==='function'?getAllCollectionCards():root.ALL_COLLECTION_CARDS||[]).find(c=>c.id===id);}catch(_){return null;}};
const special=card=>!!card&&(card.rarity==='mythic'||/^ee_/.test(card.id)||card.id==='p24'||card.id==='prophet_story'||card.secret===true);
const reduce=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
function stop(overlay){const s=active.get(overlay);if(!s)return;active.delete(overlay);s.animation?.cancel();s.observer.disconnect();s.controller.abort();}
root.kunMythicStop=stop;
root.kunMythicMount=function(overlay,card,options={}){
 if(!overlay||!card||card.rarity!=='mythic'||!isOwned(card.id)||active.has(overlay))return false;
 const wrapper=overlay.querySelector('.chest-card-wrapper'),original=wrapper?.querySelector('.chest-card');if(!wrapper||!original)return false;
 const state={overlay,account:uid(),controller:new AbortController(),animation:null,observer:null};active.set(overlay,state);
 overlay.classList.add('km-mythic-detail');wrapper.classList.add('km-wrapper');original.classList.add('km-final');
 // Keep the original card itself: same complete artwork and fallback, no reconstructed pieces.
 // From a genuine chest, the already-visible card is moved into the normal detail slot.
 if(!reduce()&&!d.hidden&&typeof wrapper.animate==='function'){
  const from=options.from,to=wrapper.getBoundingClientRect();
  const valid=from&&to.width>0&&to.height>0&&from.width>0&&from.height>0&&Number.isFinite(from.left)&&Number.isFinite(from.top);
  const initial=valid?'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+(from.width/to.width)+','+(from.height/to.height)+')':'translateY(12px) scale(.97)';
  try{state.animation=wrapper.animate([{transform:initial,opacity:valid?1:.4},{transform:'translate(0,0) scale(1)',opacity:1}],{duration:valid?440:380,easing:'cubic-bezier(.16,1,.28,1)',fill:'none'});}catch(_){}
 }
 // Genuine receipts play the existing React Cards Opening / Theatre glow once; an owned
 // detail simply opens the complete card with its live, pointer-responsive material.
 root.kunRarityMount?.(overlay,card,{mythic:true,receipt:options.receipt===true});
 state.observer=new MutationObserver(()=>{if(uid()!==state.account){stop(overlay);overlay.remove();return;}if(!overlay.isConnected||overlay.classList.contains('closing'))stop(overlay);});
 state.observer.observe(d.body,{childList:true,subtree:true});state.observer.observe(overlay,{attributes:true,attributeFilter:['class']});
 const signal=state.controller.signal;let start=null;
 overlay.addEventListener('touchstart',e=>{const t=e.touches[0];start=e.touches.length===1&&t.clientX<=26&&!e.target.closest('button,a,input')?{x:t.clientX,y:t.clientY}:null;},{passive:true,signal});
 overlay.addEventListener('touchmove',e=>{if(start&&Math.abs(e.touches[0].clientY-start.y)>Math.max(20,Math.abs(e.touches[0].clientX-start.x)))start=null;},{passive:true,signal});
 overlay.addEventListener('touchcancel',()=>start=null,{passive:true,signal});
 overlay.addEventListener('touchend',e=>{const p=e.changedTouches[0],s=start;start=null;if(s&&p.clientX-s.x>75&&p.clientX-s.x>1.5*Math.abs(p.clientY-s.y)){if(e.cancelable)e.preventDefault();e.stopPropagation();root.closeChestOpening?.();}},{passive:false,signal});
 return true;
};
// Genuine grants from the app's normal unlock path only. This queue is visual-only,
// deduplicated per current account, and waits for existing reward stages and dialogs.
const blocked=()=>d.hidden||[...d.querySelectorAll('.kun-reward-stage,.chest-opening,#chestSelectorOverlay,#cardStoryOverlay,.tv-reward-overlay,.kun-easter-reveal,#fathWheelOverlay,.qr-toast,dialog[open],#kunEntryGate,#kunOnboarding,.modal')].some(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden');
function pump(){queueTimer=null;if(owner!==uid()){pending.clear();owner=uid();return;}if(!pending.size||d.hidden)return;if(blocked()){queueTimer=setTimeout(pump,250);return;}const id=pending.keys().next().value;pending.delete(id);if(isOwned(id)&&special(find(id)))root.showChestCardDetail?.(id,{reward:true});if(pending.size)queueTimer=setTimeout(pump,250);}
root.kunMythicGrant=function(id){if(!isOwned(id)||!special(find(id)))return false;if(owner!==uid()){pending.clear();owner=uid();}if(pending.has(id))return false;pending.set(id,true);if(queueTimer===null)queueTimer=setTimeout(pump,650);return true;};
root.kunMythicConsume=function(id){pending.delete(id);};
d.addEventListener('visibilitychange',()=>{for(const s of active.values()){if(d.hidden){s.animation?.cancel();s.overlay.classList.add('km-paused');}else s.overlay.classList.remove('km-paused');}if(!d.hidden&&pending.size&&queueTimer===null)queueTimer=setTimeout(pump,250);});
root.addEventListener('pagehide',()=>{for(const overlay of [...active.keys()])stop(overlay);});
root.addEventListener('keydown',e=>{if(e.key==='Escape'){const o=d.getElementById('chestOpeningOverlay');if(active.has(o)){e.preventDefault();root.closeChestOpening?.();}}});
root.addEventListener('kun:entry-ready',()=>{if(owner!==uid()){pending.clear();owner=uid();for(const overlay of [...active.keys()]){stop(overlay);overlay.remove();}}});
})(window);
