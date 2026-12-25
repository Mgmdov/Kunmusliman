/* v91: cosmetic on-device setting; no state or navigation changes. */
(function(){
  'use strict';
  var key='kun_liquid_glass_v91';
  function enabled(){try{return localStorage.getItem(key)!=='off';}catch(_){return true;}}
  function apply(on){document.documentElement.dataset.kunGlass=on?'on':'off';}
  window.kunLiquidGlassEnabled=enabled;
  window.kunSetLiquidGlass=function(on){try{localStorage.setItem(key,on?'on':'off');}catch(_){}apply(!!on);};
  apply(enabled());
})();
