import {WebHaptics} from '../vendor/web-haptics-v98/index.mjs';
const KEY='kun_haptics_v98',approved=new Set(['selection','light','medium','success']);
export function createHapticController({engine,storage,now=Date.now,visible=()=>true}){
 let trustedAt=-Infinity,enabled=true,volatile=false;
 function getEnabled(){try{return storage&&!volatile?storage.getItem(KEY)!=='off':enabled}catch(_){return enabled}}
 function setEnabled(v){enabled=!!v;try{storage?.setItem(KEY,enabled?'on':'off');volatile=!storage}catch(_){volatile=true}if(!enabled)engine.cancel();return enabled}
 return Object.freeze({getEnabled,setEnabled,noteGesture(trusted){if(trusted===true)trustedAt=now()},trigger(preset='selection'){
  if(!approved.has(preset)||!getEnabled()||!visible()||now()-trustedAt>1500||now()<trustedAt)return false;
  try{Promise.resolve(engine.trigger(preset)).catch(()=>{});return true}catch(_){return false}
 }});
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 const engine=new WebHaptics({debug:false,showSwitch:false});let storage;try{storage=window.localStorage}catch(_){}
 const c=createHapticController({engine,storage,visible:()=>!document.hidden});
 window.kunHaptics98Enabled=c.getEnabled;window.kunSetHaptics98=c.setEnabled;
 // Explicitly called only by already committed reward code (not a passive animation).
 window.kunHaptic98=c.trigger;
 document.addEventListener('click',e=>{
  if(!e.isTrusted)return;c.noteGesture(true);
  const target=e.target.closest?.('[data-kun-haptic],.tab-item,.kun-prayer-settings,.collection-tab,.collection-ownership-tab,.chest-selector-segment button,.chest-card-mini:not(.collection-chest-card-locked):not(.chest-card-hidden)');
  if(!target||target.disabled||target.matches('.chest-cost-line'))return;
  c.trigger(target.dataset.kunHaptic||'selection');
 },{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)engine.cancel()});
 window.addEventListener('pagehide',()=>{engine.cancel();engine.destroy()});
}
