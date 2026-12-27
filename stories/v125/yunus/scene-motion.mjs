// Stable glyph movement continues during the entire ayah and pauses with audio.
const clamp=x=>Math.max(0,Math.min(1,x));const ease=x=>{x=clamp(x);return x*x*(3-2*x)};const mix=(a,b,t)=>a+(b-a)*t;
const keys=[
 // [progress, scale, x, y, spread, twist]. Gentle ocean drift then inward dive.
 [[0,.94,-.035,.035,.075,-.12],[.34,1.06,.02,.035,.06,.10],[.67,1.14,-.01,-.015,.09,-.07],[1,1.02,0,-.045,.035,.08]],
 // Light horizon slowly expands while the surface gently ripples.
 [[0,1.02,0,-.045,.035,.08],[.35,.96,.03,.015,.065,-.05],[.72,1.07,0,.025,.045,.02],[1,1.11,0,.04,.012,.06]]
];
export function scenePose(index,progress,transition=0,reduced=false){if(reduced)return{scale:1,x:0,y:0,spread:0,twist:0};const i=Math.max(0,Math.min(1,index)),u=clamp(progress);
 const stops=keys[i];let a=stops[0],b=stops[1];for(let j=1;j<stops.length-1;j++){if(u>stops[j][0]){a=stops[j];b=stops[j+1]}}const t=ease((u-a[0])/(b[0]-a[0]));let p=a.slice(1).map((v,j)=>mix(v,b[j+1],t));if(transition>0&&i===0)p=p.map((v,j)=>mix(v,keys[1][0][j+1],clamp(transition)));const [scale,x,y,spread,twist]=p;return{scale,x,y,spread,twist};}
export function ayahProgress(s){const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);return s.transitioning||s.phase==='ended'?1:clamp(elapsed/length);}
