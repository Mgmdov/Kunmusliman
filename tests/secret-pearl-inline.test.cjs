'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const source=fs.readFileSync('js/modules/secret-pearl-p24.js','utf8');
const m=Buffer.alloc(500000);m.write('glTF');m.writeUInt32LE(2,4);m.writeUInt32LE(m.length,8);const im=Buffer.alloc(64);im.write('RIFF');im.writeUInt32LE(im.length-8,4);im.write('WEBP',8);
const spec=b=>({mapValue:{fields:{bytes:{integerValue:String(b.length)},parts:{integerValue:String(Math.ceil(b.length/480000))},sha256:{stringValue:crypto.createHash('sha256').update(b).digest('hex')}}}});
function fixture(){let owns=true,uid='alice',requests=[],delay=null;const user=id=>({uid:id,getIdToken:async()=>id+'-test'});const root={document:{},_auth:{currentUser:user(uid)},_currentUser:user(uid),__kunEntryReady:true,__kunEntryUid:uid};const data={manifest:{version:{stringValue:'p24-pearl-v1'},files:{mapValue:{fields:{front:spec(im),back:spec(im),model:spec(m)}}}},'model-000':{data:{bytesValue:m.subarray(0,480000).toString('base64')}},'model-001':{data:{bytesValue:m.subarray(480000).toString('base64')}}};const ctx={window:root,collectionOwnedCardIds:()=>new Set(owns?['p24']:[]),AbortController,Uint8Array,DataView,Blob,atob,crypto:crypto.webcrypto,setTimeout,clearTimeout,fetch:async(url,opt)=>{const key=url.split('/').pop();requests.push({key,token:opt.headers.Authorization,cache:opt.cache});if(delay)await delay(key);return {ok:!!data[key],json:async()=>({fields:data[key]})}}};vm.runInNewContext(source.replace('root.kunPearlMount=mount;','root._test={loadPrivate,clearPool};root.kunPearlMount=mount;'),ctx);return{root,requests,change(id,value){uid=id;owns=value;root._currentUser=user(id);root._auth.currentUser=user(id);root.__kunEntryUid=id},delay(fn){delay=fn}};}
test('authenticated owner prefetch shares one verified asset request between gallery and detail, RAM only',async()=>{const f=fixture();f.change('bob',false);a.equal(await f.root._test.loadPrivate('model').catch(()=>null),null);a.equal(f.requests.length,0);f.change('alice',true);const [x,y]=await Promise.all([f.root._test.loadPrivate('model'),f.root._test.loadPrivate('model')]);a.equal(x,y);a.deepEqual(Buffer.from(await x.arrayBuffer()),m);a.deepEqual(f.requests.map(x=>x.key).sort(),['manifest','model-000','model-001']);a.ok(f.requests.every(x=>x.cache==='no-store'&&x.token==='Bearer alice-test'));await f.root._test.loadPrivate('model');a.equal(f.requests.length,3);f.root._test.clearPool();});
test('late prefetch from old account discarded, new owner gets independent manifest and bytes',async()=>{const f=fixture();let start,release;const started=new Promise(r=>start=r);f.delay(async key=>{if(key==='model-001'){start();await new Promise(r=>release=r)}});const pending=f.root._test.loadPrivate('model').catch(()=>null);await started;f.change('bob',true);f.root._test.clearPool();f.delay(null);release();a.equal(await pending,null);const x=await f.root._test.loadPrivate('model');a.deepEqual(Buffer.from(await x.arrayBuffer()),m);a.equal(f.requests.filter(x=>x.token==='Bearer bob-test').length,3);f.root._test.clearPool();});
test('inline setup only for active owned p24 slide; separate no-swipe zone, cleanup and cache invalidation',()=>{const carousel=fs.readFileSync('js/modules/collection-carousel-v100.js','utf8');a.match(carousel,/kunPearlInline\?\.mount/);a.match(carousel,/kunPearlInline\?\.stop/);a.match(source,/swiper-no-swiping/);a.match(source,/model-viewer/);a.match(source,/card\?\.id!=='p24'/);a.match(source,/URL\.revokeObjectURL/);a.match(source,/root\.kunPearlInvalidate=.*clearPool/);a.doesNotMatch(source,/localStorage|indexedDB|cache\.put|saveUserData|awardStars|unlockCard/);});
class Element{
 constructor(tag,parent=null){this.tagName=tag;this.parent=parent;this.children=[];this.hidden=false;this.tabIndex=0;this.attrs={};this.events={};this.className='';this.classList={add:(...args)=>this.className=[...new Set([...this.className.split(' '),...args])].filter(Boolean).join(' '),remove:x=>this.className=this.className.split(' ').filter(y=>y!==x).join(' '),contains:x=>this.className.split(' ').includes(x)}}
 get isConnected(){return !!this.root||!!this.parent?.isConnected}
 append(...els){els.forEach(el=>{el.parent=this;this.children.push(el)})}
 prepend(el){el.parent=this;this.children.unshift(el)}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this.attrs[k];if(k==='src')this.src=''}
 addEventListener(k,fn){this.events[k]=fn}
 querySelector(){return this.children.find(x=>x.tagName==='button')||null}
 closest(sel){return sel==='#module-collection.active'||sel==='#module-collection'?this.parent:null}
}
function domFixture(){
 let own=true,uid='alice',requests=0,revoked=[];const user=id=>({uid:id,getIdToken:async()=>id+'-test'});const mod=new Element('section');mod.root=true;const slide=new Element('div'),face=new Element('button');mod.append(slide);slide.append(face);const d={currentScript:{src:'https://example.test/js/modules/secret-pearl-p24.js'},createElement:tag=>new Element(tag)};
 const root={document:d,_auth:{currentUser:user(uid)},_currentUser:user(uid),__kunEntryReady:true,__kunEntryUid:uid};
 const data={manifest:{version:{stringValue:'p24-pearl-v1'},files:{mapValue:{fields:{front:spec(im),back:spec(im),model:spec(m)}}}},'model-000':{data:{bytesValue:m.subarray(0,480000).toString('base64')}},'model-001':{data:{bytesValue:m.subarray(480000).toString('base64')}}};
 const ctx={window:root,collectionOwnedCardIds:()=>new Set(own?['p24']:[]),AbortController,Uint8Array,DataView,Blob,atob,crypto:crypto.webcrypto,setTimeout,clearTimeout,URL:{createObjectURL:()=> 'blob:fixture',revokeObjectURL:u=>revoked.push(u)},fetch:async url=>{requests++;const key=url.split('/').pop();return {ok:!!data[key],json:async()=>({fields:data[key]})}}};
 // Replace only the browser-specific import/WebGL probe with deterministic fixtures.
 const testSource=source.replace(/function viewerReady\(\)\{[\s\S]*?\n\}/,'function viewerReady(){return Promise.resolve()}').replace('function webglReady(){return glAvailable??=(webgl())}','function webglReady(){return true}');
 vm.runInNewContext(testSource,ctx);
 return {root,slide,face,revoked,requests:()=>requests,change(id,owned){uid=id;own=owned;root._currentUser=user(uid);root._auth.currentUser=user(uid);root.__kunEntryUid=uid}};
}
async function until(fn){for(let i=0;i<200;i++){const out=fn();if(out)return out;await new Promise(r=>setTimeout(r,5))}throw Error('fixture timeout')}
test('active owned P24 mounts actual model element immediately with neutral loading state, then allows rotation without opening detail',async()=>{
 const f=domFixture();let active=true;const api=f.root.kunPearlInline;
 try{
  a.equal(api.mount(f.slide,{id:'p24'},()=>active),true);a.equal(f.face.hidden,true);
  let stage=f.slide.children[1];a.match(stage.className,/swiper-no-swiping/);a.equal(stage.children[0].textContent,'Готовим 3D-карточку…');
  const model=await until(()=>stage.children.find(el=>el.tagName==='model-viewer'));
  a.equal(model.src,'blob:fixture');a.ok(Object.hasOwn(model.attrs,'camera-controls'));a.equal(f.requests(),3);
  model.loaded=true;model.events.load();a.ok(stage.classList.contains('kp-inline-ready'));
  a.equal(api.mount(f.slide,{id:'p24'},()=>active),true);a.equal(f.slide.children[1],stage);a.equal(f.requests(),3);
  active=false;api.stop();a.equal(stage.isConnected,false);a.equal(f.revoked.length,1);a.equal(f.face.hidden,false);a.equal(f.face.tabIndex,-1);
 }finally{f.root.kunPearlInvalidate()}
});
test('nonowner has no model network access; logout drops model and does not restore stale image',async()=>{
 const f=domFixture(),api=f.root.kunPearlInline;
 try{
  f.change('guest',false);a.equal(api.mount(f.slide,{id:'p24'}),false);a.equal(f.requests(),0);
  f.change('alice',true);a.equal(api.mount(f.slide,{id:'p24'}),true);const stage=f.slide.children[1];await until(()=>stage.children.find(el=>el.tagName==='model-viewer'));
  f.change('guest',false);f.root.kunPearlInvalidate();a.equal(stage.isConnected,false);a.equal(f.face.hidden,true);a.deepEqual(f.revoked,['blob:fixture']);
 }finally{f.root.kunPearlInvalidate()}
});
test('model failure restores owned-image fallback with explicit status, not mislabelled 3D',async()=>{
 const f=domFixture(),api=f.root.kunPearlInline;
 try{
  api.mount(f.slide,{id:'p24'});const stage=f.slide.children[1],model=await until(()=>stage.children.find(el=>el.tagName==='model-viewer'));
  model.events.error();a.equal(f.face.hidden,false);a.ok(stage.classList.contains('kp-inline-error'));a.match(stage.children[0].textContent,/3D недоступно/);a.deepEqual(f.revoked,['blob:fixture']);
 }finally{f.root.kunPearlInvalidate()}
});
