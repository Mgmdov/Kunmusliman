'use strict';

const codes = Object.freeze({
  'authentication-required':401,'registered-account-required':403,'pilot-not-enabled':403,
  'invalid-operation':400,'operation-mismatch':409,'insufficient-balance':409,'wait-before-next':429,
});
function reply(status, data) {
  return Response.json(data, {status,headers:{
    'cache-control':'no-store','x-content-type-options':'nosniff',
    ...(status===405?{allow:'POST'}:{})
  }});
}
async function smallJSON(request) {
  const size=request.headers.get('content-length');
  if (size!==null && (!/^\d+$/.test(size)||Number(size)>1024)) return null;
  if (!request.body) return null;
  const reader=request.body.getReader();
  try {
    let count=0; const decoder=new TextDecoder('utf-8',{fatal:true});let raw='';
    for (;;) {
      const {done,value}=await reader.read();
      if(done)break;
      count+=value.byteLength;
      if(count>1024){await reader.cancel();return null;}
      raw+=decoder.decode(value,{stream:true});
    }
    const input=JSON.parse(raw+decoder.decode());
    return input&&typeof input==='object'&&!Array.isArray(input)?input:null;
  } catch {return null;} finally {reader.releaseLock();}
}
function makeChestHttp(open) {
  if(typeof open!=='function') throw new TypeError('Expected authenticated chest service');
  return async request=>{
    if(request.method!=='POST')return reply(405,{error:'method-not-allowed'});
    const token=/^Bearer ([\w.-]{60,8192})$/.exec(request.headers.get('authorization')||'')?.[1];
    if(!token) return reply(401,{error:'authentication-required'});
    if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')) {
      return reply(415,{error:'expected-json'});
    }
    const input=await smallJSON(request);
    if(!input)return reply(400,{error:'invalid-operation'});
    try {
      return reply(200,{receipt:await open(token,input)});
    } catch(e) {
      const code=typeof e?.code==='string'&&Object.hasOwn(codes,e.code)?e.code:null;
      return code?reply(codes[code],{error:code}):reply(500,{error:'reward-unavailable'});
    }
  };
}
module.exports={makeChestHttp};
