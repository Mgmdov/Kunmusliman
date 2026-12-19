import {get,put} from '@vercel/blob';
export function privateStore(){
 const path='kun-prayer-owner/v1/current.json';
 const opts={access:'private',token:process.env.PRAYER_PUSH_BLOB_TOKEN};
 if(!opts.token)throw Error('schedule-unavailable');
 const raw=async()=>{
  const entry=await get(path,{...opts,useCache:false,abortSignal:AbortSignal.timeout(6000)});
  if(!entry)return {state:null,etag:null};
  if(entry.statusCode!==200||!entry.stream||!entry.blob.etag)throw Error('schedule-unavailable');
  const state=await new Response(entry.stream).json();
  if(!state||!Number.isSafeInteger(state.revision)||state.revision<1)throw Error('schedule-unavailable');
  return {state,etag:entry.blob.etag};
 };
 return {
  async read(){return (await raw()).state;},
  async update(fn){
   for(let i=0;i<5;i++){
    const current=await raw();
    const {value,result}=fn(current.state);
    if(value===undefined)return result;
    try{
     await put(path,JSON.stringify(value),{...opts,contentType:'application/json',allowOverwrite:!!current.etag,
      ...(current.etag?{ifMatch:current.etag}:{}),ttlDays:9,abortSignal:AbortSignal.timeout(6000)});
     return result==='state'?value:result;
    }catch(error){
     const latest=await raw();
     if(latest.etag===current.etag)throw error;
    }
   }
   throw Error('schedule-unavailable');
  }
 };
}
