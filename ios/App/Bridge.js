(()=>{'use strict';
 if(window.top!==window||location.protocol!=='https:'||location.host!=='mgmdov.github.io'||!location.pathname.startsWith('/Kunmusliman/'))return;
 const bridge=window.webkit?.messageHandlers?.kunNative;if(!bridge)return;
 let last='';const send=(kind,data={})=>bridge.postMessage({kind,...data});
 function publish(){const x=window.KunPrayerScheduleUI?.snapshot?.();if(!x)return;
 const safe={city:x.place?.city||'',district:x.place?.district||'',source:x.source?.name||'',timezone:x.timezone||'',events:(x.events||[]).map(({key,name,at,time})=>({key,name,at,time}))};
 const value=JSON.stringify(safe);if(value===last)return;last=value;send('prayer',{snapshot:safe});}
 document.addEventListener('kunmusliman:prayer-times',publish);document.addEventListener('kunmusliman:prayer-settings',publish);publish();
 function install(){let host=document.querySelector('.km-tools');if(!host||document.getElementById('kunNativeTools'))return;
 let b=document.createElement('button');b.type='button';b.id='kunNativeTools';b.className='km-round';b.setAttribute('aria-label','Функции iPhone');b.textContent='◈';b.addEventListener('click',e=>{if(e.isTrusted)send('tools');});host.append(b);}
 new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});install();
 document.addEventListener('click',e=>{if(!e.isTrusted)return;const t=e.target.closest?.('[data-kun-haptic],.tab-item,.kun-prayer-settings,.collection-tab,.collection-ownership-tab');if(!t||t.disabled)return;try{if(localStorage.getItem('kun_haptics_v98')==='off')return;}catch{}send('haptic');},{capture:true,passive:true});
 // Google SDK forbids embedded OAuth. Do not imitate Safari or collect credentials.
 document.addEventListener('click',e=>{if(!e.target.closest?.('#kunEntryGoogle,#kunModalGoogle'))return;e.preventDefault();e.stopImmediatePropagation();send('google');},true);
})();
