/* Gold particle launch: no audio, no account writes; bounded wait or immediate skip. */
(function(){
 'use strict';
 var splash=document.getElementById('splashScreen'),video=document.getElementById('kunSplashVideo'),skip=document.getElementById('kunSplashSkip');
 if(!splash||!video||!skip){splash?.classList.add('hidden');return}
 var reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),run=0,timer=0,watchdog=0,active=false,hiddenAt=0;
 function enabled(){try{return localStorage.getItem('km_shell_splash')!=='off'}catch(_){return true}}
 function stop(id){if(id!==run)return;active=false;clearTimeout(timer);clearTimeout(watchdog);video.pause();splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');}
 function staticFrame(id,ms){if(id!==run||!active)return;clearTimeout(timer);clearTimeout(watchdog);video.pause();splash.classList.remove('kun-splash-playing');splash.classList.add('kun-splash-static');timer=setTimeout(function(){stop(id)},ms)}
 function start(){
   var id=++run;clearTimeout(timer);clearTimeout(watchdog);video.pause();
   if(!enabled()){stop(id);return}
   active=true;splash.classList.remove('hidden','kun-splash-static','kun-splash-playing');splash.removeAttribute('aria-hidden');
   if(reduced.matches){staticFrame(id,800);return}
   video.muted=true;video.defaultMuted=true;video.playsInline=true;
   // Attach on demand; data saver and the disabled preference never fetch the film.
   if(navigator.connection?.saveData){staticFrame(id,800);return}
   if(!video.getAttribute('src'))video.src='images/iphone/kun-splash.mp4';
   try{video.currentTime=0}catch(_){}
   video.onplaying=function(){if(id!==run||!active)return;clearTimeout(watchdog);splash.classList.add('kun-splash-playing')};
   video.onended=function(){if(id===run)staticFrame(id,850)};
   video.onerror=function(){staticFrame(id,650)};
   video.onwaiting=function(){if(id===run&&active&&splash.classList.contains('kun-splash-playing')){clearTimeout(watchdog);watchdog=setTimeout(function(){staticFrame(id,1000)},3500)}};
   watchdog=setTimeout(function(){staticFrame(id,1000)},5000);
   timer=setTimeout(function(){staticFrame(id,1000)},16000);
   try{var pending=video.play();pending?.catch(function(){staticFrame(id,650)})}catch(_){staticFrame(id,650)}
 }
 skip.addEventListener('click',function(e){e.stopPropagation();stop(run)});
 // Only the explicit Skip button (or Escape) dismisses playback, not incidental taps.
 document.addEventListener('keydown',function(e){if(active&&e.key==='Escape')stop(run)});
 document.addEventListener('visibilitychange',function(){
   if(document.hidden){hiddenAt=Date.now();if(active)stop(run);return}
   // A genuine return to the home screen may replay the intro. Never interrupt a reader, account flow, or audio.
   if(hiddenAt&&Date.now()-hiddenAt>=15000&&enabled()&&document.getElementById('homeScreen')&&!document.getElementById('homeScreen').classList.contains('hidden')&&window.__kunEntryReady===true&&!document.querySelector('dialog[open],#qrOverlay,#kunCassetteDeck:not([hidden])')&&![...document.querySelectorAll('audio')].some(a=>!a.paused))start();
   hiddenAt=0;
 });
 start();
})();
