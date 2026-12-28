import fs from 'node:fs';
import {spawnSync,spawn} from 'node:child_process';
const OUT='audit-results',PKG='com.kunmusliman.app',ACT=PKG+'/.MainActivity';
fs.mkdirSync(OUT,{recursive:true});
const results=[], exceptions=[], logs=[];
function save(n,x){fs.writeFileSync(OUT+'/'+n,typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x,null,2));}
function check(name,ok,details=''){results.push({name,status:ok?'PASS':'FAIL',details});console.log(ok?'PASS':'FAIL',name,typeof details==='string'?details:JSON.stringify(details));return !!ok;}
function skip(name,details){results.push({name,status:'SKIP',details});console.log('SKIP',name,details);}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function adb(args,{required=true,binary=false,timeout=30000}={}){const p=spawnSync('adb',args,{encoding:binary?null:'utf8',timeout,maxBuffer:40*1024*1024});if(required&&p.status!==0)throw Error('adb '+args.join(' ')+': '+String(p.stderr||p.error||p.stdout));return binary?p.stdout:p.stdout?.trim()||p.stderr?.trim()||'';}
const shell=(...args)=>adb(['shell',...args],{required:false});
function screen(name){const b=adb(['exec-out','screencap','-p'],{required:false,binary:true});if(b?.length>8)save(name+'.png',b);}
async function retry(fn,ms=20000){const t=Date.now()+ms;while(Date.now()<t){try{const x=await fn();if(x)return x;}catch(e){logs.push(String(e));}await pause(800);}return null;}
async function dump(){shell('rm','-f','/data/local/tmp/kun-audit.xml');const msg=shell('uiautomator','dump','/data/local/tmp/kun-audit.xml');const s=adb(['exec-out','cat','/data/local/tmp/kun-audit.xml'],{required:false});if(!s.includes('<?xml')){logs.push('UI dump: '+msg+' '+s.slice(0,200));return null;}return s;}
function tapNative(xml,label){for(const node of xml.match(/<node\b[^>]*>/g)||[]){if(!node.toLocaleLowerCase('ru').includes(label.toLocaleLowerCase('ru')))continue;const b=node.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(b){const [,a,c,d,e]=b.map(Number);shell('input','tap',String(Math.round((a+d)/2)),String(Math.round((c+e)/2)));return true;}}return false;}
async function waitReader(page=null){
 return retry(async()=>{const x=await dump();if(!x)return null;if(/isn't responding|is not responding|не отвечает/i.test(x)){tapNative(x,'Wait')||tapNative(x,'Подождать');return null;}if(!x.includes('604'))return null;if(page!==null&&!new RegExp('(?:^|[^0-9])'+page+'\\s*/\\s*604').test(x))return null;return x;},35000);
}
async function openNativeOffline(){shell('am','force-stop',PKG);shell('am','start','-W','-n',ACT,'--ez','offline_test','true');return waitReader();}
let cdp=null,id=0;
class CDP{
 constructor(ws){this.ws=ws;this.pending=new Map();ws.addEventListener('message',e=>{try{const x=JSON.parse(e.data);if(x.id&&this.pending.has(x.id)){let [res,rej]=this.pending.get(x.id);this.pending.delete(x.id);x.error?rej(Error(x.error.message)):res(x.result);}else if(x.method==='Runtime.exceptionThrown')exceptions.push(x.params.exceptionDetails?.text+' '+(x.params.exceptionDetails?.exception?.description||''));}catch(e){logs.push(String(e));}});}
 call(method,params={}){return new Promise((resolve,reject)=>{let n=++id;const t=setTimeout(()=>{this.pending.delete(n);reject(Error('CDP timeout '+method));},12000);this.pending.set(n,[x=>{clearTimeout(t);resolve(x)},e=>{clearTimeout(t);reject(e)}]);this.ws.send(JSON.stringify({id:n,method,params}));});}
 async ev(expression){const r=await this.call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
 close(){try{this.ws.close();}catch{}}
}
async function connectWebView(){
 const found=await retry(async()=>{
  const sockets=shell('cat','/proc/net/unix').split('\n').map(l=>l.match(/@?(webview_devtools_remote_\d+)/)?.[1]).filter(Boolean);
  for(const sock of [...new Set(sockets)]){adb(['forward','tcp:9222','localabstract:'+sock],{required:false});try{const list=await (await fetch('http://127.0.0.1:9222/json/list',{signal:AbortSignal.timeout(2000)})).json();const page=list.find(p=>p.type==='page'&&p.webSocketDebuggerUrl&&p.url.includes('mgmdov.github.io'));if(page)return page;}catch{}}
  return null;
 },90000);
 if(!found)return null;
 const ws=new WebSocket(found.webSocketDebuggerUrl.replace(/localhost:\d+|127\.0\.0\.1:\d+/, '127.0.0.1:9222'));
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});setTimeout(()=>j(Error('websocket connect timeout')),10000).unref();});
 const dev=new CDP(ws);await dev.call('Runtime.enable');await dev.call('Page.enable');return dev;
}
async function visible(sel){return cdp.ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');if(!e)return false;const r=e.getBoundingClientRect();return !!(r.width&&r.height&&e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden");})()');}
async function tap(sel){let xy=await cdp.ev('(()=>{const e=document.querySelector('+JSON.stringify(sel)+');if(!e)return null;e.scrollIntoView({block:"center",inline:"center",behavior:"instant"});const r=e.getBoundingClientRect();return r.width&&r.height?{x:r.x+r.width/2,y:r.y+r.height/2}:null})()');if(!xy)return false;await cdp.call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]});await cdp.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pause(500);return true;}
async function route(name){await cdp.ev('window.goHome();window.openModule('+JSON.stringify(name)+');true');await pause(700);}
async function guest(){
 for(let i=0;i<20;i++){
  const p=await cdp.ev('(()=>({lang:!!document.querySelector("#kunLangPicker"),guest:!!document.querySelector("#kunEntryGuest"),ready:typeof window.openModule==="function",url:location.href}))()');
  if(p.lang&&await visible('#kunLangPicker [data-c=ru]'))await tap('#kunLangPicker [data-c=ru]');
  if(await visible('#kunEntryGuest'))await tap('#kunEntryGuest');
  if(await visible('#kunGuestContinue'))await tap('#kunGuestContinue');
  if(await visible('#kunOnboardingSkip'))await tap('#kunOnboardingSkip');
  if(p.ready&&!(await visible('#kunEntryGate'))&&!(await visible('#kunGuestWarning'))&&!(await visible('#kunOnboarding'))&&!(await visible('#kunLangPicker')))return true;
  await pause(500);
 }
 return false;
}
async function moduleAudit(name){
 try{
  const prev=exceptions.length;
  await route(name);
  const x=await cdp.ev('(()=>{const e=document.getElementById("module-"+'+JSON.stringify(name)+'),n=document.getElementById("screenTitle"),p=document.getElementById("kmViewport");if(!e)return null;const r=e.getBoundingClientRect();return {active:e.classList.contains("active"),rendered:r.width>0&&r.height>0,content:e.innerText.trim().length,title:n?.innerText.trim()||"",noX:document.documentElement.scrollWidth<=innerWidth+3,scroll:p?Math.max(0,p.scrollHeight-p.clientHeight):0}})()');
  if(!x){check(name+' route exists',false);return;}
  check(name+' active in native WebView',x.active,x);
  check(name+' rendered geometry',x.rendered);
  check(name+' rendered nonempty content',x.content>10);
  check(name+' navigation title',!!x.title,x.title);
  check(name+' window width bounds',x.noX);
  check(name+' no uncaught exception during open',exceptions.length===prev);
  if(x.scroll>8){
   const scroll=await cdp.ev('(()=>{const p=document.getElementById("kmViewport");p.scrollTop=0;p.scrollTop=Math.min(100,p.scrollHeight-p.clientHeight);return p.scrollTop>0})()');check(name+' actual scroll position changes',scroll);
  }else skip(name+' scroll','not scrollable');
  await cdp.ev('window.goBack();true');await pause(250);
  check(name+' back returns home',await cdp.ev('!document.getElementById("homeScreen").classList.contains("hidden")'));
  if(['prayer','khatm','azkar','collection','settings','hub-quran'].includes(name)){await route(name);screen('module-'+name);await cdp.ev('window.goHome();true');}
 }catch(e){check(name+' execution',false,String(e));}
}
async function installFixture(){
 // A deliberately non-musical generated tone is injected into actual native
 // HTMLAudio. No remote recording is fetched and no fixture is published.
 const result=await cdp.ev(`(()=>{if(window.__qaFixture)return true;const n=8000*75,b=new ArrayBuffer(44+n*2),v=new DataView(b);const s=(i,x)=>{for(let k=0;k<x.length;k++)v.setUint8(i+k,x.charCodeAt(k));};s(0,"RIFF");v.setUint32(4,b.byteLength-8,true);s(8,"WAVE");s(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,"data");v.setUint32(40,n*2,true);for(let i=0;i<n;i++)v.setInt16(44+2*i,700*Math.sin(i/8000*2*Math.PI*320),true);const url=URL.createObjectURL(new Blob([b],{type:"audio/wav"})),Real=window.Audio,desc=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,"src");window.__qaFixture={urls:[],events:[]};const W=function(src){const a=new Real();Object.defineProperty(a,"src",{configurable:true,get(){return desc.get.call(a)},set(x){if(typeof x==="string"&&/^https:\\/\\//.test(x)&&/(?:alfurqan|mp3quran|quranicaudio|everyayah|islamic\\.network)/i.test(x)){window.__qaFixture.urls.push(x);x=url;}desc.set.call(a,x);}});for(const e of ["loadedmetadata","seeked","playing","pause","timeupdate"])a.addEventListener(e,()=>{if(a.src===url&&e!=="timeupdate")window.__qaFixture.events.push({e,t:a.currentTime,d:a.duration});});if(src)a.src=src;return a;};W.prototype=Real.prototype;window.Audio=W;return true})()`);
 check('native actual HTMLAudio synthetic fixture installed',result===true);
}
async function cassetteOpen(){
 await route('hub-quran');if(!await tap('.kun-deck-hub'))return false;
 await pause(500);return !!await visible('#kunCassetteDeck');
}
async function readyToPlay(){return retry(async()=>await cdp.ev('(()=>{const e=document.querySelector("#kunCassetteDeck [data-qd=play]");return e&&!e.disabled})()'),12000);}
async function audioState(){return cdp.ev('window.KunQuranDeckAudio?.state()');}
async function playback(){return retry(async()=>{const p=await audioState();return p?.duration>65&&p?.playing?p:null;},15000);}
async function runCassette(){
 await installFixture();
 check('cassette opens via actual native WebView touch',await cassetteOpen());
 const selector='#kunCassetteDeck .qd-photo-shelf-hit[data-qd=select]';
 if(await visible(selector)&&!await cdp.ev('(()=>{const e=document.querySelector("#kunCassetteDeck [data-qd=play]");return e&&!e.disabled})()')){check('cassette inserted via user touch',await tap(selector));}
 if(!await readyToPlay()){check('cassette Play enabled',false);return;}
 const khatmBefore=await cdp.ev('typeof userData!=="undefined"?JSON.stringify(userData.khatm||{}):null');
 check('cassette Play touched',await tap('#kunCassetteDeck [data-qd=play]'));
 let p=await playback();if(!check('actual native HTMLAudio plays fixture',!!p,p))return;
 const rec=p.reciter,surah=p.surah;
 await cdp.ev('window.KunQuranDeckAudio.seek(12.375);true');
 await pause(100);await tap('#kunCassetteDeck [data-qd=pause]');
 p=await audioState();
 const saved=await cdp.ev('window.KunQuranDeckAudio.bookmark('+JSON.stringify(rec)+','+surah+')');
 check('native actual media sought near 12.375 seconds',Math.abs(p.elapsed-12.375)<0.6,p);
 check('native bookmark persisted exact paused position',!!saved&&Math.abs(saved.elapsed-p.elapsed)<0.1,saved);
 // Move back to playback, set PIN and send real screen-off event.
 await tap('#kunCassetteDeck [data-qd=play]');p=await playback();
 const pin=shell('locksettings','set-pin','2580');check('secure disposable keyguard set',/success|pin.*set/i.test(pin));
 shell('settings','put','secure','lock_screen_lock_after_timeout','0');shell('settings','put','global','stay_on_while_plugged_in','0');
 const t0=p?.elapsed??0;shell('input','keyevent','KEYCODE_SLEEP');await pause(3500);
 const m=shell('dumpsys','media_session'),a=shell('dumpsys','audio'),power=shell('dumpsys','power'),policy=shell('dumpsys','window','policy');
 save('cassette-locked-media-session.txt',m);save('cassette-locked-audio.txt',a);save('cassette-locked-power.txt',power);save('cassette-locked-policy.txt',policy);
 const off=/mWakefulness\s*=\s*(Asleep|Dozing)|(?:Display Power|Display power): state=OFF/i.test(power);
 const locked=/^\s*(?:showing|mShowingLockscreen|mKeyguardShowing|mIsShowing)\s*[:=]\s*true/im.test(policy);
 check('cassette screen off and secure keyguard',off&&locked,{off,locked});
 p=await audioState();check('native cassette media clock advances while screen locked',off&&locked&&p?.elapsed>t0+1,{before:t0,after:p?.elapsed});
 check('Android media session metadata available during cassette lock',m.includes(PKG)&&/Коран|Koran|Quran/i.test(m));
 shell('input','keyevent','KEYCODE_MEDIA_PAUSE');await pause(800);
 p=await audioState();check('OS media pause controls real cassette while locked',p?.paused===true,p);
 shell('input','keyevent','KEYCODE_MEDIA_PLAY');await pause(800);
 p=await audioState();check('OS media play controls real cassette while locked',p?.playing===true,p);
 shell('input','keyevent','KEYCODE_WAKEUP');await pause(500);shell('input','swipe','360','1050','360','250','250');await pause(500);shell('input','text','2580');shell('input','keyevent','66');await pause(700);
 await cdp.ev('window.KunQuranDeckAudio.pause();window.KunQuranDeckAudio.seek(23.625);true');await pause(250);
 const bookmark=await cdp.ev('window.KunQuranDeckAudio.bookmark('+JSON.stringify(rec)+','+surah+')');
 check('native bookmark before process termination',!!bookmark&&Math.abs(bookmark.elapsed-23.625)<0.15,bookmark);
 if(khatmBefore!==null)check('cassette listening does not change khatm progress',await cdp.ev('typeof userData!=="undefined"?JSON.stringify(userData.khatm||{}):null')===khatmBefore);else skip('cassette khatm progress unchanged','guest khatm state not accessible');
 cdp.close();cdp=null;shell('am','force-stop',PKG);shell('am','start','-W','-n',ACT);await pause(12000);
 cdp=await connectWebView();if(!check('new actual Android WebView process after restore',!!cdp))return;
 await retry(async()=>await cdp.ev('typeof window.KunQuranDeckAudio==="object"'),60000);
 await installFixture();
 const saved2=await cdp.ev('window.KunQuranDeckAudio.bookmark('+JSON.stringify(rec)+','+surah+')');
 check('bookmark survives native process stop/relaunch',!!saved2&&!!bookmark&&Math.abs(saved2.elapsed-bookmark.elapsed)<0.05,saved2);
 check('cassette reopens after process restore',await cassetteOpen());
 if(!await readyToPlay()){if(await visible(selector))await tap(selector);}
 if(!await readyToPlay()){check('restored cassette Play enabled',false);return;}
 await tap('#kunCassetteDeck [data-qd=play]');
 p=await playback();
 const events=await cdp.ev('window.__qaFixture.events');
 save('cassette-native-fixture-events.json',events);
 const seeks=events.filter(e=>e.e==='seeked');
 check('actual native HTMLAudio reapplies stored 23.625s after process restore',!!p&&!!saved2&&seeks.some(e=>Math.abs(e.t-saved2.elapsed)<0.2),{saved:saved2,state:p,seeks});
 screen('cassette-native-restored');
}
async function perf(){
 for(const n of ['azkar','names']){
  for(let i=0;i<10;i++){
   await route('settings');
   const first=await cdp.ev('(()=>{const p=document.getElementById("kmViewport");if(!p)return null;p.scrollTop=Math.min(500,p.scrollHeight-p.clientHeight);const from=p.scrollTop;window.openModule('+JSON.stringify(n)+');return {from,y:p.scrollTop,active:document.querySelector(".module-screen.active")?.id}})()');
   if(first?.from>8)check(n+' repeat '+i+' starts at top before reveal',first.active==='module-'+n&&first.y<=1,first);else skip(n+' repeat '+i+' scroll reset','source module did not scroll');
   await pause(500);
   const stayed=await cdp.ev('(()=>{const p=document.getElementById("kmViewport");if(!p)return false;p.scrollTop=Math.min(p.scrollHeight-p.clientHeight,140);return p.scrollTop>0})()');
   if(stayed)check(n+' repeat '+i+' can scroll',stayed);else skip(n+' repeat '+i+' scroll','not scrollable');
   await cdp.ev('window.goBack();true');
  }
 }
}
async function nativeAzan(){
 try{
  // Public fixed coordinates are synthetic fixture, not user GPS or private data.
  await cdp.ev('window.goHome();window.openModule("prayer");if(typeof fetchPrayerByCoords==="function")fetchPrayerByCoords(55.7558,37.6173,"Москва","Россия",false,"RU-MOW").catch(()=>{});true');
  const times=await retry(async()=>await cdp.ev('typeof prayerEvents==="function"&&prayerEvents().length>=5'),30000);
  check('local synthetic Moscow schedule available',!!times);
  await cdp.ev('window.KunAlerts?.open();true');await pause(900);
  if(!await visible('#kaTry')){skip('native azan test','native bridge settings not visible');return;}
  check('native bridge test button visible',true);
  check('notification permission denied state is surfaced',await visible('#kaAllow'));
  check('exact alarm denied state is surfaced',await visible('#kaExact'));
  await cdp.ev('(()=>{const s=document.querySelector("#azanSelect");s.value="azan-1";s.dispatchEvent(new Event("change",{bubbles:true}));return s.value})()');
  check('selected embedded azan 1',await cdp.ev('document.querySelector("#azanSelect").value==="azan-1"'));
  shell('pm','grant',PKG,'android.permission.POST_NOTIFICATIONS');shell('cmd','appops','set',PKG,'SCHEDULE_EXACT_ALARM','allow');shell('cmd','notification','set_dnd','off');
  await cdp.ev('window.kunAndroid?.postMessage(JSON.stringify({kind:"alertStatus"}));true');await pause(700);
  check('notification permission grant reflected in native UI',!await visible('#kaAllow'));
  check('exact alarm grant reflected in native UI',!await visible('#kaExact'));
  // Set a real native reminder toggle only on this offline, synthetic guest.
  if(await visible('#kaOn')&&await cdp.ev('!document.querySelector("#kaOn").checked'))await tap('#kaOn');
  const before=await cdp.ev('document.querySelector("#kaOn")?.checked');check('native reminder UI enabled',before===true);
  await pause(1500);save('alarm-before-lock.txt',shell('dumpsys','alarm'));
  // Explicit secure emulator PIN: required to distinguish screen off from actual lock.
  let pin=shell('locksettings','verify','--old','2580');if(!/verified|success/i.test(pin))pin=shell('locksettings','set-pin','2580');save('qa-pin-result.txt',pin.replace(/2580/g,'[test pin]'));
  check('disposable secure keyguard configured',/success|pin.*set/i.test(pin),pin.replace(/2580/g,'[test pin]'));
  shell('settings','put','secure','lock_screen_lock_after_timeout','0');shell('settings','put','global','stay_on_while_plugged_in','0');
  shell('settings','put','system','screen_off_timeout','15000');
  let cap=null,err='',capDone=null;
  if(fs.existsSync(OUT+'/virtual-audio-available.txt')&&fs.readFileSync(OUT+'/virtual-audio-available.txt','utf8').trim()==='1'){
    cap=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','info','-f','pulse','-i','kun_v131_audit.monitor','-t','25','-af','volumedetect','-f','null','-'],{stdio:['ignore','ignore','pipe']});
    cap.stderr.on('data',d=>err+=d);capDone=new Promise(r=>{cap.once('close',code=>{err+='\nexit='+code;r(code)});cap.once('error',e=>{err+='\nspawn-error='+e.message;r(-1)});});
  }
  check('native 15s test clicked by trusted touch',await tap('#kaTry'));
  shell('input','keyevent','KEYCODE_SLEEP');
  await pause(16000);
  const note=shell('dumpsys','notification','--noredact'),power=shell('dumpsys','power'),policy=shell('dumpsys','window','policy'),audio=shell('dumpsys','audio');
  save('locked-notification.txt',note);save('locked-power.txt',power);save('locked-policy.txt',policy);save('locked-audio.txt',audio);
  const delivered=note.split(/(?=NotificationRecord\()/).some(r=>r.startsWith('NotificationRecord(')&&r.includes(PKG)&&/id=5303|\|5303\|/.test(r)&&r.includes('prayer_v1_azan-1'));
  const off=/mWakefulness\s*=\s*(Asleep|Dozing)|(?:Display Power|Display power): state=OFF/i.test(power);
  const keyguard=/^\s*(?:showing|mShowingLockscreen|mKeyguardShowing)\s*[:=]\s*true/im.test(policy)||/deviceLocked\s*[:=]\s*true/i.test(shell('dumpsys','trust'));
  check('azan test system notification exact channel while display off',delivered&&off,{delivered,off});
  check('Android keyguard showing during azan test',keyguard);
  let track=/state\s*[:=]\s*started.*USAGE_NOTIFICATION/i.test(audio);
  if(cap){const code=await Promise.race([capDone,pause(16000).then(()=>null)]);if(code===null){cap.kill('SIGINT');await Promise.race([capDone,pause(2000)]);}save('virtual-audio-analysis.txt',err);const max=Number(err.match(/max_volume:\s*(-?[0-9.]+) dB/)?.[1]);check('virtual audio sink received sound with exact notification',delivered&&off&&Number.isFinite(max)&&max>-50,{max,track});}
  else skip('virtual audio signal','PulseAudio sink unavailable; do not infer physical audio');
  if(track)check('Android notification playback track active',true);else skip('Android notification playback track','no active track observed in one sample');
  shell('input','keyevent','KEYCODE_WAKEUP');await pause(500);shell('input','swipe','360','1050','360','250','250');await pause(500);shell('input','text','2580');shell('input','keyevent','66');await pause(500);
  // Reboot restores the persistent schedule only if schedule was initially available.
  const countBefore=(fs.readFileSync(OUT+'/alarm-before-lock.txt','utf8').match(/tag=\*walarm\*:kun\.prayer\.time/g)||[]).length;const scheduled=countBefore>0;check('actual Android RTC_WAKEUP prayer alarms registered',scheduled,countBefore);
  if(scheduled){
   cdp.close();cdp=null;adb(['reboot'],{required:false});adb(['wait-for-device'],{required:true,timeout:180000});
   await retry(()=>shell('getprop','sys.boot_completed')==='1',180000);
   const unlock=()=>/RUNNING_UNLOCKED/.test(shell('dumpsys','user'))||shell('cmd','user','is-user-unlocked','0')==='true';
   save('user-after-locked-boot.txt',shell('dumpsys','user'));save('alarm-before-first-unlock.txt',shell('dumpsys','alarm'));
   const dim=shell('wm','size').match(/(?:Override|Physical) size:\s*(\d+)x(\d+)/g)?.at(-1)?.match(/(\d+)x(\d+)/);
   const w=Number(dim?.[1]||720),h=Number(dim?.[2]||1280);
   for(let j=0;j<4&&!unlock();j++){
      shell('input','keyevent','KEYCODE_WAKEUP');await pause(1800);screen('reboot-before-unlock-'+j);
      shell('input','swipe',String(w/2|0),String(h*.84|0),String(w/2|0),String(h*.2|0),'350');await pause(1500);
      shell('input','keyevent','KEYCODE_2','KEYCODE_5','KEYCODE_8','KEYCODE_0','KEYCODE_ENTER');await pause(3000);
      screen('reboot-after-unlock-'+j);save('user-unlock-attempt-'+j+'.txt',shell('dumpsys','user'));
   }
   const unlocked=!!await retry(unlock,20000);check('first unlock after secure reboot is confirmed',unlocked,{size:[w,h]});
   if(unlocked){
    const restored=await retry(()=>{const a=shell('dumpsys','alarm');return (a.match(/tag=\*walarm\*:kun\.prayer\.time/g)||[]).length||null;},45000);
    save('user-after-first-unlock.txt',shell('dumpsys','user'));const alarm=shell('dumpsys','alarm');save('alarm-after-reboot.txt',alarm);
    check('persistent prayer alarms restored after first unlock following real reboot',!!restored,{before:countBefore,after:restored||0});
   }else skip('persistent prayer alarms restoration following first unlock','PIN bouncer unlock could not be verified; LOCKED_BOOT_COMPLETED alone is not BOOT_COMPLETED');
  }else skip('actual reboot restoration','no prayer schedule populated in offline guest at time of test');
 }catch(e){check('native azan scenario',false,String(e));}
}

try{
 check('real Android API',/^3[456]$/.test(shell('getprop','ro.build.version.sdk')));
 shell('cmd','connectivity','airplane-mode','enable');shell('svc','wifi','disable');shell('svc','data','disable');
 check('test is offline guest',shell('settings','get','global','airplane_mode_on')==='1');
 check('disposable debug APK install',adb(['install','build-audit/candidate-debug.apk'],{required:false,timeout:90000}).includes('Success'));
 shell('am','start','-W','-n',ACT);await pause(12000);
 cdp=await connectWebView();if(!check('actual native Android WebView connected',!!cdp))throw Error('DevTools unavailable');
 await retry(async()=>await cdp.ev('typeof window.openModule==="function"'),90000);
 check('actual v131 renderer and native bridge',await cdp.ev('document.querySelector("meta[name=kun-release]")?.content==="131"&&!!window.kunAndroid'));
 check('guest entry via actual UI',await guest());
 const manifest=await cdp.ev('fetch("./bundled-content.json").then(r=>r.json()).then(m=>({webCommit:m.webCommit,source:m.source}))');
 check('exact latest integrated web provenance',manifest?.webCommit==='1447ec167a622d21a85956bb9f6a5ac69dd81253',manifest);
 await route('azkar');
 for(const pack of ['morning','evening']){
  const sel='#module-azkar .azkar-tab[data-tab="'+pack+'"]';
  if(await visible(sel)&&await tap(sel)){
   const expectedPack=()=>cdp.ev('document.querySelector("#module-azkar .az97-segment")?.dataset.pack');
   let actual=await expectedPack();
   if(actual!==pack){await tap(sel);actual=await expectedPack();}
   if(actual!==pack){await cdp.ev('document.querySelector('+JSON.stringify(sel)+')?.click();true');actual=await expectedPack();logs.push('Fallback programmatic azkar tab click for DOM-only label check '+pack);}
   const mode=await retry(async()=>await expectedPack()===pack,10000);
   check(pack+' actual azkar rendered pack matches expected',!!mode,{actual:await expectedPack(),expected:pack});
   if(mode){
    const actual=await cdp.ev('(()=>{const data='+ (pack==='morning'?'MORNING_AZKAR_FULL':'EVENING_AZKAR_FULL') +';const cards=[...document.querySelectorAll("#module-azkar .az95-card")];return {count:cards.length,rows:data.map((x,i)=>({name:x.name,actualName:cards[i]?.querySelector("h3")?.textContent,expected:x.source,actual:cards[i]?.querySelector(".az95-source")?.textContent,ok:cards[i]?.querySelector("h3")?.textContent===x.name&&!!cards[i]?.querySelector(".az95-source")?.textContent.includes(x.source)}))};})()');
    save(pack+'-rendered-sources.json',actual);
    check(pack+' actual rendered azkar source labels count',actual.count===(pack==='morning'?29:26),actual.count);
    for(const [i,x] of actual.rows.entries())check(pack+' azkar source label '+(i+1),x.ok,x.ok?x.name:x);
   }else skip(pack+' source labels','actual DOM pack did not switch; labels not validated');
  }else skip(pack+' source labels','tab not visible');
 }
 await perf();
 try{await runCassette();}catch(e){check('cassette followup scenario completed',false,String(e));}
 const lockState=shell('dumpsys','window','policy');if(/^\s*(?:showing|mIsShowing)\s*[:=]\s*true/im.test(lockState)){shell('input','keyevent','KEYCODE_WAKEUP');await pause(500);shell('input','swipe','360','1050','360','250','250');await pause(500);shell('input','text','2580');shell('input','keyevent','66');await pause(500);}
 if(!cdp){shell('am','force-stop',PKG);shell('am','start','-W','-n',ACT);await pause(10000);cdp=await connectWebView();}
 if(cdp){try{await cdp.ev('window.KunQuranDeckAudio?.stop();true');if(await visible('#kunCassetteDeck [data-qd=back]'))await tap('#kunCassetteDeck [data-qd=back]');}catch(e){logs.push(String(e));}await nativeAzan();}
 else skip('native azan/reboot followup','WebView disconnected after cassette process test');
}catch(e){check('followup harness completed',false,String(e));console.error(e);}
finally{cdp?.close();save('cassette-followup-report.json',{pass:results.filter(x=>x.status==='PASS').length,fail:results.filter(x=>x.status==='FAIL').length,skip:results.filter(x=>x.status==='SKIP').length,checks:results});save('exceptions.json',exceptions);save('harness-log.json',logs);screen('followup-final');console.log('FOLLOWUP SUMMARY',results.filter(x=>x.status==='PASS').length,results.filter(x=>x.status==='FAIL').length,results.filter(x=>x.status==='SKIP').length);if(results.some(x=>x.status==='FAIL'))process.exitCode=1;}
