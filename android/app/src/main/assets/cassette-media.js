(()=> {
'use strict';
if(window.__kunCassetteMediaAttached)return;
window.__kunCassetteMediaAttached=true;
let engaged=false,last='',lastAt=0,catalog=null,wasActive=false;
const bridge=(state)=>{try{window.kunAndroid?.postMessage(JSON.stringify({kind:'cassetteMedia',...state}));}catch(_){}};
const reset=()=>{engaged=false;catalog=null;last='';if(wasActive)bridge({active:false});wasActive=false;};
const update=()=>{
    const api=window.KunQuranDeckAudio,s=api?.state();
    if(!s?.active||!s?.deck){reset();return;}
    if(s.playing&&Number.isFinite(s.duration)&&s.duration>0)engaged=true;
    if(!engaged)return; // do not create an OS session for unplayed media
    catalog=catalog||api.catalog();
    const sura=catalog.surahs.find(x=>x.number===s.surah),reciter=catalog.reciters.find(x=>x.id===s.reciter);
    if(!sura||!reciter)return;
    const state={active:true,playing:!!s.playing,title:sura.name,artist:reciter.name,
        position:Math.round((Number.isFinite(s.elapsed)?Math.max(0,s.elapsed):0)*1000),
        duration:Math.round((Number.isFinite(s.duration)?Math.max(0,s.duration):0)*1000),
        previous:s.full?s.surah>1:s.index>0,next:s.full?s.surah<114:s.index+1<s.count};
    const key=JSON.stringify({...state,position:0}),now=Date.now();
    if(key===last&&now-lastAt<1000)return;
    last=key;lastAt=now;wasActive=true;bridge(state);
};
window.addEventListener('kun-quran-deck-state',update);
addEventListener('pagehide',reset);
update();
})();
