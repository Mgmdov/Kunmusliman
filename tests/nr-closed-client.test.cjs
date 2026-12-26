'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{create}=require('../js/modules/nr-firestore-client.js');
global.kunNrClaimsAllowed=()=>true;
test('official client sends only challenge with Firebase ID token, verifies server receipt and never falls back to direct serial writes',async()=>{
 const auth={currentUser:{uid:'fixture-user-prod',isAnonymous:false,getIdToken:async()=> 'firebase-fixture-token'}},location={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 const map=new Map([['config/second',{enabled:true,artReady:true,revision:1}]]),writes=[];const snap=k=>({exists:()=>map.has(k),data:()=>map.get(k)});
 const adapter={projectId:'muslim-tracker-2d567',ref:(k,id)=>k+'/'+id,read:async k=>snap(k),transaction:async f=>f({get:async k=>snap(k),set:(k,v)=>{writes.push(k);map.set(k,v)},update:(k,v)=>{writes.push(k);map.set(k,{...map.get(k),...v})}}),serverTimestamp:()=>({seconds:100})};
 const api=create({auth,location,adapter});await api.start();await api.advance('medallion');await api.advance('seal');await api.advance('answer','НУР');
 const original=global.fetch;
 try{
  global.fetch=async()=>{throw Error('network');};await a.rejects(api.claim(),/network/);a.equal(writes.length,4);
  global.fetch=async(url,options)=>{a.equal(url,'https://kunmusliman-wallet.vercel.app/api/nr-claim');a.equal(options.method,'POST');a.equal(options.headers.authorization,'Bearer firebase-fixture-token');a.deepEqual(JSON.parse(options.body),{challenge:api.state().challenge});return new Response(JSON.stringify({series:'second',serial:1}),{status:200});};
  await a.rejects(api.claim(),/invalid-receipt/);a.equal(writes.length,4);
  map.set('claims/fixture-user-prod',{series:'second',serial:2,claimedAt:{seconds:100},unpacked:false,engraving:''});await a.rejects(api.claim(),/invalid-receipt/);
  map.set('claims/fixture-user-prod',{series:'second',serial:1,claimedAt:{seconds:100},unpacked:false,engraving:''});a.equal((await api.claim()).serial,1);a.equal(writes.length,4);
  auth.currentUser=null;await a.rejects(api.claim(),/account-changed/);
 }finally{global.fetch=original;}
});
test('closed config prevents quest creation and foreign origins, guests and projects are refused',async()=>{
 const {supported}=require('../js/modules/nr-firestore-client.js');const u={uid:'registered',isAnonymous:false},loc={origin:'https://mgmdov.github.io',pathname:'/Kunmusliman/'};
 a.equal(supported(u,loc,'muslim-tracker-2d567'),true);a.equal(supported({...u,isAnonymous:true},loc,'muslim-tracker-2d567'),false);a.equal(supported(u,{...loc,origin:'https://example.net'},'muslim-tracker-2d567'),false);a.equal(supported(u,loc,'demo-other'),false);
 const api=create({auth:{currentUser:u},location:loc,adapter:{projectId:'muslim-tracker-2d567',ref:(k,id)=>k+'/'+id,read:async()=>({data:()=>({enabled:false,artReady:true,revision:1})}),transaction:async f=>f({get:async()=>({data:()=>({enabled:false,artReady:true,revision:1})}),set:()=>{throw Error('must not write')}}),serverTimestamp:()=>0}});
 a.equal(await api.available(),false);await a.rejects(api.start(),/not-open/);
});
