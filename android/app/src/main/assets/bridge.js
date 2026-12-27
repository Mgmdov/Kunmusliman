(()=>{'use strict';if(window.top!==window||location.protocol!=='https:'||location.host!=='mgmdov.github.io'||!location.pathname.startsWith('/Kunmusliman/')||window.__kunAndroidInstalled)return;
const bridge=window.kunAndroid;if(!bridge)return;window.__kunAndroidInstalled=true;
const send=(kind,data={})=>bridge.postMessage(JSON.stringify({kind,...data}));let last='';
function publish(){const x=window.KunPrayerScheduleUI?.snapshot?.();if(!x)return;
 const snapshot={city:x.place?.city||'',district:x.place?.district||'',source:x.source?.name||'',timezone:x.timezone||'',events:(x.events||[]).map(({key,name,at,time})=>({key,name,at,time}))};
 const value=JSON.stringify(snapshot);if(value===last)return;last=value;send('prayer',{snapshot});}
document.addEventListener('kunmusliman:prayer-times',publish);document.addEventListener('kunmusliman:prayer-settings',publish);publish();
function install(){const host=document.querySelector('.km-tools');if(!host||document.getElementById('kunNativeAndroid'))return;const b=document.createElement('button');b.type='button';b.id='kunNativeAndroid';b.className='km-round';b.setAttribute('aria-label','Функции Android');b.innerHTML='<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10 5h4m-3 13.8h2"/></svg>';b.addEventListener('click',e=>{if(e.isTrusted)send('tools');});host.append(b);}
new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});install();
document.addEventListener('click',e=>{if(!e.isTrusted)return;if(e.target.closest?.('#kunEntryGoogle,#kunModalGoogle')){e.preventDefault();e.stopImmediatePropagation();send('google');return;}const t=e.target.closest?.('[data-kun-haptic],.tab-item,.kun-prayer-settings,.collection-tab,.collection-ownership-tab');if(!t||t.disabled)return;try{if(localStorage.getItem('kun_haptics_v98')==='off')return;}catch{}send('haptic');},{capture:true});
})();
