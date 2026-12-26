/* Private art delivery. Public code contains no image bytes, private paths or rewards. */
(function(root){
  'use strict';
  const d=root.document, ids=new Set(['prophet_story','muhammad','p24','ee_midnight','ee_fajr','ee_friday13','ee_ramadan','ee_streak7','ee_streak30','ee_1000zikr','ee_quiz20','ee_allnames','ee_quran114','ee_100days','ee_newyear','ee_collector','ee_firstday','ee_tasbih1000']);
  const prefixFor=mode=>(mode==='fixture'?'http://127.0.0.1:8183/v1/projects/demo-kun-wallet-v3':'https://firestore.googleapis.com/v1/projects/muslim-tracker-2d567')+'/databases/(default)/documents/kun_secret_art_v1/';
  const cache=new Map(),pending=new Map(),failed=new Set(),pearlUrls=new Set();let generation=0,activeUid=null;
  function readMode(u=root._currentUser){if(!u||root.kunDeletingAccount||root._auth?.currentUser?.uid!==u.uid)return null;if(root.__kunEntryReady&&root.__kunEntryUid===u.uid)return 'legacy';const mode=root.kunManagedPrivateReadMode?.();return ['fixture','production'].includes(mode)?mode:null;}
  function user(){const u=root._currentUser;return readMode(u)?u:null}
  const owns=id=>{try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id)}catch(_){return false}};
  function authorized(uid,id,gen,mode){return generation===gen&&user()?.uid===uid&&readMode()===mode&&ids.has(id)&&owns(id)}
  function reset(){
    generation++;activeUid=null;for(const url of cache.values())URL.revokeObjectURL(url);
    cache.clear();pearlUrls.clear();for(const p of pending.values())p.controller.abort();pending.clear();failed.clear();
    d?.querySelectorAll('img.kun-private-art').forEach(im=>im.remove());
    root.kunCardRendererInvalidate?.();root.kunPearlInvalidate?.();
  }
  function scope(){const u=user(),key=u?u.uid+':'+readMode(u):null;if(key!==activeUid){if(activeUid!==null||cache.size||pending.size)reset();activeUid=key}return u}
  function webp(s){
    if(typeof s!=='string'||s.length>350000||!s.length)return null;
    const raw=atob(s),b=Uint8Array.from(raw,c=>c.charCodeAt(0));
    if(b.length<16||b.length>250000||raw.slice(0,4)!=='RIFF'||raw.slice(8,12)!=='WEBP')return null;
    return new Blob([b],{type:'image/webp'});
  }
  async function urlFor(id){
    const u=scope();if(!u||!ids.has(id)||!owns(id))return null;
    const uid=u.uid,gen=generation,mode=readMode(u);
    if(cache.has(id))return cache.get(id);if(failed.has(id))return null;if(pending.has(id))return pending.get(id).promise;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
    const promise=(async()=>{
      try{
        const token=await u.getIdToken();if(!authorized(uid,id,gen,mode)||controller.signal.aborted)return null;
        const response=await fetch(prefixFor(mode)+encodeURIComponent(id),{method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
        if(!authorized(uid,id,gen,mode))return null;
        if(!response.ok){failed.add(id);return null;}
        const body=await response.json();if(!authorized(uid,id,gen,mode)||controller.signal.aborted)return null;
        const blob=webp(body?.fields?.image?.bytesValue);if(!blob){failed.add(id);return null;}
        const url=URL.createObjectURL(blob);cache.set(id,url);if(id==='p24'&&body?.fields?.style?.stringValue==='p24-pearl-v1')pearlUrls.add(url);return url;
      }catch(_){if(authorized(uid,id,gen,mode))failed.add(id);return null;}
      finally{clearTimeout(timer);if(pending.get(id)?.controller===controller)pending.delete(id);}
    })();pending.set(id,{promise,controller});return promise;
  }
  async function ensure(holder){
    if(!holder||!d||!holder.isConnected)return null;const id=holder.dataset.card;
    if(!ids.has(id)||!owns(id))return null;
    const u=scope(),gen=generation,mode=readMode(u);if(!u)return null;
    const url=await urlFor(id);if(!url||!holder.isConnected||!authorized(u.uid,id,gen,mode))return null;
    let im=holder.querySelector('img.kun-private-art');
    if(!im){im=d.createElement('img');im.className='collection-illustration kun-private-art';im.alt='';im.draggable=false;im.decoding='async';im.width=418;im.height=418;holder.appendChild(im);}
    if(im.src!==url)im.src=url;
    try{if(!im.complete)await im.decode()}catch(_){}
    if(!authorized(u.uid,id,gen,mode)||!holder.isConnected){im.remove();return null;}
    im.classList.toggle('kun-pearl-thumb',id==='p24'&&pearlUrls.has(url));im.classList.toggle('is-ready',im.naturalWidth>0);return im.naturalWidth>0?im:null;
  }
  const watched=new WeakSet();
  const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){io.unobserve(entry.target);ensure(entry.target);}}, {rootMargin:'100px'}):null;
  function scan(node=d){
    if(!node||!node.querySelectorAll)return;
    const holders=[...(node.matches?.('.chest-card-art[data-card]')?[node]:[]),...node.querySelectorAll('.chest-card-art[data-card]')];
    for(const holder of holders)if(ids.has(holder.dataset.card)&&owns(holder.dataset.card)&&!watched.has(holder)){watched.add(holder);if(io)io.observe(holder);else ensure(holder);}
  }
  function refresh(){scope();failed.clear();for(const holder of d?.querySelectorAll('.chest-card-art[data-card]')||[])if(ids.has(holder.dataset.card)&&owns(holder.dataset.card)){if(io)io.observe(holder);else ensure(holder);}}
  root.kunSecretArt=Object.freeze({ensure,reset,refresh,isSecret:id=>ids.has(id)});
  if(d){const init=()=>{scan();new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)scan(n)}).observe(d.body,{childList:true,subtree:true});};if(d.body)init();else d.addEventListener('DOMContentLoaded',init,{once:true});
    root._auth?.onAuthStateChanged(()=>{reset();refresh()});
    root.addEventListener('kun:entry-ready',refresh);root.addEventListener('kun:managed-read-ready',refresh);root.addEventListener('kun:managed-read-closed',reset);root.addEventListener('pagehide',reset);
    root.addEventListener('online',refresh);d.addEventListener('click',e=>{if(e.target.closest?.('#refreshCollectionBtn'))refresh();});
  }
})(window);
