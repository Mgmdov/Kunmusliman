/* Quran Align (Collin Fair, CC BY 4.0) per-recording metadata.
 * Do not fabricate timings or stretch another reciter's recording.
 * Each tuple: [zero-based start word, exclusive end word, start ms, end ms].
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.QuranWordTimings=api;
})(typeof window==='object'?window:null,function(){
  'use strict';
  const folders=Object.freeze(['Alafasy_128kbps','Abdurrahmaan_As-Sudais_192kbps','Minshawy_Murattal_128kbps']);
  const p3=n=>String(n).padStart(3,'0');
  function words(text){return String(text||'').trim().split(/\s+/u).filter(w=>/\p{L}/u.test(w))}
  function matchesRecording(src,folder,s,a){
    if(!folders.includes(folder)||!Number.isInteger(s)||!Number.isInteger(a)||s<1||s>114||a<1||a>286)return false;
    try{const u=new URL(src);return u.protocol==='https:'&&u.hostname==='everyayah.com'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/data/'+folder+'/'+p3(s)+p3(a)+'.mp3'}catch(_){return false}
  }
  function validRow(row,count,duration){
    if(!Array.isArray(row)||!row.length||!Number.isInteger(count)||count<=0||!Number.isFinite(duration)||duration<=0)return false;
    let word=0,time=0;
    for(const seg of row){
      if(!Array.isArray(seg)||seg.length!==4||!seg.every(Number.isFinite))return false;
      const [a,b,x,y]=seg;
      if(!Number.isInteger(a)||!Number.isInteger(b)||a!==word||b<=a||b>count||x<time||y<=x)return false;
      word=b;time=y;
    }
    const durationMs=duration*1000;
    // Small encoding delay is harmless; a different duration is not.
    return word===count&&time<=durationMs+150&&durationMs-time<=Math.max(4000,time*.45);
  }
  function wordAt(row,count,seconds,duration){
    if(!validRow(row,count,duration)||!Number.isFinite(seconds)||seconds<0)return null;
    const t=seconds*1000;
    const seg=row.find(x=>t>=x[2]&&t<x[3]);
    // The source may align two words together. Never invent individual boundaries.
    return seg&&seg[1]===seg[0]+1?seg[0]:null;
  }
  return Object.freeze({folders,words,matchesRecording,validRow,wordAt});
});
