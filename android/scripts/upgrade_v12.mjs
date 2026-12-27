import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const out=process.env.RUNNER_TEMP+'/screens';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const expect=(x,m)=>{if(!x)throw Error(m)};
const adb=(...args)=>execFileSync('adb',args,{encoding:'utf8',timeout:60000,maxBuffer:10e6}).trim();
const shot=name=>fs.writeFileSync(out+'/'+name+'.png',execFileSync('adb',['exec-out','screencap','-p'],{maxBuffer:10e6,timeout:60000}));
const uid=p=>adb('shell','cmd','package','list','packages','-U',p).match(/uid:(\d+)/)?.[1];
const version=p=>adb('shell','dumpsys','package',p).match(/versionCode=(\d+)/)?.[1];
const start=(p,offline=false)=>adb('shell','am','start','-W','-n',p+'/com.kunmusliman.app.MainActivity',...(offline?['--ez','offline_test','true']:[]));
const force=p=>adb('shell','am','force-stop',p);
async function nativeXml(label){
  for(let i=0;i<8;i++){
    adb('shell','uiautomator','dump','/sdcard/kun-ui.xml');
    let x=adb('shell','cat','/sdcard/kun-ui.xml');
    if(x.includes(label))return x;
    await sleep(900)
  }throw Error('Native UI missing '+label);
}
function tapNode(xml,label){
  let node=xml.match(/<node[^>]+>/g).find(x=>x.toLowerCase().includes(('text="'+label+'"').toLowerCase()));
  expect(node,'No node '+label);
  const b=node.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).slice(1).map(Number);
  adb('shell','input','tap',String((b[0]+b[2])>>1),String((b[1]+b[3])>>1));
}
const release='com.kunmusliman.app', debug=release+'.test';
adb('install','v11/release-unsigned-qa.apk');
expect(version(release)==='2','Version 1.1 missing');
const releaseUid=uid(release);expect(releaseUid,'Release UID missing');
start(release,true);
await sleep(2500);
for(let page=1;page<3;page++){
  let x=await nativeXml(page+' / 604');tapNode(x,'‹ Следующая');await sleep(500);
}
await nativeXml('3 / 604');shot('01-release-v11-native-page3');
force(release);
const prefs=adb('shell','cat','/data/user/0/'+release+'/shared_prefs/kun.xml');
expect(prefs.includes('name="page" value="3"'),'Page 3 not saved by 1.1');
adb('install','-r','v12/release-unsigned-qa.apk');
expect(version(release)==='3','Version 3 missing');
expect(uid(release)===releaseUid,'Update changed UID');
start(release,true);await sleep(1800);
await nativeXml('3 / 604');shot('02-release-v12-native-page3');
force(release);start(release);await sleep(12e3);shot('03-release-v12-offline-start');
force(release);
fs.writeFileSync(out+'/release-proof.json',JSON.stringify({package:release,versionBefore:2,versionAfter:3,sameInstalledUid:true,nativeOfflinePagePreserved:3,networkBlocked:true,signing:'disposable QA certificate; permanent release certificates verified separately'},null,2));
// Separate debug-suffix test supplies a controlled synthetic HTML response to
// the old WebView while external network is blocked. No user/Firebase account.
async function connect(p){
 const pid=adb('shell','pidof',p).split(/\s+/)[0];expect(pid,'Missing WebView process');
 adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid);
 let target;
 for(let i=0;i<30;i++){
   try{target=(await (await fetch('http://127.0.0.1:9222/json')).json()).find(x=>x.type==='page');if(target)break}catch{}
   await sleep(1000);
 }
 expect(target,'Missing DevTools target');
 const ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((ok,no)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',no,{once:true})});
 let id=0;const waiting=new Map();let paused=null;
 ws.addEventListener('message',e=>{
   const x=JSON.parse(e.data);
   if(x.id&&waiting.has(x.id)){const {ok,no}=waiting.get(x.id);waiting.delete(x.id);x.error?no(Error(JSON.stringify(x.error))):ok(x.result)}
   if(x.method==='Fetch.requestPaused'&&paused)paused(x.params);
 });
 const call=(method,params={})=>new Promise((ok,no)=>{let n=++id;waiting.set(n,{ok,no});ws.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(waiting.delete(n))no(Error(method+' timeout'))},45000).unref()});
 const ev=async expression=>{let r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const until=async(expression,n=60)=>{for(let i=0;i<n;i++){try{if(await ev(expression))return}catch{}await sleep(1000)}throw Error('Wait failed: '+expression)};
 return {call,ev,until,onPaused:f=>paused=f,close:()=>ws.close()};
}
adb('install','v11/test-qa.apk');const debugUid=uid(debug);expect(debugUid,'Debug UID missing');
start(debug);await sleep(5e3);
let c=await connect(debug);
const base='https://mgmdov.github.io/Kunmusliman/';
const fixture=base+'upgrade-qa.html';
await c.call('Fetch.enable',{patterns:[{urlPattern:fixture,requestStage:'Request'}]});
c.onPaused(req=>{
 c.call('Fetch.fulfillRequest',{requestId:req.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],body:Buffer.from('<!doctype html><meta charset=utf-8><title>Local storage upgrade fixture</title><p>Disposable QA</p>').toString('base64')}).catch(e=>console.error(e.message));
});
await c.call('Page.navigate',{url:fixture});
await c.until("location.href==="+JSON.stringify(fixture)+" && document.title==='Local storage upgrade fixture'");
const values={
 'muslim_tracker_theme':'light',
 'prayerLocation':JSON.stringify({city:'Грозный',country:'Россия',lat:43.318,lng:45.698,auto:false,method:'14',school:'0'}),
 'qr_last':JSON.stringify({p:3,s:2,a:6,t:1760000000000}),
 'kunmusliman_entry_choice_v1':'guest',
 'kun_lang_v1':'ru'
};
const seeded=await c.ev("(async()=>{const v="+JSON.stringify(values)+";for(const [k,x] of Object.entries(v))localStorage.setItem(k,x);let old=await caches.open('kunmusliman-qa-old');await old.put("+JSON.stringify(base)+",new Response('stale fixture'));await caches.open('unrelated-qa-preserve');return {storage:Object.fromEntries(Object.keys(v).map(k=>[k,localStorage.getItem(k)])),caches:await caches.keys()}})()");
expect(seeded.storage.qr_last===values.qr_last,'Fixture not seeded');
fs.writeFileSync(out+'/seeded-storage.json',JSON.stringify(seeded,null,2));
c.close();await sleep(2500);force(debug);
adb('install','-r','v12/test-qa.apk');expect(uid(debug)===debugUid,'Debug update changed UID');
expect(version(debug)==='3','Debug version 3 not installed');
start(debug);await sleep(18e3);
c=await connect(debug);
try{
 await c.until("location.href.startsWith("+JSON.stringify(base)+") && !!document.querySelector('.tab-item') && !!window.__kunEntryReady",90);
 let actual=await c.ev("(async()=>({theme:localStorage.getItem('muslim_tracker_theme'),city:JSON.parse(localStorage.getItem('prayerLocation')||'null')?.city,page:JSON.parse(localStorage.getItem('qr_last')||'null')?.p,choice:localStorage.getItem('kunmusliman_entry_choice_v1'),bundle:(await(await fetch('bundled-content.json')).json()).version,externalReachable:await fetch('https://example.com',{cache:'no-store'}).then(()=>true).catch(()=>false),cacheNames:await caches.keys()}))()");
 expect(actual.theme==='light','Theme changed');expect(actual.city==='Грозный','City changed');expect(actual.page===3,'Reading position changed');expect(actual.choice==='guest','Guest selection changed');expect(actual.bundle==='1.2','Not bundled version 1.2');expect(actual.externalReachable===false,'Unexpected external access');
 await c.until("caches.keys().then(a=>!a.includes('kunmusliman-qa-old')&&a.includes('unrelated-qa-preserve'))",60);
 actual.cacheNames=await c.ev('caches.keys()');shot('04-debug-v12-web-retained');
 fs.writeFileSync(out+'/web-upgrade-proof.json',JSON.stringify(actual,null,2));
}finally{c.close()}

