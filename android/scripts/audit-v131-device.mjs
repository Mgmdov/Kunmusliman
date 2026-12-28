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
  const pin=shell('locksettings','set-pin','2580');save('qa-pin-result.txt',pin.replace(/2580/g,'[test pin]'));
  check('disposable secure keyguard configured',/success|pin.*set/i.test(pin),pin.replace(/2580/g,'[test pin]'));
  shell('settings','put','secure','lock_screen_lock_after_timeout','0');shell('settings','put','global','stay_on_while_plugged_in','0');
  shell('settings','put','system','screen_off_timeout','15000');
  let cap=null,err='';
  if(fs.existsSync(OUT+'/virtual-audio-available.txt')&&fs.readFileSync(OUT+'/virtual-audio-available.txt','utf8').trim()==='1'){
    cap=spawn('ffmpeg',['-hide_banner','-f','pulse','-i','kun_v131_audit.monitor','-t','22','-af','volumedetect','-f','null','-'],{stdio:['ignore','ignore','pipe']});
    cap.stderr.on('data',d=>err+=d);cap.on('error',()=>{});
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
  if(cap){await pause(6500);cap.kill();save('virtual-audio-analysis.txt',err);const max=Number(err.match(/max_volume:\s*(-?[0-9.]+) dB/)?.[1]);check('virtual audio sink received sound with exact notification',delivered&&off&&Number.isFinite(max)&&max>-50,{max,track});}
  else skip('virtual audio signal','PulseAudio sink unavailable; do not infer physical audio');
  if(track)check('Android notification playback track active',true);else skip('Android notification playback track','no active track observed in one sample');
  shell('input','keyevent','KEYCODE_WAKEUP');await pause(500);shell('input','swipe','360','1050','360','250','250');await pause(500);shell('input','text','2580');shell('input','keyevent','66');await pause(500);
  // Reboot restores the persistent schedule only if schedule was initially available.
  const scheduled=fs.readFileSync(OUT+'/alarm-before-lock.txt','utf8').includes('kunalert://timer/');
  if(scheduled){
   cdp.close();cdp=null;adb(['reboot'],{required:false});adb(['wait-for-device'],{required:true,timeout:180000});
   await retry(()=>shell('getprop','sys.boot_completed')==='1',180000);shell('input','keyevent','KEYCODE_WAKEUP');shell('input','keyevent','82');await pause(800);shell('input','swipe','360','1050','360','200','250');await pause(500);shell('input','text','2580');shell('input','keyevent','66');await pause(6000);
   const alarm=shell('dumpsys','alarm');save('alarm-after-reboot.txt',alarm);check('persistent prayer alarms restored after real reboot',alarm.includes('kunalert://timer/'));
  }else skip('actual reboot restoration','no prayer schedule populated in offline guest at time of test');
 }catch(e){check('native azan scenario',false,String(e));}
}
try{
 const api=shell('getprop','ro.build.version.sdk');check('real Android emulator API',/^3[456]$/.test(api),api);
 check('Android kernel and emulator model',shell('getprop','ro.kernel.qemu')==='1'||/sdk_gphone|sdk_phone/i.test(shell('getprop','ro.product.model')),shell('getprop','ro.product.model'));
 shell('cmd','connectivity','airplane-mode','enable');shell('svc','wifi','disable');shell('svc','data','disable');
 check('disposable guest device offline',shell('settings','get','global','airplane_mode_on')==='1');
 const old=adb(['install','build-audit/old-test.apk'],{required:false,timeout:90000});const oldOk=check('disposable old 1.3 install',old.includes('Success'),old);
 let page2=false;
 if(oldOk){
  shell('pm','grant',PKG,'android.permission.POST_NOTIFICATIONS');shell('cmd','appops','set',PKG,'SCHEDULE_EXACT_ALARM','allow');
  const oldperm=shell('dumpsys','package',PKG);check('old disposable notification permission granted',/POST_NOTIFICATIONS: granted=true/.test(oldperm));check('old disposable exact alarm allowed',/allow/.test(shell('cmd','appops','get',PKG,'SCHEDULE_EXACT_ALARM')));
  let x=await openNativeOffline();check('old native offline Quran reader opened',!!x&&x.includes('604'));
  if(x&&tapNative(x,'Следующая')){await pause(900);x=await waitReader(2);page2=check('old native reader next page',!!x);}
  else skip('old page navigation','native accessibility target unavailable');
 }
 const newer=adb(['install','-r','build-audit/candidate-debug.apk'],{required:false,timeout:90000});check('v131 debug candidate install/update with disposable signature',newer.includes('Success'),newer);
 if(!newer.includes('Success'))throw Error('Candidate installation failed');
 const pkg=shell('dumpsys','package',PKG);save('installed-package.txt',pkg);
 check('installed package version code 4/name 1.3',/versionCode=4\b/.test(pkg)&&/versionName=1\.3\b/.test(pkg));
 if(oldOk){check('upgrade retained notification permission',/POST_NOTIFICATIONS: granted=true/.test(pkg));check('upgrade retained exact alarm appop',/allow/.test(shell('cmd','appops','get',PKG,'SCHEDULE_EXACT_ALARM')));}
 const offline=await openNativeOffline();check('new native offline Quran opens',!!offline&&offline.includes('604'));
 if(page2){check('disposable-key update retained old reading position',!!offline&&/2\s*\/\s*604/.test(offline));const pref=shell('run-as',PKG,'cat','shared_prefs/kun.xml');check('saved reader page 2 remains in native preferences',/<int name="page" value="2"/.test(pref));}
 else skip('update progress preservation','old page 2 not established');
 screen('offline-quran');
 const allWidgets=shell('dumpsys','appwidget');save('widgets-system.txt',allWidgets);
 for(const w of ['Prayer','Collection','Zikr','Salawat','Pair'])check('real system widget registered '+w,allWidgets.includes('KunWidgets$'+w)||pkg.includes('KunWidgets$'+w));
 shell('am','force-stop',PKG);shell('pm','revoke',PKG,'android.permission.POST_NOTIFICATIONS');shell('cmd','appops','set',PKG,'SCHEDULE_EXACT_ALARM','deny');shell('am','start','-W','-n',ACT);await pause(12000);
 cdp=await connectWebView();if(!check('actual Android WebView DevTools target connected',!!cdp))throw Error('No debug WebView target');
 const loaded=await retry(async()=>await cdp.ev('!!document.querySelector("meta[name=kun-release]")&&typeof window.openModule==="function"'),90000);
 check('native WebView app fully initialized',!!loaded);
 if(!loaded)throw Error('Native WebView shell not ready');
 check('new integrated v131 renderer actually loaded',await cdp.ev('document.querySelector("meta[name=kun-release]").content==="131"'));
 check('native Android JS bridge',await cdp.ev('!!window.kunAndroid&&/Android/i.test(navigator.userAgent)'));
 check('offline guest entry completed',await guest());
 screen('initial-home');
 const names=await cdp.ev('[...document.querySelectorAll(".module-screen[id^=module-]")].map(e=>e.id.slice(7))');
 check('full public module inventory',names.length>=25,names);
 for(const name of names.filter(n=>!/(admin|secret)/i.test(n)))await moduleAudit(name);
 for(const name of ['hub-quran','azkar','collection','settings']){await cdp.ev('window.goHome();true');const selector='.tab-item[data-tab="'+name+'"]';if(await visible(selector)&&await tap(selector))check('real touch bottom tab '+name,await cdp.ev('document.getElementById("module-"+'+JSON.stringify(name)+')?.classList.contains("active")'));else skip('real touch bottom tab '+name,'not visible');}
 await route('hub-quran');
 if(await visible('.kun-deck-hub')&&await tap('.kun-deck-hub')){const v=await cdp.ev('document.body.innerText.includes("Магнитофон")');check('cassette UI opens via real touch',v);screen('cassette');}
 else skip('cassette UI touch','entry not visible');
 await route('khatm');check('new Khatm reset action in renderer',await cdp.ev('!!document.getElementById("resetKhatmBtn")'));
 await nativeAzan();
}catch(e){check('device audit completed without harness failure',false,String(e));console.error(e);}
finally{
 cdp?.close();save('exceptions.json',exceptions);save('harness-log.json',logs);
 const summary={pass:results.filter(x=>x.status==='PASS').length,fail:results.filter(x=>x.status==='FAIL').length,skip:results.filter(x=>x.status==='SKIP').length,checks:results};
 save('device-report.json',summary);screen('final-screen');console.log('DEVICE SUMMARY',summary.pass,summary.fail,summary.skip);if(summary.fail)process.exitCode=1;
}
