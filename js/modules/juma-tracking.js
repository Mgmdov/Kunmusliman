/* One Friday self-attestation, per profile. No automatic award from opening a link or waiting. */
(function(root){
'use strict';
function dateKey(d=new Date()){return root.kunLocalDay?.(d.getTime())||[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function readClaim(d=new Date()){const u=root.userData;if(root.kunWalletLegacyMutationAllowed?.()===false){const day=root.kunWalletManagedPractice?.day();return day?u?.jumaKhutbaClaims?.[day]||null:null;}if(!u||d.getDay()!==5)return null;return u.jumaKhutbaClaims?.[dateKey(d)]||null;}
function confirmClaim(method,d=new Date()){
 if(root.kunWalletLegacyMutationAllowed?.()===false)return {ok:false,reason:'managed-profile'};
 const u=root.userData;if(!u||d.getDay()!==5||!['mosque','video'].includes(method))return {ok:false,reason:'friday-only'};
 if(root.__kunEntryReady!==undefined&&(!root.__kunEntryReady||root.__kunEntryUid!==root._currentUser?.uid))return {ok:false,reason:'profile-not-ready'};
 const key=dateKey(d);u.jumaKhutbaClaims ||= {};
 if(u.jumaKhutbaClaims[key])return {ok:true,awarded:false,method:u.jumaKhutbaClaims[key].method};
 const claims=u.starRewardClaims||[];
 const keys=[key,d.toISOString().slice(0,10)];
 const legacy=keys.some(k=>claims.includes('juma:juma_khutba_clicked:'+k));
 // Write the separate dated confirmation before calling the reward service.
 u.jumaKhutbaClaims[key]={method,at:d.getTime()};
 const awarded=legacy?false:root.awardStars?.(10,'Пятничная хутба','juma:khutba:'+key)===true;
 root.saveUserData?.();root.saveData?.();
 return {ok:true,awarded,method};
}
root.kunJumaKhutbaComplete=()=>!!readClaim();root.kunJumaKhutbaMethod=()=>readClaim()?.method||'';root.kunConfirmJumaKhutba=method=>confirmClaim(method);
if(typeof module!=='undefined'&&module.exports)module.exports={dateKey,readClaim,confirmClaim};
})(typeof window!=='undefined'?window:globalThis);
