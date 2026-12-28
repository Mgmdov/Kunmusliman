const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('sw.js','utf8');
const scopesrc=fs.readFileSync('js/modules/prayer-push.js','utf8');
const i='a'.repeat(40), now=1760000000000;
const scope='https://mgmdov.github.io/Kunmusliman/';
function browser(consent){
 const listeners={}, shows=[], gets=[];
 const fixedDate={now:()=>now};
 const sw={location:{origin:new URL(scope).origin},registration:{scope,async showNotification(...a){shows.push(a)}},addEventListener:(k,f)=>listeners[k]=f};
 const ctx=vm.createContext({self:sw,Date:fixedDate,URL,caches:{open:async n=>({match:async href=>{gets.push([n,href]);return consent?{json:async()=>consent}:null;}})}});
 vm.runInContext(src,ctx);
 return {shows,gets,async dispatch(m){let p;listeners.push({data:{json:()=>m},waitUntil:v=>{p=v}});await p;}};
}
const msg={kind:'kun-prayer-reminder-v1',i,r:9,k:'Fajr:2026-12-19',title:'Кун Муслиман',body:'Фаджр через 5 мин.',until:now+60000};
test('only enabled installation and current revision display; stable notification tag',async()=>{
 const b=browser({i,r:9,until:now+100000});
 await b.dispatch(msg); assert.equal(b.shows.length,1);
 assert.ok(b.shows[0][1].tag.endsWith('Fajr:2026-12-19'));
 assert.deepEqual(b.gets[0],['kun-prayer-consent-v1',scope+'__kun_prayer_opt_in__']);
 await b.dispatch({...msg,r:8});await b.dispatch({...msg,i:'b'.repeat(40)});await b.dispatch({...msg,until:now-1});assert.equal(b.shows.length,1);
});
test('revoked or missing device consent rejects old queued pushes',async()=>{
 for(const c of [null,{i,r:9,until:now-1}]){
  const b=browser(c);await b.dispatch(msg);assert.equal(b.shows.length,0);
 }
});
test('private feature only appears when bound; caller does not prompt on initialization',()=>{
 assert.match(scopesrc,/row.hidden=!active\(\).*reg/);
 assert.equal((scopesrc.match(/pushManager\.subscribe\(/g)||[]).length,1);
 assert.ok(scopesrc.indexOf("addEventListener('click'") < scopesrc.indexOf('pushManager.subscribe('));
 assert.match(src,/key !== PRAYER_CACHE/);
});
test('live settings wiring: opt in, update lead, change city, unsupported city revokes consent',async()=>{
 const handlers={}, dpHandlers={}, stored=new Map(), opts=new Map(), calls=[], u={uid:'owner-fixture',getIdToken:async()=> 'matching-token'};
 let picked='grozny',rev=0;
 const sub={toJSON:()=>({endpoint:'https://web.push.apple.com/probe',keys:{}}),unsubscribe:async()=>{calls.push(['unsubscribe']);return true}};
 const reg={scope,active:true,pushManager:{subscribe:async()=>{calls.push(['tap-subscribe']);return sub;},getSubscription:async()=>sub}};
 const button={addEventListener:(k,fn)=>handlers[k]=fn}, row={}, stat={};
 const el={isConnected:true,querySelector:k=>({'#kpRow':row,'#kpToggle':button,'#kpStatus':stat})[k]};
 const document={currentScript:{src:scope+'js/modules/prayer-push.js'},addEventListener:(k,f)=>dpHandlers[k]=f};
 const window={PushManager:true,Notification:true,caches:true,_auth:{currentUser:u},kunPrayerPushCity:()=>picked,addEventListener(){}};
 const box={open:async()=>({delete:async k=>opts.delete(k),put:async(k,v)=>opts.set(k,await v.json())})};
 const ctx=vm.createContext({window,document,URL,Response,Intl,Date,Notification:{permission:'granted'},
  navigator:{standalone:true,userAgent:'iPhone',serviceWorker:{getRegistration:async()=>reg}},caches:box,
  localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},
  atob,AbortSignal,Uint8Array,crypto:globalThis.crypto,
  async fetch(url,request){
    assert.ok(url.startsWith('https://'));
    assert.equal(request.headers.Authorization,'Bearer matching-token');
    if(request.method==='GET')return Response.json({key:'AAAA',cities:['grozny','shali'],active:false});
    const body=JSON.parse(request.body);calls.push([request.method,body.city,body.lead]);
    if(request.method==='DELETE')return Response.json({active:false});
    return Response.json({active:true,next:Date.now()+3600000,revision:++rev,until:Date.now()+7*86400000});
  }});
 vm.runInContext(scopesrc,ctx);
 const w=window.kunPrayerPush;
 w.bind(el,()=>5);await w.refresh();assert.equal(row.hidden,false);
 handlers.click();await new Promise(r=>setImmediate(r));
 assert.equal(w.enabled(),true);assert.deepEqual(calls.slice(0,2),[['tap-subscribe'],['PUT','grozny',5]]);
 assert.equal(opts.get(scope+'__kun_prayer_opt_in__').r,1);
 assert.equal(await w.change(10),true);assert.deepEqual(calls.at(-1),['PUT','grozny',10]);
 picked='shali';dpHandlers['kunmusliman:prayer-times']();await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls.at(-1),['PUT','shali',10]);assert.equal(opts.get(scope+'__kun_prayer_opt_in__').r,3);
 picked=null;dpHandlers['kunmusliman:prayer-times']();await new Promise(r=>setImmediate(r));
 assert.equal(w.enabled(),false);assert.equal(opts.size,0);
 assert.deepEqual(calls.slice(-2),[['unsubscribe'],['DELETE',undefined,undefined]]);
});

