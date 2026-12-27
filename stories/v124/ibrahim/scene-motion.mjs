// The same persistent glyphs develop throughout each ayah. No respawning.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const keys=[
 // [progress, scale, x, y, spread, twist] (screen y positive upwards)
 [[0,.82,-.04,.02,.15,-.14],[.44,1.04,.025,.02,.085,.08],[1,1.01,0,-.015,.009,.13]],
 [[0,.76,-.07,.12,.17,-.12],[.50,1.10,.015,.05,.070,.08],[1,.77,.13,-.17,.010,.18]],
 [[0,1.03,-.075,.10,.14,-.12],[.42,1.14,0,.07,.07,.035],[1,.73,.11,-.19,.009,.15]],
 [[0,.67,0,-.10,.17,-.13],[.55,1.18,0,.055,.075,.05],[1,.76,.045,-.20,.010,.15]],
 [[0,.83,0,-.05,.13,-.09],[.45,.99,0,.018,.065,.03],[1,1.06,0,.035,.008,.09]]
];
export function scenePose(index,progress,transition=0,reduced=false){
 if(reduced)return {scale:1,x:0,y:0,spread:0,twist:0};
 const i=Math.max(0,Math.min(keys.length-1,index)),u=clamp(progress);
 function point(i,u){
  const stops=keys[i];let a=stops[0],b=stops[1];
  if(u>b[0]){a=b;b=stops[2]}
  const t=ease((u-a[0])/(b[0]-a[0]));
  return a.slice(1).map((v,j)=>mix(v,b[j+1],t));
 }
 let p=point(i,u);
 if(transition>0&&i<keys.length-1){
  const q=point(i+1,0);p=p.map((v,j)=>mix(v,q[j],clamp(transition)));
 }
 const [scale,x,y,spread,twist]=p;
 return {scale,x,y,spread,twist};
}
export function ayahProgress(s){
 const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 // Holding after a short recording continues the same visual development
 // while the reader finishes the translation. Buffering and pause freeze elapsed.
 return s.transitioning||s.phase==='ended'?1:clamp(elapsed/length);
}
