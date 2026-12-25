// Edge navigation. Invoke the same safe Back actions as a tap; never remove a modal directly.
(function () {
  'use strict';
  const EDGE = 30, DISTANCE = 78, DOMINANCE = 1.5;
  const EXEMPT = 'input,textarea,select,button,a,[contenteditable],[data-no-swipe],.module-tabs,.collection-tabs,.collection-ownership-tabs,.horizontal-scroll,#qrOverlay,#quranTextContainer,#desertMap,.desert-map-card,.chest-opening,#chestOpeningOverlay,#fathWheelOverlay,#cardStoryOverlay';
  const BACK = {chestSelectorOverlay:'.overlay-back-btn',settingsThemesOverlay:'.overlay-back-btn',settingsDataOverlay:'.overlay-back-btn',groupKhatmOverlay:'#gkBack',coopOverlay:'.overlay-back-btn',friendsOverlay:'.overlay-back-btn',lbOverlay:'.overlay-back-btn',v47GlassSheet:'[data-close]',v47NotifSheet:'[data-close]',v47PickSheet:'[data-close]',emPrayerSettings:'.em-prayer-settings-back',kunLegal:'.legal-back',kunLangPicker:'.kun-lang-back',avOv:'#avCancel',companionStoriesOverlay:'.companion-back',companionStoryDetail:'.companion-back'};
  const OVERLAYS = Object.keys(BACK).map(id=>'#'+id).join(',');
  const BLOCK = '.chest-opening,#chestOpeningOverlay,#fathWheelOverlay,#qrOverlay,#cardStoryOverlay,#qaOverlay[open],dialog[open],.fullscreen-overlay,.modal,.chest-selector-overlay,[aria-modal="true"],'+OVERLAYS;
  const visible = el => !!(el && el.isConnected && !el.hidden && !el.classList.contains('closing') && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  let gesture = null;
  function actionFor(target, forward) {
    if (!target || target.closest(EXEMPT)) return null;
    const layer = target.closest(OVERLAYS);
    // Q&A and Quran reader have their own touch handlers. Unknown dialogs never navigate underneath.
    if (layer) {
      if (forward || !visible(layer) || document.querySelector('.chest-opening:not(.closing)')) return null;
      const button = layer.querySelector(BACK[layer.id]);
      if (!button || button.disabled) return null;
      return {element:layer,run:()=>{if(visible(layer)&&button.isConnected&&!button.disabled)button.click();}};
    }
    if ([...document.querySelectorAll(BLOCK)].some(visible)) return null;
    const screen = document.querySelector('.module-screen.active');
    if (!screen || !target.closest('.module-screen.active,#navBar')) return null;
    return {element:screen,run:()=>{if(screen.classList.contains('active')){if(forward){if(typeof goForward==='function')goForward();}else if(typeof goBack==='function')goBack();}}};
  }
  document.addEventListener('touchstart', e => {
    gesture = null;
    if(e.touches.length!==1)return;
    const p=e.touches[0],forward=p.clientX>=innerWidth-EDGE;
    if(p.clientX>EDGE&&!forward)return;
    const action=actionFor(e.target,forward);if(!action)return;
    gesture={id:p.identifier,x:p.clientX,y:p.clientY,forward,action,target:e.target};
  },{passive:true,capture:true});
  document.addEventListener('touchmove', e=>{
    const g=gesture;if(!g)return;
    if(e.touches.length!==1){gesture=null;return;}
    const p=e.touches[0],dx=(p.clientX-g.x)*(g.forward?-1:1),dy=Math.abs(p.clientY-g.y);
    if(p.identifier!==g.id||dx<-12||(dy>18&&dy>Math.abs(dx))){gesture=null;return;}
    // Preserve native vertical scrolling; suppress only a committed horizontal edge drag.
    if(dx>20&&dx>dy*DOMINANCE&&e.cancelable)e.preventDefault();
  },{passive:false,capture:true});
  document.addEventListener('touchcancel',()=>{gesture=null;},{passive:true,capture:true});
  document.addEventListener('touchend', e=>{
    const g=gesture;gesture=null;if(!g||e.touches.length)return;
    const p=[...e.changedTouches].find(t=>t.identifier===g.id);if(!p)return;
    const dx=(p.clientX-g.x)*(g.forward?-1:1),dy=Math.abs(p.clientY-g.y);
    if(dx<DISTANCE||dx<dy*DOMINANCE)return;
    const current=actionFor(g.target,g.forward);if(!current||current.element!==g.action.element)return;
    if(e.cancelable)e.preventDefault();e.stopPropagation();current.run();
  },{passive:false,capture:true});
})();
