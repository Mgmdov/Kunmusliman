/* Silent, continuous-assembly launch. Draw the approved gold scene live, independent of media autoplay. */
(function(){
 'use strict';
 const splash=document.getElementById('splashScreen');
 if(!splash)return;
 const DURATION=9600,HOLD=850,LOAD_LIMIT=8000,STEP_LIMIT=100;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const POINTS='data/kun-splash-points-v123.json';
 let run=0,active=false,suspended=false,phase='idle',hiddenAt=0,raf=0,timer=0,lastTick=null,elapsed=0,renderer=null,abort=null;
 let canvas=document.getElementById('kunSplashParticles');
 function enabled(){try{return localStorage.getItem('km_shell_splash')!=='off'}catch(_){return true}}
 function clear(){clearTimeout(timer);cancelAnimationFrame(raf);raf=0}
 function current(id){return active&&id===run}
 function release(){if(abort){abort.abort();abort=null}if(renderer){try{renderer.dispose()}catch(_){}renderer=null}}
 function stop(id,immediate){if(id!==run)return;active=false;phase='idle';suspended=false;clear();release();if(immediate)splash.classList.add('kun-splash-dismissed');splash.classList.add('hidden');splash.setAttribute('aria-hidden','true')}
 function hold(id,staticOnly=false){
   if(!current(id))return;clear();phase='final';if(staticOnly){release();splash.classList.remove('kun-splash-live');splash.classList.add('kun-splash-static')}
   if(!document.hidden&&!suspended)timer=setTimeout(()=>stop(id),HOLD);
 }
 function tick(id,t){
   raf=0;if(!current(id)||suspended||document.hidden||phase!=='live')return;
   if(lastTick!==null)elapsed=Math.min(DURATION,elapsed+Math.min(STEP_LIMIT,Math.max(0,t-lastTick)));
   lastTick=t;
   try{renderer.paint(elapsed)}catch(_){hold(id,true);return}
   if(elapsed>=DURATION){hold(id);return}
   raf=requestAnimationFrame(t=>tick(id,t));
 }
 function resume(){
   if(!active||document.hidden)return;suspended=false;clear();lastTick=null;
   if(phase==='final')timer=setTimeout(()=>stop(run),HOLD);
   else if(phase==='live'){const id=run;raf=requestAnimationFrame(t=>tick(id,t))}
   else if(phase==='loading'){const id=run;timer=setTimeout(()=>hold(id,true),LOAD_LIMIT)}
 }
 function suspend(){if(!active||suspended)return;suspended=true;clear();lastTick=null}
 function contextLost(e){e.preventDefault();if(active&&phase==='live')hold(run,true)}
 function makeCanvas(){const next=document.createElement('canvas');next.id='kunSplashParticles';next.setAttribute('aria-hidden','true');canvas.replaceWith(next);canvas=next;canvas.addEventListener('webglcontextlost',contextLost);return next}
 canvas?.addEventListener('webglcontextlost',contextLost);
 async function start(){
   const id=++run;clear();release();if(!enabled()){stop(id,true);return}
   active=true;suspended=document.hidden;phase='loading';elapsed=0;lastTick=null;
   splash.classList.remove('hidden','kun-splash-live','kun-splash-static','kun-splash-dismissed');splash.removeAttribute('aria-hidden');
   if(reduced.matches||navigator.connection?.saveData||!canvas){hold(id,true);return}
   if(!suspended)timer=setTimeout(()=>hold(id,true),LOAD_LIMIT);
   const request=new AbortController();abort=request;
   try{
     const response=await fetch(POINTS,{signal:request.signal});if(!response.ok)throw Error('particle data');
     const data=await response.json();if(!current(id)||phase!=='loading')return;
     if(data.count!==42000||typeof data.shape!=='string')throw Error('particle geometry');
     try{renderer=window.kunCreateParticleRenderer(canvas,data)}catch(_){renderer=window.kunCreateParticleRenderer(makeCanvas(),data,true)}
     if(!current(id)||phase!=='loading'){release();return}
     clear();phase='live';renderer.resize();renderer.paint(0);splash.classList.add('kun-splash-live');
     if(!suspended&&!document.hidden)resume();
   }catch(_){if(current(id)&&phase==='loading')hold(id,true)}
 }
 // Consume the tap itself so it never clicks a control beneath the intro.
 splash.addEventListener('click',function(e){if(!active)return;e.preventDefault();e.stopImmediatePropagation();stop(run,true)},true);
 document.addEventListener('keydown',e=>{if(active&&e.key==='Escape')stop(run,true)});
 window.addEventListener('resize',()=>{if(active&&renderer){try{renderer.resize();renderer.paint(elapsed)}catch(_){hold(run,true)}}});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){hiddenAt=Date.now();suspend();return}
   if(active){hiddenAt=0;resume();return}
   if(hiddenAt&&Date.now()-hiddenAt>=15000&&enabled()&&document.getElementById('homeScreen')&&!document.getElementById('homeScreen').classList.contains('hidden')&&window.__kunEntryReady===true&&!document.querySelector('dialog[open],#qrOverlay,#kunCassetteDeck:not([hidden])')&&![...document.querySelectorAll('audio')].some(a=>!a.paused))start();
   hiddenAt=0;
 });
 window.addEventListener('pagehide',e=>{if(e.persisted)suspend()});
 window.addEventListener('pageshow',e=>{if(e.persisted&&active&&suspended)resume()});
 start();
})();
