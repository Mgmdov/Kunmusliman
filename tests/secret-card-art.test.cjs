'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('js/modules/secret-card-art.js','utf8');
function fixture(){
 let uid='alice',owned=new Set(['p24']),requests=[],URLs=new Set(),imgNodes=[],intercepts={},authHandler,seq=0;
 const webp=Buffer.from('RIFFxxxxWEBPxxxx').toString('base64');
 const createImage=()=>{let image={className:'',naturalWidth:10,complete:true,src:'',classList:{toggle(){}},decode:async()=>{},remove(){imgNodes=imgNodes.filter(x=>x!==image);}};return image};
 const d={body:{},querySelectorAll:s=>s==='img.kun-private-art'?[...imgNodes]:[],addEventListener(){},createElement:createImage};
 const user=id=>({uid:id,getIdToken:async()=>id+'-fixture-token'});
 const root={document:d,_currentUser:user(uid),_auth:{currentUser:user(uid),onAuthStateChanged:fn=>authHandler=fn},__kunEntryReady:true,__kunEntryUid:uid,addEventListener:(name,fn)=>intercepts[name]=fn};
 let responder=async()=>({ok:true,json:async()=>({fields:{image:{bytesValue:webp}}})});
 const context={window:root,collectionOwnedCardIds:()=>owned,URL:{createObjectURL:()=>{const v='blob:fixture-'+ ++seq;URLs.add(v);return v;},revokeObjectURL:v=>URLs.delete(v)},Blob,atob,Uint8Array,AbortController,setTimeout,clearTimeout,fetch:async(url,options)=>{requests.push({url,options});return responder(url,options)},MutationObserver:class{observe(){}}};
 vm.runInNewContext(source,context);
 function holder(id){let row={isConnected:true,dataset:{card:id},querySelector:()=>imgNodes.find(x=>x.owner===row)||null,appendChild(im){im.owner=row;imgNodes.push(im);}};return row}
 function change(id,owns){uid=id;owned=new Set(owns);root._currentUser=user(id);root._auth.currentUser=user(id);root.__kunEntryUid=id;authHandler();}
 return {root,requests,URLs,holder,change,setResponder:f=>responder=f,images:()=>imgNodes};
}
test('only owned secret asks protected server, coalesces requests, no ordinary or closed art requests, bearer scoped to account',async()=>{
 const f=fixture(),api=f.root.kunSecretArt;
 a.equal(await api.ensure(f.holder('ee_fajr')),null);a.equal(await api.ensure(f.holder('ch01')),null);
 const [x,y]=await Promise.all([api.ensure(f.holder('p24')),api.ensure(f.holder('p24'))]);a.ok(x&&y);a.equal(f.requests.length,1);a.equal(x.src,y.src);a.equal(f.requests[0].options.cache,'no-store');a.equal(f.requests[0].options.headers.Authorization,'Bearer alice-fixture-token');a.equal(f.URLs.size,1);
 f.change('bob',[]);a.equal(f.URLs.size,0);a.equal(f.images().length,0);a.equal(await api.ensure(f.holder('p24')),null);
});
test('refused or malformed secret images cannot create a blob; never persist image data',async()=>{
 const f=fixture();f.setResponder(async()=>({ok:false,status:403}));a.equal(await f.root.kunSecretArt.ensure(f.holder('p24')),null);a.equal(f.URLs.size,0);a.equal(await f.root.kunSecretArt.ensure(f.holder('p24')),null);a.equal(f.requests.length,1);
 f.change('bob',['p24']);f.setResponder(async()=>({ok:true,json:async()=>({fields:{image:{bytesValue:Buffer.from('<svg></svg>').toString('base64')}}})}));a.equal(await f.root.kunSecretArt.ensure(f.holder('p24')),null);a.equal(f.URLs.size,0);
 a.doesNotMatch(source,/localStorage|indexedDB|sessionStorage|cache\.put/);
});
test('account switch cancels in-flight response and no late image appears on new account',async()=>{
 const f=fixture();let release,started;const began=new Promise(r=>started=r);f.setResponder(()=>new Promise(r=>{release=r;started()}));
 const p=f.root.kunSecretArt.ensure(f.holder('p24'));await began;
 a.equal(f.requests.length,1);f.change('bob',[]);release({ok:true,json:async()=>({fields:{image:{bytesValue:Buffer.from('RIFFxxxxWEBPxxxx').toString('base64')}}})});a.equal(await p,null);a.equal(f.URLs.size,0);a.equal(f.images().length,0);
});
test('private original files are absent from static illustration map; renderer shows generic secret label',()=>{
 const map=fs.readFileSync('js/modules/collection-illustrations.js','utf8'),chest=fs.readFileSync('js/modules/chest.js','utf8');
 a.doesNotMatch(map,/"(?:p24|ee_[^"]+|prophet_story|muhammad)":"visible\//);
 a.match(chest,/kunSecretArt\?\.isSecret\(card.id\) \? 'СЕКРЕТНАЯ'/);
});
test('confirmed managed art uses exact emulator scope for fixtures, never production; closing managed scope revokes protected URLs',async()=>{
 const f=fixture();f.root.__kunEntryReady=false;let mode='fixture';f.root.kunManagedPrivateReadMode=()=>mode;
 const img=await f.root.kunSecretArt.ensure(f.holder('p24'));a.ok(img);a.match(f.requests[0].url,/^http:\/\/127\.0\.0\.1:8183\/v1\/projects\/demo-kun-wallet-v3\//);
 mode=null;f.root.kunSecretArt.refresh();a.equal(f.URLs.size,0);a.equal(await f.root.kunSecretArt.ensure(f.holder('p24')),null);
});
