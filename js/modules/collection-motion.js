/* Shared-element presentation for a deliberate tap on an already-owned card.
   No rewards, records, asset URLs, or external dependencies are introduced. */
(function(root){
'use strict';
const d=root.document, active=new WeakMap();
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
function usable(r){return r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<root.innerHeight&&r.right>0&&r.left<root.innerWidth}
function fromTo(from,to){return `translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width},${from.height/to.height})`}
function cancel(state){try{state.animation?.cancel()}catch(_){}state.animation=null;}
function play(state,keyframes,duration){if(reduced()||typeof state.wrapper.animate!=='function')return;try{const a=state.wrapper.animate(keyframes,{duration,easing:'cubic-bezier(.18,.75,.22,1)',fill:'none'});state.animation=a;a.onfinish=()=>{if(state.animation===a)state.animation=null};setTimeout(()=>{if(state.animation===a)cancel(state)},duration+120);}catch(_){} }
root.kunCollectionMotionOpen=function(overlay,source,cardId,rarity,reward){
 if(!d||reward||rarity==='mythic'||!source?.isConnected||typeof source.closest!=='function'||!source.closest('#collectionGrid')||source.dataset?.cardMotionId!==cardId||typeof collectionOwnedCardIds!=='function'||!collectionOwnedCardIds().has(cardId))return false;
 const wrapper=overlay?.querySelector('.collection-card-detail-content .chest-card-wrapper');if(!wrapper)return false;
 const from=source.getBoundingClientRect();const state={source,cardId,wrapper,animation:null,closing:false};active.set(overlay,state);
 overlay.classList.add('kun-collection-morph');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',source.getAttribute('aria-label')||'Карточка');
 const close=d.createElement('button');close.type='button';close.className='kun-collection-close';close.setAttribute('aria-label','Закрыть карточку');close.textContent='×';close.addEventListener('click',()=>root.closeChestOpening?.());overlay.appendChild(close);
 const key=e=>{if(e.key==='Escape'){e.preventDefault();root.closeChestOpening?.();return}if(e.key==='Tab'){const items=[...overlay.querySelectorAll('button:not([disabled]),a[href]')].filter(el=>el.getClientRects().length);if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus()}}};overlay.addEventListener('keydown',key);
 const to=wrapper.getBoundingClientRect();if(usable(from)&&usable(to))play(state,[{transform:fromTo(from,to)},{transform:'none'}],340);
 try{close.focus({preventScroll:true})}catch(_){}
 return true;
};
root.kunCollectionMotionClose=function(overlay){const state=active.get(overlay);if(!state||state.closing)return;state.closing=true;const current=state.wrapper.getBoundingClientRect();cancel(state);if(!state.source.isConnected){state.source=[...d.querySelectorAll('#collectionGrid [data-card-motion-id]')].find(el=>el.dataset.cardMotionId===state.cardId)||state.source;}
 const base=state.wrapper.getBoundingClientRect(),to=state.source.isConnected?state.source.getBoundingClientRect():null;
 if(usable(base)&&usable(current)&&usable(to))play(state,[{transform:fromTo(current,base)},{transform:fromTo(to,base)}],235);
 // The existing close service removes the overlay; restore focus only if this is still the correct screen.
 setTimeout(()=>{cancel(state);active.delete(overlay);if(!overlay.isConnected&&!d.getElementById('chestOpeningOverlay')&&state.source.isConnected&&state.source.closest('#module-collection.active')){try{state.source.focus({preventScroll:true})}catch(_){}}},320);
};
// Edge swipe only on this detail, not on chest reward or mythic overlays.
let edge=null;d?.addEventListener('touchstart',e=>{edge=null;const o=e.target.closest?.('.kun-collection-morph');if(!o||!active.has(o)||e.touches.length!==1||e.target.closest?.('button,a,input,select,textarea'))return;const p=e.touches[0];if(p.clientX<=28)edge={o,id:p.identifier,x:p.clientX,y:p.clientY}},{capture:true,passive:true});
d?.addEventListener('touchmove',e=>{if(!edge)return;const p=e.touches[0];if(e.touches.length!==1||!p||p.identifier!==edge.id){edge=null;return}const dx=p.clientX-edge.x,dy=Math.abs(p.clientY-edge.y);if(dx<-12||(dy>18&&dy>dx)){edge=null;return}if(dx>20&&dx>dy*1.5&&e.cancelable)e.preventDefault()},{capture:true,passive:false});
d?.addEventListener('touchcancel',()=>{edge=null},{capture:true,passive:true});
d?.addEventListener('touchend',e=>{const g=edge;edge=null;if(!g||!g.o.isConnected||e.touches.length)return;const p=[...e.changedTouches].find(x=>x.identifier===g.id);if(!p)return;const dx=p.clientX-g.x,dy=Math.abs(p.clientY-g.y);if(dx>=78&&dx>=dy*1.5&&d.getElementById('chestOpeningOverlay')===g.o){if(e.cancelable)e.preventDefault();e.stopPropagation();root.closeChestOpening?.()}},{capture:true,passive:false});
})(window);
