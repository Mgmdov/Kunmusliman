import {test} from 'node:test';
import assert from 'node:assert/strict';
import {owner} from '../lib/firebase-owner.mjs';
const env={PRAYER_PUSH_OWNER_UID:'owner-demo',PRAYER_PUSH_FIREBASE_KEY:'key-demo',PRAYER_PUSH_FIREBASE_PROJECT:'project-demo'};
const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const jwt=(changes={})=>'Bearer '+encode({alg:'RS256'})+'.'+encode({aud:'project-demo',iss:'https://securetoken.google.com/project-demo',sub:'owner-demo',firebase:{sign_in_provider:'password'},...changes})+'.fixture';
test('the token is trusted only after the actual project lookup associates the owner',async()=>{
 let n=0; const f=async (url,options)=>{
  n++;assert.equal(url.hostname,'identitytoolkit.googleapis.com');
  assert.equal(options.redirect,'error');
  return Response.json({users:[{localId:'owner-demo'}]});
 };
 assert.equal(await owner(jwt(),env,f),true);
 assert.equal(await owner(jwt({aud:'foreign'}),env,f),false);
 assert.equal(await owner(jwt({firebase:{sign_in_provider:'anonymous'}}),env,f),false);
 assert.equal(n,1);
 assert.equal(await owner(jwt(),env,async()=>Response.json({users:[{localId:'other'}]})),false);
 assert.equal(await owner(jwt(),env,async()=>new Response(null,{status:401})),false);
});
