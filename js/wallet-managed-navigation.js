/* Existing-app navigation for the loopback managed wallet rehearsal. Never activates a production profile. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.KunWalletManagedNavigation=v;})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
const READ_ONLY=new Set(['home','hub-quran','hub-knowledge','hub-progress','live-stories','hub-rewards','prayer','faith','pillars-iman','pillars-islam','dictionary','quran','achievements','settings']);
const PRACTICE=new Set(['names','azkar','fasting','juma','prophet-story','battles','army','treasure-vault']);
function routeSpec(id){if(id==='stars')id='hub-rewards';if(id==='hub-worship')id='zikr';if(id==='hub-more')id='settings';if(READ_ONLY.has(id))return {readOnly:true,screen:id};if(PRACTICE.has(id))return {adapter:'practice',screen:id,entry:null};if(id==='quiz')return {adapter:'quiz',screen:id,entry:null};if(id==='khatm')return {adapter:'khatm',screen:id,entry:null};if(id==='zikr'||id==='tasbih')return {adapter:'dhikr',screen:id,entry:null};if(id==='collection')return {adapter:'economy',screen:id,entry:null};if(id==='coop-khatm'||id==='group-khatm')return {adapter:'group',screen:id,entry:null};return null;}
const entrySpec=name=>({reader:{adapter:'khatm',screen:'khatm',entry:'reader'},group:{adapter:'group',screen:'group-khatm',entry:'group'},chest:{adapter:'economy',screen:'collection',entry:'chest'},wheel:{adapter:'economy',screen:'collection',entry:'wheel'},avatar:{adapter:'economy',screen:'collection',entry:'avatar'},companion:{adapter:'practice',screen:'prophet-story',entry:'companion'}}[name]||null);
function createRouter({eligible,mount,notify=()=>{},onChange=()=>{}}){
 let active=null,disposed=false,sequence=0;
 function close(){const old=active;active=null;sequence++;old?.view?.dispose();onChange(null);}
 function can(){if(disposed||!eligible()){close();return false;}return true;}
 function open(spec){if(!can())return true;if(!spec){close();notify('Этот раздел ещё требует защищённой синхронизации.');return true;}if(spec.readOnly){close();return false;}if(active&&active.spec.adapter===spec.adapter&&active.spec.screen===spec.screen&&active.spec.entry===spec.entry)return true;close();const n=++sequence,slot={spec,view:null};active=slot;try{const v=mount(spec,()=>{if(sequence===n&&active===slot){active=null;onChange(null);}});if(!v||typeof v.dispose!=='function')throw Error('adapter-unavailable');if(sequence!==n||active!==slot||!eligible()){v.dispose();return true;}slot.view=v;onChange({...spec});}catch{if(active===slot){active=null;sequence++;onChange(null);}notify('Защищённый раздел недоступен. Повторите синхронизацию.');}return true;}
 return Object.freeze({route:id=>open(routeSpec(id)),entry:id=>open(entrySpec(id)),close,active:()=>active?{...active.spec}:null,dispose(){disposed=true;close();}});
}
return Object.freeze({createRouter,routeSpec,entrySpec});
});
