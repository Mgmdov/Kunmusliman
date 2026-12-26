'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const source=fs.readFileSync('js/modules/secret-pearl-p24.js','utf8');
const thumbSource=fs.readFileSync('js/modules/secret-card-art.js','utf8');
const spec=b=>({mapValue:{fields:{bytes:{integerValue:String(b.length)},parts:{integerValue:String(Math.ceil(b.length/480000))},sha256:{stringValue:crypto.createHash('sha256').update(b).digest('hex')}}}});
const webp=Buffer.alloc(64);webp.write('RIFF');webp.writeUInt32LE(webp.length-8,4);webp.write('WEBP',8);
const glb=Buffer.alloc(500000);glb.write('glTF');glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);
function fixture(){
 let owns=true,uid='alice',requests=[],responses,release;
 const user=id=>({uid:id,getIdToken:async()=>id+'-test'});
 const root={document:{currentScript:{src:'https://example.test/js/modules/secret-pearl-p24.js'}},_auth:{currentUser:user(uid)},_currentUser:user(uid),__kunEntryReady:true,__kunEntryUid:uid};
 const fields={version:{stringValue:'p24-pearl-v1'},files:{mapValue:{fields:{front:spec(webp),back:spec(webp),model:spec(glb)}}}};
 const data={manifest:fields,'front-000':{data:{bytesValue:webp.toString('base64')}},'back-000':{data:{bytesValue:webp.toString('base64')}},'model-000':{data:{bytesValue:glb.subarray(0,480000).toString('base64')}},'model-001':{data:{bytesValue:glb.subarray(480000).toString('base64')}}};
 const ctx={window:root,collectionOwnedCardIds:()=>new Set(owns?['p24']:[]),AbortController,Uint8Array,DataView,Blob,atob,crypto:crypto.webcrypto,setTimeout,clearTimeout,fetch:async(url,opt)=>{requests.push({url,opt});let key=url.split('/').pop();return responses?responses(key):({ok:!!data[key],json:async()=>({fields:data[key]})})}};
 // Export helpers only into the isolated unit test; public runtime exposes mount/stop/invalidate.
 vm.runInNewContext(source.replace('root.kunPearlMount=mount;','root._test={user,manifest,asset};root.kunPearlMount=mount;'),ctx);
 async function read(key){try{const u=root._test.user();if(!u)return null;const s={user:u,uid:u.uid,mode:root.__kunEntryReady?'legacy':root.kunManagedPrivateReadMode?.(),controller:new AbortController(),dead:false},alive=()=>true;const m=await root._test.manifest(s,alive);return await root._test.asset(s,key,m[key],alive)}catch(_){return null}}
 return {root,requests,read,data,change:(id,owned)=>{uid=id;owns=owned;root._currentUser=user(id);root._auth.currentUser=user(id);root.__kunEntryUid=id},respond:r=>responses=r};
}
test('only authenticated p24 owner fetches exact private path, never list; chunks are checked and reassemble original',async()=>{
 const f=fixture();f.change('bob',false);a.equal(await f.read('model'),null);a.equal(f.requests.length,0);
 f.change('alice',true);const out=await f.read('model');a.ok(out);a.equal(out.type,'model/gltf-binary');a.deepEqual(Buffer.from(await out.arrayBuffer()),glb);
 a.equal(f.requests.length,3);for(const q of f.requests){a.match(q.url,/\/kun_secret_art_v1\/p24\/pearl\/(manifest|model-00[01])$/);a.equal(q.opt.headers.Authorization,'Bearer alice-test');a.equal(q.opt.cache,'no-store');a.equal(q.opt.redirect,'error');a.equal(q.opt.credentials,'omit')}
});
test('refused, oversized, tampered, or malformed private data cannot form model or image',async()=>{
 const f=fixture();f.respond(async()=>({ok:false,status:403}));a.equal(await f.read('front'),null);a.equal(f.requests.length,1);
 f.respond(null);const data=f.data['front-000'].data.bytesValue;f.data['front-000'].data.bytesValue=Buffer.alloc(64,99).toString('base64');a.equal(await f.read('front'),null);
 f.data['front-000'].data.bytesValue=data;
 const m=f.data.manifest.files.mapValue.fields.front.mapValue.fields;m.parts.integerValue='9';a.equal(await f.read('front'),null);m.parts.integerValue='1';m.sha256.stringValue='0'.repeat(64);a.equal(await f.read('front'),null);
});
test('late response on account switch is discarded even for another local owner',async()=>{
 const f=fixture();let release,started;const begin=new Promise(r=>started=r);
 f.respond(async key=>{if(key==='front-000')return await new Promise(r=>{release=r;started()});return {ok:true,json:async()=>({fields:f.data[key]})}});
 const read=f.read('front');await begin;f.change('bob',true);release({ok:true,json:async()=>({fields:f.data['front-000']})});a.equal(await read,null);
});
test('presentation only; existing p24 condition, identity and access policy; no new public art',()=>{
 a.match(source,/card\?\.id!=='p24'/);a.match(source,/opts\.reward===true/);a.match(source,/URL\.revokeObjectURL/);a.match(source,/root\.kunPearlInvalidate/);
 a.doesNotMatch(source,/localStorage|indexedDB|sessionStorage|cache\.put|saveUserData|awardStars|unlockCard/);
 a.match(thumbSource,/id==='p24'&&body\?\.fields\?\.style\?\.stringValue==='p24-pearl-v1'/);
 const zikr=fs.readFileSync('js/modules/zikr.js','utf8');a.match(zikr,/today\.getDay\(\) !== 5/);a.match(zikr,/todaySalawat !== 1000/);a.match(zikr,/5 \* 60 \* 1000/);a.match(zikr,/unlockCardIfNotHave\('p24'\)/);
 const rules=fs.readFileSync('firestore.rules','utf8');a.match(rules,/match \/pearl\/\{part\}/);a.match(rules,/cardId == 'p24'/);a.match(rules,/\.data\.cards\.get\('p24',false\) == true/);
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');a.match(html,/secret-pearl-p24\.js\?rev=\d+/);a.match(sw,/secret-pearl-p24\.js\?rev=\d+/);
 a.doesNotMatch(fs.readFileSync('js/modules/collection-illustrations.js','utf8'),/"p24":"visible\//);
});
test('confirmed managed fixture P24 parts never ask production Firestore; lost read scope rejects later asset',async()=>{
 const f=fixture();f.root.__kunEntryReady=false;let mode='fixture';f.root.kunManagedPrivateReadMode=()=>mode;
 const result=await f.read('model');a.ok(result);a.ok(f.requests.every(q=>q.url.startsWith('http://127.0.0.1:8183/v1/projects/demo-kun-wallet-v3/')));
 mode=null;a.equal(await f.read('model'),null);
});