test('failed local consent deletion is not silently treated as safe; retry clears pending guard',async()=>{
 const handlers={}, dpHandlers={}, stored=new Map(), opts=new Map(), calls=[], u={uid:'owner-fixture',getIdToken:async()=> 'matching-token'};
 let picked='grozny',rev=0,failDelete=false;
 const sub={toJSON:()=>({endpoint:'https://web.push.apple.com/probe',keys:{}}),unsubscribe:async()=>{calls.push(['unsubscribe']);return true}};
 const reg={scope,active:true,pushManager:{subscribe:async()=>{calls.push(['tap-subscribe']);return sub;},getSubscription:async()=>sub}};
 const button={addEventListener:(k,fn)=>handlers[k]=fn}, row={}, stat={};
 const el={isConnected:true,querySelector:k=>({'#kpRow':row,'#kpToggle':button,'#kpStatus':stat})[k]};
 const document={currentScript:{src:scope+'js/modules/prayer-push.js'},addEventListener:(k,f)=>dpHandlers[k]=f};
 const window={PushManager:true,Notification:true,caches:true,_auth:{currentUser:u},kunPrayerPushCity:()=>picked,addEventListener(){}};
 const box={open:async()=>({delete:async k=>{if(failDelete)throw Error('cache unavailable');return opts.delete(k)},put:async(k,v)=>opts.set(k,await v.json())})};
 const ctx=vm.createContext({window,document,URL,Response,Intl,Date,Notification:{permission:'granted'},
  navigator:{standalone:true,userAgent:'iPhone',serviceWorker:{getRegistration:async()=>reg}},caches:box,
  localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},
  atob,AbortSignal,Uint8Array,crypto:globalThis.crypto,
  async fetch(url,request){
    assert.ok(url.startsWith('https://'));
    assert.equal(request.headers.Authorization,'Bearer matching-token');
    if(request.method==='GET')return Response.json({key:'AAAA',cities:['grozny','shali'],active:false});
    const body=JSON.parse(request.body);calls.push([request.method,body.city,body.lead]);
    if(request.method==='DELETE')return Response.json({active:false});
    return Response.json({active:true,next:Date.now()+3600000,revision:++rev,until:Date.now()+7*86400000});
  }});
 vm.runInContext(scopesrc,ctx);
 const w=window.kunPrayerPush;
 w.bind(el,()=>5);await w.refresh();assert.equal(row.hidden,false);
 handlers.click();await new Promise(r=>setImmediate(r));
 assert.equal(w.enabled(),true);assert.deepEqual(calls.slice(0,2),[['tap-subscribe'],['PUT','grozny',5]]);
 assert.equal(opts.get(scope+'__kun_prayer_opt_in__').r,1);
 assert.equal(await w.change(10),true);assert.deepEqual(calls.at(-1),['PUT','grozny',10]);
 picked='shali';dpHandlers['kunmusliman:prayer-times']();await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls.at(-1),['PUT','shali',10]);assert.equal(opts.get(scope+'__kun_prayer_opt_in__').r,3);
 failDelete=true;picked=null;dpHandlers['kunmusliman:prayer-times']();await new Promise(r=>setImmediate(r));
 assert.equal(w.enabled(),false);assert.equal(opts.size,1);
 let pending=JSON.parse(stored.get('__kun_prayer_push_v2'));assert.equal(pending.active,false);assert.equal(pending.deliveryMayContinue,true);assert.match(button.textContent,/Повторить выключение/);assert.equal(button.disabled,false);
 failDelete=false;handlers.click();await new Promise(r=>setImmediate(r));assert.equal(opts.size,0);assert.equal(stored.has('__kun_prayer_push_v2'),false);
});
