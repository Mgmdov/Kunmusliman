/* Candidate-only identity and profile-write gate; no network, no production mutation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KunWalletProfileGate=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const uint=v=>Number.isSafeInteger(v)&&v>=0;
const safeText=(v,n)=>typeof v==='string'&&v.length<=n&&!/[@＠]/.test(v);
function managedPreferences(p){
 if(!record(p))return {};
 const out={};
 for(const k of ['name','nickname','avatar'])if(safeText(p[k],k==='avatar'?255:80))out[k]=p[k];
 for(const k of ['showInLeaderboard','showStats','showCollection'])if(typeof p[k]==='boolean')out[k]=p[k];
 if(typeof p.theme==='string'&&['light','dark','system','auto'].includes(p.theme))out.theme=p.theme;
 if(record(p.settings)){const s={};for(const k of ['showChechen','hideAyahWidget'])if(typeof p.settings[k]==='boolean')s[k]=p.settings[k];if(uint(p.settings.zikrNotificationInterval)&&p.settings.zikrNotificationInterval<=1440)s.zikrNotificationInterval=p.settings.zikrNotificationInterval;if(Object.keys(s).length)out.settings=s;}
 return out;
}
function createGate(){
 let epoch=0,token=null,state='signed-out',knownManaged=false;
 const identity=u=>u&&typeof u.uid==='string'&&u.uid.length?{uid:u.uid,anonymous:u.anonymous===true||u.isAnonymous===true}:null;
 const same=(a,b)=>a?.uid===b?.uid&&a?.anonymous===b?.anonymous;
 const current=t=>!!t&&t===token;
 function select(u){const who=identity(u);if(same(who,token)&&token)return token;
  knownManaged=false;return reset(who);
 }
 function reset(who){token=Object.freeze(who?{...who,epoch:++epoch}:{uid:null,anonymous:false,epoch:++epoch});state=!who?'signed-out':who.anonymous?'guest':'pending';return token;}
 function begin(u){const who=identity(u);if(!same(who,token))return select(u);return reset(who);}
 function fail(t){if(!current(t)||!t.uid||t.anonymous)return false;token=Object.freeze({...t,epoch:++epoch});state=knownManaged?'managed-offline':'offline';return true;}
 function confirm(t,profile,{fromServer=false}={}){
  if(!current(t)||!t.uid||t.anonymous||!fromServer||!record(profile))return false;
  const marker=profile.walletVersion??0;
  if(marker===3&&uint(profile.walletRevision)){knownManaged=true;state='managed';return true;}
  if(marker!==0){state='unsupported';return false;}
  if(knownManaged){state='managed-offline';return false;}
  state='legacy';return true;
 }
 function writeKind(t,profile){
  if(!current(t)||!t.uid||!record(profile))return null;if(t.anonymous)return profile.walletVersion===3?null:'legacy';
  if(profile.walletVersion===3&&uint(profile.walletRevision)){confirm(t,profile,{fromServer:true});return 'preferences';}
  if((profile.walletVersion??0)!==0||knownManaged||state!=='legacy')return null;
  return 'legacy';
 }
 return Object.freeze({select,begin,current,confirm,fail,writeKind,mode:()=>state,token:()=>token,canLegacy:()=>state==='legacy'||state==='guest'});
}
return Object.freeze({createGate,managedPreferences});
});
