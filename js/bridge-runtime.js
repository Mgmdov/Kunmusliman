/* Integration candidate. Source gate in bridge-client.js is hard-off. No live operations. */
(function(root){'use strict';const C=root.KunGroupBridgeFixture,A=root.KunGroupBridgeAdapterFixture;let active=null,opening=null;
 const sourceEnabled=()=>C?.productionEnabled?.()===true;
 const required=()=>sourceEnabled()&&root.location?.origin==='https://mgmdov.github.io'&&/^\/Kunmusliman\/(?:index\.html)?$/.test(root.location?.pathname||'')&&root._auth?.currentUser?.isAnonymous===false;
 function dispose(){const a=active;active=null;if(a?.reader&&root.kunWalletManagedReader===a.reader){delete root.kunWalletManagedReader;root.kunWalletReaderClose?.();}a?.adapter.dispose();}
 async function open(){if(!required())return false;if(active?.alive())return active.adapter.canBrowse();dispose();if(opening)return false;const op={},S=root.KunWalletSession,B=root.KunWalletBrowser,auth=root._auth,user=auth.currentUser,profile=root.userData,gate=root.__kunWalletProfileGate,t=gate?.token?.();opening=op;
  const valid=()=>required()&&auth.currentUser===user&&root._currentUser===user&&root.userData===profile&&gate?.current?.(t)&&root.navigator?.onLine!==false&&(gate.mode()==='managed'?S?.managedMode(root.location,auth)==='production':gate.canLegacy?.()&&root.__kunEntryReady===true&&root.__kunEntryUid===user.uid);
  try{if(!valid()||!B?.webLock||!B?.randomOperation||!A?.createProductionAdapter)return false;
   const controller=C.createProductionController({auth,location:root.location,profileCurrent:valid,isOnline:()=>root.navigator?.onLine!==false,storage:root.localStorage,lock:B.webLock,newOperation:B.randomOperation,makeOperation:B.randomOperation,fetch:root.fetch.bind(root)});
   const makeCode=()=>{const r=new Uint32Array(1);root.crypto.getRandomValues(r);return String(100000+r[0]%900000)};
   // Staged release: completion receipts are recorded, but wallet reward claims remain deliberately disabled.
   const claimManaged=null;
   const adapter=A.createProductionAdapter({controller,uid:user.uid,alive:valid,makeCode,claimManaged});if(!await adapter.refreshCapability()||!valid()||opening!==op){adapter.dispose();return false;}let reader=null;if(gate.mode()==='managed'){reader=Object.freeze({active:valid,group:true,readerState(input){const selected=adapter.selectedRoom(),g=selected?.room,p=input?.page,scope=input?.group,done=!!g?.members?.[g.viewerParticipantId]?.done?.includes(p);const correct=input?.context==='group'&&scope?.uid===user.uid&&scope?.col==='khatm_rooms'&&scope?.code===selected?.code&&root.KunWalletManagedKhatm?.validReaderPage?.(p,input.model)===true;const assigned=Array.isArray(g?.assign?.[g.viewerParticipantId])&&g.assign[g.viewerParticipantId].some(r=>p>=r.from&&p<=r.to);return{ready:valid()&&adapter.ready()&&correct&&assigned&&g?.status==='active'&&!done,done,atKhatm:false,group:true};},async readPage(input){if(input?.auto||!this.readerState(input).ready)return false;const selected=adapter.selectedRoom();const result=await adapter.mark('khatm_rooms',selected.code,[input.page]);return valid()&&!!result?.room;}});root.kunWalletManagedReader=reader;}active={adapter,alive:valid,reader};return adapter.canBrowse();
  }catch{return false;}finally{if(opening===op)opening=null;}}
 async function eraseSelf(uid){
  if(!required()||root.kunDeletingAccount!==true||root._auth?.currentUser?.uid!==uid||root._currentUser!==root._auth.currentUser)throw Error('deletion-not-confirmed');
  const auth=root._auth,user=auth.currentUser,profile=root.userData,gate=root.__kunWalletProfileGate,t=gate?.token?.(),B=root.KunWalletBrowser;
  const valid=()=>required()&&root.kunDeletingAccount===true&&auth.currentUser===user&&root._currentUser===user&&root.userData===profile&&gate?.current?.(t)&&gate.mode()==='legacy'&&gate.canLegacy?.()&&root.__kunEntryReady===true&&root.__kunEntryUid===uid&&root.navigator?.onLine!==false;
  if(!valid()||!B?.webLock||!B?.randomOperation)throw Error('deletion-not-confirmed');
  dispose();const ctl=C.createProductionController({auth,location:root.location,profileCurrent:valid,isOnline:()=>root.navigator?.onLine!==false,storage:root.localStorage,lock:B.webLock,makeOperation:B.randomOperation,fetch:root.fetch.bind(root)});
  try{const r=await ctl.eraseSelf('DELETE_GROUP_DATA');if(!valid())throw Error('account-changed');return r;}catch(e){if(e?.message==='recent-login-required'){const err=Error('Для удаления нужно заново войти');err.code='auth/requires-recent-login';throw err;}throw e;}finally{ctl.dispose();}
 }
 const current=()=>active?.alive()?active.adapter:null;
 root.KunGroupBridgeRuntime=Object.freeze({sourceEnabled,required,open,current,dispose,eraseSelf});
 // Deliberately do not auto-connect or read any account while source gate off.
 if(sourceEnabled()) {root.addEventListener?.('offline',dispose);root.addEventListener?.('pagehide',dispose);root.addEventListener?.('kun:entry-ready',()=>{if(active&&!active.alive())dispose();});}
})(typeof window!=='undefined'?window:globalThis);
