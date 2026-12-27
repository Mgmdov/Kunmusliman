/* Approved collection gallery: presentation only, reads real account ownership.
 * Swiper 11 virtualized coverflow, separate full-screen owned-card 3D surface.
 * No grants, rewards, asset URLs or private artwork requests are introduced. */
(function(root){
'use strict';
const d=root.document;
const rarityNames={common:'Обычная',rare:'Редкая',epic:'Эпическая',legendary:'Легендарная',mythic:'Мифическая'};
const depths={common:5,rare:7,epic:9,legendary:11,mythic:15};
const validRarity=r=>Object.hasOwn(rarityNames,r)?r:'common';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function clampIndex(i,n){const x=Number(i);return Math.max(0,Math.min(Math.max(0,n-1),Number.isFinite(x)?Math.trunc(x):0))}
function indexFor(cards,id){return Math.max(0,cards.findIndex(c=>c.id===id))}
function depthFor(r){return depths[validRarity(r)]}
function dragAngles(start,dx,dy){return {rx:start.rx-dy*.85,ry:start.ry+dx*.85}}
function ownedNow(id){try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id)}catch(_){return false}}
function account(){return root._currentUser?.uid||root.__kunEntryUid||'guest'}
function make(tag,cls,text){const n=d.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function rarity(card){return rarityNames[validRarity(card?.rarity)]}
function makeSlide(card,index,owned){
  const r=validRarity(card.rarity);
  let html;
  if(owned){
    const visual={...card,arabic:typeof root.collectionCardArabic==='function'?root.collectionCardArabic(card):(card.arabic||card.arabicTitle||card.emoji||'۞'),title:card.title||card.titleMeaning||rarity(card)};
    html=root.renderChestCardSmall?.(visual,true,{carousel:true})||'<button type="button" class="chest-card-mini chest-card-'+r+'"><strong>'+esc(card.name||'Карточка')+'</strong></button>';
  }else{
    // Do not leak IDs, names, stories, hidden artwork or conditions in locked slide markup.
    html='<button type="button" class="chest-card-mini chest-card-hidden collection-chest-card-locked" aria-label="Закрытая карточка"><span class="collection-locked-symbol">✦</span><span class="chest-card-bottom"><span class="chest-card-card-name">???</span><span class="chest-card-card-title">'+rarity(card)+'</span></span></button>';
  }
  return '<div class="swiper-slide kc100-slide kc100-'+r+'" data-kc-index="'+index+'">'+html+'</div>';
}
let gallery=null;
function destroy(grid){const s=gallery;if(s&&(!grid||s.grid===grid)){gallery=null;root.kunPearlInline?.stop();s.controller.abort();s.swiper?.destroy(true,true);s.grid.classList.remove('kc100-mode','kc100-coverflow')}}
function renderCurrent(s){
  if(gallery!==s)return;const i=s.index=clampIndex(s.swiper?.activeIndex??s.index,s.cards.length),c=s.cards[i];
  s.pos.textContent=(i+1)+' / '+s.cards.length;s.seek.max=String(Math.max(0,s.cards.length-1));s.seek.value=String(i);
  s.prev.disabled=i<=0;s.next.disabled=i>=s.cards.length-1;
  const open=!!c&&s.unlocked.has(c.id)&&ownedNow(c.id);
  s.title.textContent=open?(c.name||'Карточка'):'Закрытая карточка';
  s.sub.textContent=rarity(c)+' · '+(open?'Проведи вбок или открой для просмотра':'Ещё не получена');
  if(s.grid.classList.contains('kc100-coverflow')){const count=Math.min(9,s.cards.length),start=Math.max(0,Math.min(s.cards.length-count,i-Math.floor(count/2)));s.dots.replaceChildren(...Array.from({length:count},(_,n)=>{const dot=make('i',n+start===i?'current':'');return dot}));}
  s.inspect.textContent=open?'Рассмотреть карточку':'Карточка не открыта';
  s.inspect.disabled=!open;
  // Only the active slide is a keyboard tab stop.
  s.swiperEl.querySelectorAll('.kc100-slide').forEach(slide=>{const b=slide.querySelector('button');if(b)b.tabIndex=Number(slide.dataset.kcIndex)===i?0:-1;});
  // Keep normal navigation for every other slide; P24 itself rotates in an isolated touch zone.
  const slide=s.swiperEl.querySelector('[data-kc-index="'+i+'"]');
  if(open&&c.id==='p24'&&slide){
    root.kunPearlInline?.mount(slide,c,()=>gallery===s&&account()===s.account&&s.cards[s.index]?.id==='p24'&&s.unlocked.has('p24')&&ownedNow('p24'));
    s.sub.textContent='Уникальная · листай стрелками';
  }else root.kunPearlInline?.stop();

}
function fallbackSlide(s){const c=s.cards[s.index];s.wrapper.innerHTML=makeSlide(c,s.index,s.unlocked.has(c.id)&&ownedNow(c.id));renderCurrent(s)}
function go(s,i){if(gallery!==s||account()!==s.account)return;const n=clampIndex(i,s.cards.length);if(s.swiper){s.swiper.slideTo(n,root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:340)}else{s.index=n;fallbackSlide(s)}}
function inspect(s,i){if(gallery!==s||account()!==s.account)return;const c=s.cards[i];if(!c||!s.unlocked.has(c.id)||!ownedNow(c.id)){root.showChestCardLocked?.();return;}
  const source=s.swiperEl.querySelector('[data-kc-index="'+i+'"] button');
  root.showChestCardDetail?.(c.id,{source,collectionCarousel:true});
}
function mount(grid,cards,unlocked,key){
  const previous=gallery&&gallery.grid===grid&&gallery.account===account()&&gallery.key===key?gallery.cards[gallery.index]?.id:null;
  destroy(grid);if(!grid||!cards.length)return false;
  const at=indexFor(cards,previous);
  grid.classList.add('kc100-mode');
  const coverflow=root.kunCollectionLayout==='coverflow';
  grid.classList.toggle('kc100-coverflow',coverflow);
  grid.innerHTML='<section class="kc100-shell" aria-label="Витрина карточек"><div class="kc100-meta"><span>КОЛЛЕКЦИЯ</span><output class="kc100-position" aria-live="polite"></output></div><div class="kc100-gallery"><div class="swiper kc100-swiper" aria-label="Листай карточки влево и вправо"><div class="swiper-wrapper"></div></div></div><header class="kc100-caption"><h3></h3><p></p></header><div class="kc100-dots" aria-hidden="true"></div><nav class="kc100-controls" aria-label="Навигация по коллекции"><button type="button" aria-label="Предыдущая карточка">‹</button><input type="range" min="0" aria-label="Перейти к карточке"><button type="button" aria-label="Следующая карточка">›</button></nav><button type="button" class="kc100-inspect">Рассмотреть карточку</button></section>';
  const shell=grid.querySelector('.kc100-shell'),swiperEl=shell.querySelector('.kc100-swiper'),controls=shell.querySelector('.kc100-controls');
  const s={grid,cards,unlocked,key,account:account(),index:at,swiper:null,controller:new AbortController(),swiperEl,wrapper:swiperEl.querySelector('.swiper-wrapper'),pos:shell.querySelector('.kc100-position'),title:shell.querySelector('h3'),sub:shell.querySelector('p'),dots:shell.querySelector('.kc100-dots'),prev:controls.firstElementChild,next:controls.lastElementChild,seek:controls.querySelector('input'),inspect:shell.querySelector('.kc100-inspect')};
  gallery=s;if(cards.some(c=>c.id==='p24'&&unlocked.has('p24')&&ownedNow('p24')))root.kunPearlInline?.prefetch();const opts={signal:s.controller.signal};
  if(typeof root.Swiper==='function'){
    try{
      s.swiper=new root.Swiper(swiperEl,{initialSlide:at,effect:'coverflow',centeredSlides:true,slidesPerView:coverflow?2.12:1.28,spaceBetween:coverflow?0:12,speed:coverflow?280:360,normalizeSlideIndex:!coverflow,longSwipesRatio:coverflow ? .23 : .5,grabCursor:true,watchSlidesProgress:true,preventClicks:true,preventClicksPropagation:true,resizeObserver:true,coverflowEffect:coverflow?{rotate:28,stretch:'64%',depth:105,modifier:1,scale:.9,slideShadows:false}:{rotate:11,stretch:0,depth:65,modifier:1.1,slideShadows:false},virtual:{enabled:true,slides:cards.map((_,i)=>i),cache:false,addSlidesBefore:coverflow?3:2,addSlidesAfter:coverflow?3:2,renderSlide:(_,i)=>makeSlide(cards[i],i,unlocked.has(cards[i].id)&&ownedNow(cards[i].id))},on:{slideChange(sw){s.index=sw.activeIndex;renderCurrent(s)},virtualUpdate(){renderCurrent(s)},init(sw){s.index=sw.activeIndex;renderCurrent(s)}}});
    }catch(error){console.warn('Collection carousel fallback',error);s.swiper=null;fallbackSlide(s)}
  }else fallbackSlide(s);
  s.prev.addEventListener('click',()=>go(s,s.index-1),opts);s.next.addEventListener('click',()=>go(s,s.index+1),opts);
  s.seek.addEventListener('input',()=>go(s,s.seek.value),opts);s.inspect.addEventListener('click',()=>inspect(s,s.index),opts);
  swiperEl.addEventListener('click',e=>{if(e.target.closest('.kp-inline-stage'))return;const slide=e.target.closest('.kc100-slide');if(!slide||s.swiper?.allowClick===false)return;const i=Number(slide.dataset.kcIndex);if(i!==s.index){go(s,i);return}inspect(s,i)},opts);
  // Keep the existing collection usable if the local library cannot initialize.
  let start=null;s.swiperEl.addEventListener('touchstart',e=>{if(!s.swiper&&!e.target.closest('.kp-inline-stage')&&e.touches.length===1){const p=e.touches[0];start={x:p.clientX,y:p.clientY}}},{passive:true,...opts});
  s.swiperEl.addEventListener('touchend',e=>{if(!start||s.swiper)return;const p=e.changedTouches[0],x=p.clientX-start.x,y=p.clientY-start.y;start=null;if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y)*1.5)go(s,s.index+(x<0?1:-1))},{passive:true,...opts});
  s.swiperEl.addEventListener('touchcancel',()=>start=null,opts);
  renderCurrent(s);return true;
}
root.kunCollectionCarousel=Object.freeze({mount,destroy,makeSlide,indexFor,clampIndex,refreshActive:()=>{if(gallery)renderCurrent(gallery)}});
if(d&&root.addEventListener)root.addEventListener('kun:entry-ready',()=>{if(gallery&&gallery.account!==account()){const grid=gallery.grid;destroy(grid);grid.replaceChildren();if(grid.closest('#module-collection.active'))root.renderCollection?.()}});
// A separate full-screen 3D inspection surface; never rotates the swipe carousel.
let detail=null;
function button(label,text=label){const b=make('button','kc100-view-btn',text);b.type='button';b.setAttribute('aria-label',label);b.dataset.kunHaptic='selection';return b}
function stop(overlay,discard=false){const s=detail;if(!s||s.overlay!==overlay)return;detail=null;s.controller.abort();s.observer?.disconnect();clearTimeout(s.timer);if(discard){overlay.remove();return}
  if(s.source?.isConnected)setTimeout(()=>{if(!d.getElementById('chestOpeningOverlay')&&s.source.isConnected){try{s.source.focus({preventScroll:true})}catch(_){}}},340);
}
function alive(s){if(detail===s&&s.overlay.isConnected&&s.account===account()&&ownedNow(s.id)&&!s.overlay.classList.contains('closing'))return true;if(detail===s)stop(s.overlay,s.account!==account()||!ownedNow(s.id));return false}
function orient(s,rx,ry){if(!alive(s))return;const norm=a=>((a%360)+360)%360;s.rx=rx;s.ry=ry;s.piece.style.transform='rotateX('+rx+'deg) rotateY('+ry+'deg)';s.piece.style.setProperty('--kc100-shine',(115+ry*.75+rx*.2)+'deg');const a=norm(ry),x=Math.min(a,360-a);s.stage.dataset.side=x<45?'front':x>135?'back':'edge';s.side.textContent=x<45?'Лицевая сторона':x>135?'Оборотная сторона':'Грань'}
function mount3D(overlay,card,opts={}){
  if(!card||typeof card.id!=='string'||opts.reward===true||opts.collectionCarousel!==true||!ownedNow(card.id)||!overlay?.isConnected)return false;
  const wrapper=overlay.querySelector('.collection-card-detail-content .chest-card-wrapper'),face=wrapper?.querySelector('.chest-card');if(!face)return false;
  if(detail)stop(detail.overlay,true);
  root.kunMythicStop?.(overlay);root.kunRarityStop?.(overlay);root.kunCardRendererStop?.(overlay);
  overlay.classList.add('kc100-detail');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',card.name||'Карточка');
  wrapper.classList.add('kc100-view-wrapper');
  const r=validRarity(card.rarity),stage=make('div','kc100-view-stage kc100-'+r),piece=make('div','kc100-piece'),front=make('div','kc100-face kc100-face-front'),back=make('div','kc100-face kc100-face-back'),backPanel=make('div','kc100-back-inner'),control=make('div','kc100-view-controls'),side=make('output','kc100-view-side'),close=button('Закрыть карточку','×');
  stage.tabIndex=0;stage.setAttribute('aria-label','Вращай карточку пальцем в любую сторону');piece.style.setProperty('--kc100-depth',depthFor(r)+'px');
  face.classList.add('kc100-view-face');front.append(face);
  backPanel.append(make('i','kc100-back-ornament'),make('span','kc100-back-symbol','۞'),make('small','kc100-back-brand','KUNMUSLIMAN'),make('strong','kc100-back-title',card.name||'Карточка'),make('span','kc100-back-rarity',rarity(card)),make('small','kc100-back-caption','КОЛЛЕКЦИЯ'));
  back.append(backPanel);
  // Four physical faces join front and back: rarity-dependent visible edge thickness.
  for(const name of ['left','right','top','bottom'])piece.append(make('div','kc100-rim kc100-rim-'+name));
  const frontShine=make('i','kc100-foil'),backShine=make('i','kc100-foil');frontShine.setAttribute('aria-hidden','true');backShine.setAttribute('aria-hidden','true');front.append(frontShine);back.append(backShine);
  piece.append(front,back);stage.append(piece);wrapper.replaceChildren(stage);
  const a=button('Лицевая'),b=button('Грань'),c=button('Оборот');control.append(a,b,c);wrapper.after(side,control);close.classList.add('kc100-view-close');overlay.append(close);
  const s={overlay,wrapper,face,stage,piece,side,source:opts.source,controller:new AbortController(),account:account(),id:card.id,rx:-6,ry:-11,observer:null,timer:null};detail=s;
  const opt={signal:s.controller.signal};let drag=null;
  a.addEventListener('click',()=>orient(s,0,0),opt);b.addEventListener('click',()=>orient(s,0,90),opt);c.addEventListener('click',()=>orient(s,0,180),opt);close.addEventListener('click',()=>root.closeChestOpening?.(),opt);
  stage.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary||e.target.closest('button,a,input')||!alive(s))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,rx:s.rx,ry:s.ry};stage.classList.add('kc100-drag');stage.setPointerCapture?.(e.pointerId)},opt);
  stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const v=dragAngles(drag,e.clientX-drag.x,e.clientY-drag.y);orient(s,v.rx,v.ry)},opt);
  const end=()=>{drag=null;stage.classList.remove('kc100-drag')};for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,end,opt);
  stage.addEventListener('keydown',e=>{const keys={ArrowLeft:[0,-30],ArrowRight:[0,30],ArrowUp:[-30,0],ArrowDown:[30,0]};if(keys[e.key]){e.preventDefault();orient(s,s.rx+keys[e.key][0],s.ry+keys[e.key][1])}},opt);
  overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();root.closeChestOpening?.();return}if(e.key==='Tab'){const items=[...overlay.querySelectorAll('button:not([disabled]),a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length);if(items.length){const first=items[0],last=items[items.length-1];if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus()}}}},opt);
  stage.addEventListener('dragstart',e=>e.preventDefault(),opt);root.addEventListener('kun:entry-ready',()=>alive(s),opt);root.addEventListener('pagehide',()=>stop(overlay,true),{signal:s.controller.signal,once:true});
  if(typeof MutationObserver==='function'){s.observer=new MutationObserver(()=>alive(s));s.observer.observe(d.body,{childList:true});s.observer.observe(overlay,{attributes:true,attributeFilter:['class']})}
  const tick=()=>{if(alive(s))s.timer=setTimeout(tick,750)};s.timer=setTimeout(tick,750);
  orient(s,-6,-11);try{close.focus({preventScroll:true})}catch(_){}return true;
}
root.kunCollection3D=Object.freeze({dragAngles,depthFor});root.kunCollection3DMount=mount3D;root.kunCollection3DStop=stop;
})(window);
