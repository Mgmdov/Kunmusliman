/* Silent original 9.6s film. When iOS blocks media, play the same sampled frames on a foreground canvas. */
(function(){
 'use strict';
 var splash=document.getElementById('splashScreen'),video=document.getElementById('kunSplashVideo');
 if(!splash||!video){splash?.classList.add('hidden');return}
 var reduced=window.matchMedia('(prefers-reduced-motion: reduce)'),run=0,timer=0,watchdog=0,frameWatch=0,frameRAF=0,active=false,hiddenAt=0;
 var phase='idle',suspended=false,finalHold=850,lastProgress=0,lastPosition=0,lastAttempt=0,attempt=0,pendingPlay=false,preferFrames=false,canvas,ctx,frames;
 var VIDEO_WAIT=8000,FRAME_WAIT=20000,FRAME_MS=1000/15,FRAME_COUNT=144,DURATION_MS=9600,WIDTH=576,HEIGHT=1024,ATLAS_COLS=3,ATLAS_ROWS=2,PER_SHEET=6,SHEET_COUNT=24;
 function enabled(){try{return localStorage.getItem('km_shell_splash')!=='off'}catch(_){return true}}
 function cancelFrameTimers(){clearTimeout(frameWatch);cancelAnimationFrame(frameRAF);frameRAF=0}
 function discardFrames(){cancelFrameTimers();frames=null}
 function stop(id,immediate){
   if(id!==run)return;active=false;phase='idle';suspended=false;attempt++;pendingPlay=false;clearTimeout(timer);clearTimeout(watchdog);discardFrames();video.pause();
   if(immediate)splash.classList.add('kun-splash-dismissed');
   splash.classList.add('hidden');splash.setAttribute('aria-hidden','true');
 }
 function finishLater(id){clearTimeout(timer);if(!document.hidden&&!suspended)timer=setTimeout(function(){stop(id)},finalHold)}
 function staticFrame(id,ms){
   if(id!==run||!active||phase==='final')return;phase='final';finalHold=ms;clearTimeout(watchdog);discardFrames();attempt++;pendingPlay=false;video.pause();
   splash.classList.remove('kun-splash-playing','kun-splash-frames');splash.classList.add('kun-splash-static');finishLater(id);
 }
 function current(id){return id===run&&active&&phase==='film'}
 function frameCurrent(id,state){return id===run&&active&&phase==='frames'&&state===frames}
 function noteProgress(){var position=Number(video.currentTime)||0;if(position>lastPosition+0.01){lastPosition=position;lastProgress=Date.now()}}
 function sheetURL(n){return 'images/iphone/kun-splash-v122-atlas-'+String(n).padStart(2,'0')+'.webp'}
 function ensureSheet(state,n){
   if(n<0||n>=SHEET_COUNT)return null;
   var slot=state.sheets.get(n);
   if(slot&&(!slot.failed||slot.tries>=2||Date.now()-slot.failed<1000))return slot;
   var img=new Image(),tries=slot?slot.tries+1:1;slot={img:img,ready:false,failed:0,tries:tries};state.sheets.set(n,slot);
   img.decoding='async';
   img.onload=function(){if(frames!==state||state.sheets.get(n)!==slot)return;if(img.naturalWidth===WIDTH*ATLAS_COLS&&img.naturalHeight===HEIGHT*ATLAS_ROWS)slot.ready=true;else slot.failed=Date.now()};
   img.onerror=function(){if(frames===state&&state.sheets.get(n)===slot)slot.failed=Date.now()};img.src=sheetURL(n);return slot;
 }
 function watchFrames(id,state){
   clearTimeout(frameWatch);if(!frameCurrent(id,state)||suspended||document.hidden)return;
   if(Date.now()-state.lastProgress>=FRAME_WAIT){staticFrame(id,850);return}
   frameWatch=setTimeout(function(){watchFrames(id,state)},500);
 }
 function scheduleFrame(id,state){frameRAF=requestAnimationFrame(function(t){drawFrame(id,state,t)})}
 function drawFrame(id,state,t){
   frameRAF=0;if(!frameCurrent(id,state)||suspended||document.hidden)return;
   // Never advance while backgrounded or awaiting an atlas. Long rendering
   // stalls stretch the presentation instead of silently skipping scenes.
   var delta=state.lastTick===null?0:Math.min(FRAME_MS,Math.max(0,t-state.lastTick));state.lastTick=t;
   var elapsed=state.elapsed+(state.drawn<0?0:delta),index=Math.min(FRAME_COUNT-1,Math.floor(elapsed/FRAME_MS+1e-8)),sheet=Math.floor(index/PER_SHEET),slot=ensureSheet(state,sheet);
   if(!slot?.ready){scheduleFrame(id,state);return}
   if(index!==state.drawn){
     var cell=index%PER_SHEET;
     try{ctx.drawImage(slot.img,(cell%ATLAS_COLS)*WIDTH,Math.floor(cell/ATLAS_COLS)*HEIGHT,WIDTH,HEIGHT,0,0,WIDTH,HEIGHT)}catch(_){scheduleFrame(id,state);return}
     if(state.drawn<0){splash.classList.add('kun-splash-frames');splash.classList.remove('kun-splash-playing');if(video.getAttribute('src')){video.removeAttribute('src');try{video.load()}catch(_){}}}
     state.drawn=index;state.lastProgress=Date.now();
     // Keep only current and look-ahead decoded atlases to bound mobile memory.
     for(var key of state.sheets.keys())if(key<sheet){var old=state.sheets.get(key);state.sheets.delete(key);if(old?.img)old.img.src="";}
     ensureSheet(state,sheet+1);
   }
   state.elapsed=elapsed;
   if(elapsed>=DURATION_MS){staticFrame(id,850);return}
   scheduleFrame(id,state);
 }
 function resumeFrames(id,state){
   cancelFrameTimers();if(!frameCurrent(id,state)||suspended||document.hidden)return;
   state.lastTick=null;state.lastProgress=Date.now();var sheet=Math.floor(Math.min(FRAME_COUNT-1,Math.floor(state.elapsed/FRAME_MS))/PER_SHEET);ensureSheet(state,sheet);ensureSheet(state,sheet+1);scheduleFrame(id,state);watchFrames(id,state);
 }
 function startFrames(id,position){
   if(!current(id))return;phase='frames';clearTimeout(watchdog);attempt++;pendingPlay=false;video.pause();
   if(!canvas){canvas=document.createElement('canvas');canvas.id='kunSplashFrames';canvas.width=WIDTH;canvas.height=HEIGHT;canvas.setAttribute('aria-hidden','true');splash.appendChild(canvas);ctx=canvas.getContext('2d',{alpha:false})}
   if(!ctx){staticFrame(id,850);return}
   var elapsed=Math.max(0,Math.min(DURATION_MS-FRAME_MS,Number(position)*1000||0));
   frames={elapsed:elapsed,drawn:-1,lastTick:null,lastProgress:Date.now(),sheets:new Map()};resumeFrames(id,frames);
 }
 function playFailed(id,request,error){
   if(!current(id)||request!==attempt)return;pendingPlay=false;
   if(suspended||document.hidden)return;
   if(error?.name==='AbortError')return; // Media transition/visibility interruption; monitor can retry.
   if(error?.name==='NotAllowedError')preferFrames=true; // iOS Low Power Mode: no tap required now.
   noteProgress();startFrames(id,lastPosition);
 }
 function requestPlay(id){
   if(!current(id)||suspended||document.hidden||pendingPlay)return;
   var request=++attempt;lastAttempt=Date.now();pendingPlay=true;
   try{var pending=video.play();pending?.then?.(function(){if(current(id)&&request===attempt)pendingPlay=false},function(){});pending?.catch(function(error){playFailed(id,request,error)});if(!pending)pendingPlay=false}
   catch(error){playFailed(id,request,error)}
 }
 function monitor(id){
   clearTimeout(watchdog);if(!current(id)||suspended||document.hidden)return;noteProgress();
   if(video.ended&&lastPosition>0){staticFrame(id,850);return}
   if(Date.now()-lastProgress>=VIDEO_WAIT){startFrames(id,lastPosition);return}
   if(video.paused&&!pendingPlay&&Date.now()-lastAttempt>=1500)requestPlay(id);
   watchdog=setTimeout(function(){monitor(id)},250);
 }
 function suspend(){if(!active||suspended)return;suspended=true;attempt++;pendingPlay=false;clearTimeout(timer);clearTimeout(watchdog);cancelFrameTimers();if(phase==='film')video.pause()}
 function resume(){
   if(!active||document.hidden)return;suspended=false;
   if(phase==='final'){finishLater(run);return}
   if(phase==='frames'){resumeFrames(run,frames);return}
   if(phase==='film'){lastProgress=Date.now();noteProgress();requestPlay(run);monitor(run)}
 }
 function start(){
   var id=++run;clearTimeout(timer);clearTimeout(watchdog);discardFrames();video.pause();attempt++;pendingPlay=false;
   if(!enabled()){stop(id,true);return}
   active=true;phase='film';suspended=document.hidden;splash.classList.remove('hidden','kun-splash-static','kun-splash-playing','kun-splash-frames','kun-splash-dismissed');splash.removeAttribute('aria-hidden');
   if(reduced.matches||navigator.connection?.saveData){staticFrame(id,800);return}
   if(preferFrames){startFrames(id,0);return}
   video.muted=true;video.defaultMuted=true;video.playsInline=true;
   if(!video.getAttribute('src'))video.src='images/iphone/kun-splash-sharp-v122.mp4';
   try{video.currentTime=0}catch(_){}
   lastPosition=0;lastProgress=Date.now();lastAttempt=0;
   video.onplaying=function(){if(!current(id))return;pendingPlay=false;splash.classList.add('kun-splash-playing');noteProgress()};
   video.ontimeupdate=function(){if(current(id))noteProgress()};
   video.onended=function(){if(current(id))staticFrame(id,850)};
   video.onerror=function(){if(current(id)){noteProgress();startFrames(id,lastPosition)}};
   if(!suspended){requestPlay(id);monitor(id)}
 }
 // An intentional tap consumes the actual click before hiding the layer; no
 // pointer-up dismissal that could dispatch a ghost click into the app below.
 splash.addEventListener('click',function(e){if(!active)return;e.preventDefault();e.stopImmediatePropagation();stop(run,true)},true);
 document.addEventListener('keydown',function(e){if(active&&e.key==='Escape')stop(run,true)});
 document.addEventListener('visibilitychange',function(){
   if(document.hidden){hiddenAt=Date.now();suspend();return}
   if(active){hiddenAt=0;resume();return}
   if(hiddenAt&&Date.now()-hiddenAt>=15000&&enabled()&&document.getElementById('homeScreen')&&!document.getElementById('homeScreen').classList.contains('hidden')&&window.__kunEntryReady===true&&!document.querySelector('dialog[open],#qrOverlay,#kunCassetteDeck:not([hidden])')&&![...document.querySelectorAll('audio')].some(a=>!a.paused))start();
   hiddenAt=0;
 });
 window.addEventListener('pagehide',function(e){if(e.persisted)suspend()});
 window.addEventListener('pageshow',function(e){if(e.persisted&&active&&suspended)resume()});
 start();
})();
