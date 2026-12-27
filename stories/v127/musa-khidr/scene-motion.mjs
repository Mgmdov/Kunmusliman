const clamp=x=>Math.max(0,Math.min(1,x));
export function scenePose(i,progress,transition=0,reduced=false){
 // No per-verse pose reset: all local motion is analytic in the global clock.
 return {scale:1,x:0,y:0,spread:reduced?0:.018,twist:0};
}
export function ayahProgress(s){const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);return s.transitioning||s.phase==='ended'?1:clamp(elapsed/length);}
