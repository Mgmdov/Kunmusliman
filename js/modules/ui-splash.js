/* Gold particle launch: silent original film, resume through mobile lifecycle; bounded only when media cannot progress. */
(function(){
 'use strict';
 var splash=document.getElementById('splashScreen'),video=document.getElementById('kunSplashVideo');
 if(!splash||!video){splash?.classList.add('hidden');return}
 var reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),run=0,timer=0,watchdog=0,active=false,hiddenAt=0;
 var phase='idle',suspended=false,finalHold=850,lastProgress=0,lastPosition=0,lastAttempt=0,attempt=0,pendingPlay=false,needsGesture=false,retryButton;
 // A slow start or transient buffer must not consume the film's playback time.
 // Only lack of media progress for a bounded *foreground* interval can fall back.
 var MAX_NO_PROGRESS=20000;
 function enabled(){try{return localStorage.getItem('km_shell_splash')!=='off'}catch(_){return true}}
 function hideRetry(){if(retryButton)retryButton.hidden=true;needsGesture=false}
 function stop(id){if(id!==run)return;active=false;phase='idle';suspended=false;attempt++;pendingPlay=false;hideRetry();clearTimeout(timer);clearTimeout(watchdog);video.pause();splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');}
 function finishLater(id){clearTimeout(timer);if(!document.hidden&&!suspended)timer=setTimeout(function(){stop(id)},finalHold)}
 function staticFrame(id,ms){if(id!==run||!active||phase==='final')return;phase='final';finalHold=ms;clearTimeout(watchdog);attempt++;pendingPlay=false;hideRetry();video.pause();splash.classList.remove('kun-splash-playing');splash.classList.add('kun-splash-static');finishLater(id)}
 function current(id){return id===run&&active&&phase==='film'}
 function noteProgress(){var position=Number(video.currentTime)||0;if(position>lastPosition+0.01){lastPosition=position;lastProgress=Date.now()}}
 function retryAffordance(id){
   if(!current(id))return;
   needsGesture=true;
   // iOS Low Power Mode can reject even muted autoplay. A real user gesture
   // can start that same film; this button never skips or hides the splash.
   if(!retryButton){retryButton=document.createElement('button');retryButton.id='kunSplashPlay';retryButton.type='button';retryButton.textContent='Воспроизвести заставку';splash.appendChild(retryButton)}
   retryButton.hidden=false;
   retryButton.onclick=function(){if(!current(id)||suspended||document.hidden)return;hideRetry();lastProgress=Date.now();requestPlay(id)};
 }
 function playFailed(id,request,error){
   if(!current(id)||request!==attempt)return;
   pendingPlay=false;
   if(suspended||document.hidden)return;
   if(error?.name==='NotAllowedError'){retryAffordance(id);return}
   if(error?.name==='AbortError')return; // Media transition/visibility interruption; monitor can retry.
   staticFrame(id,850);
 }
 function requestPlay(id){
   if(!current(id)||suspended||document.hidden||pendingPlay||needsGesture)return;
   var request=++attempt;lastAttempt=Date.now();pendingPlay=true;
   try{var pending=video.play();pending?.then?.(function(){if(current(id)&&request===attempt)pendingPlay=false},function(){});pending?.catch(function(error){playFailed(id,request,error)});if(!pending)pendingPlay=false}
   catch(error){playFailed(id,request,error)}
 }
 function monitor(id){
   clearTimeout(watchdog);
   if(!current(id)||suspended||document.hidden)return;
   noteProgress();
   if(video.ended&&lastPosition>0){staticFrame(id,850);return}
   if(Date.now()-lastProgress>=MAX_NO_PROGRESS){staticFrame(id,850);return}
   // Some iPhone media interruptions emit pause without visibilitychange.
   if(video.paused&&!pendingPlay&&!needsGesture&&Date.now()-lastAttempt>=1500)requestPlay(id);
   watchdog=setTimeout(function(){monitor(id)},250);
 }
 function suspend(){if(!active||suspended)return;suspended=true;attempt++;pendingPlay=false;clearTimeout(timer);clearTimeout(watchdog);if(phase==='film')video.pause()}
 function resume(){
   if(!active||document.hidden)return;
   suspended=false;
   if(phase==='final'){finishLater(run);return}
   if(phase==='film'){lastProgress=Date.now();noteProgress();requestPlay(run);monitor(run)}
 }
 function start(){
   var id=++run;clearTimeout(timer);clearTimeout(watchdog);video.pause();attempt++;pendingPlay=false;hideRetry();
   if(!enabled()){stop(id);return}
   active=true;phase='film';suspended=document.hidden;splash.classList.remove('hidden','kun-splash-static','kun-splash-playing');splash.removeAttribute('aria-hidden');
   if(reduced.matches||navigator.connection?.saveData){staticFrame(id,800);return}
   video.muted=true;video.defaultMuted=true;video.playsInline=true;
   // Attach on demand: disabled/reduced motion/data saver never fetch the film.
   if(!video.getAttribute('src'))video.src='images/iphone/kun-splash-full-v116.mp4';
   try{video.currentTime=0}catch(_){}
   lastPosition=0;lastProgress=Date.now();lastAttempt=0;
   video.onplaying=function(){if(!current(id))return;pendingPlay=false;hideRetry();splash.classList.add('kun-splash-playing');noteProgress()};
   video.ontimeupdate=function(){if(current(id))noteProgress()};
   video.onended=function(){if(current(id))staticFrame(id,850)};
   video.onerror=function(){if(current(id))staticFrame(id,850)};
   if(!suspended){requestPlay(id);monitor(id)}
 }
 // No visible skip button; Escape remains accessible.
 document.addEventListener('keydown',function(e){if(active&&e.key==='Escape')stop(run)});
 document.addEventListener('visibilitychange',function(){
   if(document.hidden){hiddenAt=Date.now();suspend();return}
   if(active){hiddenAt=0;resume();return}
   // A genuine return to the home screen may replay the intro. Never interrupt a reader, account flow, or audio.
   if(hiddenAt&&Date.now()-hiddenAt>=15000&&enabled()&&document.getElementById('homeScreen')&&!document.getElementById('homeScreen').classList.contains('hidden')&&window.__kunEntryReady===true&&!document.querySelector('dialog[open],#qrOverlay,#kunCassetteDeck:not([hidden])')&&![...document.querySelectorAll('audio')].some(a=>!a.paused))start();
   hiddenAt=0;
 });
 window.addEventListener('pagehide',function(e){if(e.persisted)suspend()});
 window.addEventListener('pageshow',function(e){if(e.persisted&&active&&suspended)resume()});
 start();
})();
