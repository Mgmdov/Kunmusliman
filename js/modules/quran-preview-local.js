/* QURAN_PREVIEW_LOCAL_ONLY: this fixture is for the isolated preview branch.
   It deliberately never initializes or calls the real Firebase services. */
(function(){
  'use strict';
  const guest=Object.freeze({uid:'kun-quran-reader-preview-guest',isAnonymous:true});
  const empty=Object.freeze({exists:false,empty:true,docs:[],size:0,metadata:{fromCache:false},data(){return undefined},forEach(){}});
  const rows=new Map();
  const watchers=new Set();
  const clone=data=>data==null?data:JSON.parse(JSON.stringify(data));
  function snap(path){return rows.has(path)?{...empty,exists:true,empty:false,data:()=>clone(rows.get(path))}:empty;}
  function ref(path){
    return {path,id:path.split('/').pop(),
      collection:x=>col(path+'/'+x),get:async()=>snap(path),
      set:async(data,options)=>rows.set(path,options?.merge?{...rows.get(path),...clone(data)}:clone(data)),
      update:async(data)=>rows.set(path,{...rows.get(path),...clone(data)}),
      delete:async()=>rows.delete(path),
      onSnapshot(fn){queueMicrotask(()=>fn(snap(path)));return ()=>{};}
    };
  }
  function col(path){return {doc:id=>ref(path+'/'+(id||'preview-new')),
      async get(){return empty;},onSnapshot(fn){queueMicrotask(()=>fn(empty));return ()=>{};},
      where(){return this;},orderBy(){return this;},limit(){return this;},startAfter(){return this;}};}
  let active=guest;
  function notify(){const user=active;setTimeout(()=>watchers.forEach(fn=>fn(user)),15);}
  const auth={
    get currentUser(){return active;},
    onAuthStateChanged(fn){watchers.add(fn);setTimeout(()=>{if(watchers.has(fn))fn(active);},55);return ()=>watchers.delete(fn);},
    async signInAnonymously(){active=guest;notify();return {user:guest};},
    async signOut(){active=null;notify();},
    signInWithPopup:disabled,signInWithEmailAndPassword:disabled,createUserWithEmailAndPassword:disabled,sendPasswordResetEmail:disabled
  };
  function disabled(){return Promise.reject({code:'auth/operation-not-allowed',message:'В тестовой копии доступен только локальный гостевой режим.'});}
  const db={
    collection:path=>col(path),doc:path=>ref(path),
    runTransaction:async(fn)=>{
      const writes=[];
      const t={get:async r=>r.get(),set:(r,d,o)=>{writes.push(()=>r.set(d,o));return t},update:(r,d)=>{writes.push(()=>r.update(d));return t},delete:r=>{writes.push(()=>r.delete());return t}};
      const value=await fn(t);for(const w of writes)await w();return value;
    },
    batch(){const writes=[];const b={set:(r,d,o)=>{writes.push(()=>r.set(d,o));return b},update:(r,d)=>{writes.push(()=>r.update(d));return b},delete:r=>{writes.push(()=>r.delete());return b},async commit(){for(const w of writes)await w();}};return b;}
  };
  function firestore(){return db;}
  firestore.FieldValue={serverTimestamp:()=>new Date().toISOString(),delete:()=>null};
  function authProvider(){return auth;}
  authProvider.GoogleAuthProvider=class {setCustomParameters(){}};
  window.firebase={initializeApp(){},auth:authProvider,firestore};
  try{
    localStorage.setItem('kunmusliman_entry_choice_v1','guest');
    localStorage.setItem('kunmusliman_onboarding_v1','1');
    localStorage.setItem('kun_lang_v1_chosen','1');
  }catch(_){}
})();
