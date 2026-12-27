import * as THREE from '../../v124/ibrahim/vendor/three.module.min.mjs';
import {scenePose,ayahProgress} from './scene-motion.mjs';
import {deformPoint,cameraDepth,GLSL_DEFORM} from './living-motion.mjs';
'use strict';
(()=>{
const W=480,H=560,N=12000,ART=11750,STEP=11000,MORPH=2800,DURATION=STEP*2;
let canvas=document.getElementById('canvas');const story=document.getElementById('story'),captions=document.getElementById('captions');
const scenes=[
 {v:'21:87',title:'Мольба из мрака',text:'Юнус воззвал из мрака.',accent:'#9dd5ea'},
 {v:'21:88',title:'Спасение',text:'Аллах ответил на его мольбу и спас его от печали.',accent:'#f2d5a5'}
];
const scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
const c=scratch.getContext('2d',{willReadFrequently:true});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function path(d,fill,stroke,width=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
function grad(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function circle(x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function sparkle(x,y,r,color){path(`M${x-r} ${y}Q${x} ${y-1} ${x} ${y-r}Q${x+1} ${y} ${x+r} ${y}Q${x} ${y+1} ${x} ${y+r}Q${x-1} ${y} ${x-r} ${y}Z`,color)}
// Procedural visual metaphors of the sea, a large fish and deliverance.
// The prophet and the Creator are never shown. No historic/scientific detail
// beyond the two verses is claimed by this illustrative artwork.
const artScenes=[
 {palette:['#0c254c','#2e799d','#b3def0']},
 {palette:['#142a50','#357aa3','#a9dcf1']},
 {palette:['#101f46','#345a83','#8ecbe2']},
 {palette:['#23445a','#b28067','#ffe2ac']}
];
function radial(x,y,rx,stops){const g=c.createRadialGradient(x,y,0,x,y,rx);for(const [f,v]of stops)g.addColorStop(f,v);return g}
function wave(x0,y0,amp,cycles,end,width,color,phase=0){c.beginPath();for(let x=x0;x<=end;x+=2){const y=y0+Math.sin((x-x0)/W*Math.PI*2*cycles+phase)*amp+Math.sin((x-x0)/W*Math.PI*2*cycles*.56-phase*.7)*amp*.38;if(x===x0)c.moveTo(x,y);else c.lineTo(x,y)}c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()}
function drawSea(p,r,bright){
 // A layered ocean seen from the surface, shifting from dark to a bright horizon.
 const sky=radial(240,190,255,[[0,bright?'#bd8961':'#102444'],[.36,bright?'#5c5262':'#10213b'],[.76,'#111b36'],[1,'#000000']]);
 c.fillStyle=sky;c.fillRect(0,0,W,300);
 if(bright){
  circle(245,174,64,radial(245,174,64,[[0,'#ffecb3'],[.25,'#edc893'],[.57,'#b17f68'],[1,'#38334b']]));
  c.save();c.beginPath();c.rect(0,0,W,232);c.clip();circle(245,220,43,'#ffdfaa','#fff0c8',2);c.restore();
  path('M0 235Q67 225 145 234Q258 220 335 232Q425 221 480 235L480 295 0 295Z',grad(0,232,0,295,['#847b83','#36586a','#123248']), '#f0d7b1',1.8);
 }else{
  // The darkness is shown with a single open horizon and subdued atmosphere.
  path('M0 229Q83 216 163 226Q243 214 328 227Q420 207 480 223L480 280 0 280Z',grad(0,215,0,280,['#254b77','#182c54','#101d32']), '#5d92b4',1.7);
 }
 // Layered waves have soft shaded faces and crisp foamy crests.
 for(let k=0;k<8;k++){
  const y=257+k*34,a=7+k*3.1,f=1.2+k*.09,off=k*.84;
  const g=grad(0,y-a,0,y+42,[bright?(k<3?'#625f61':'#244758'):'#163352',bright?'#153444':'#0e203b','#071322']);
  c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=2){const yy=y+Math.sin(x/W*Math.PI*2*f+off)*a+Math.sin(x/W*6.28*f*.56-off)*a*.38;c.lineTo(x,yy)}c.lineTo(W,H);c.closePath();c.fillStyle=g;c.fill();
  wave(0,y,a,f,W,k<3?2.3:3.3,bright?(k<3?'#f7ddbc':'#b9dbe1'):'#b8e3f2',off);
  for(let n=0;n<26;n++){
   const x=r()*W,yy=y+Math.sin(x/W*Math.PI*2*f+off)*a+Math.sin(x/W*6.28*f*.56-off)*a*.38; c.globalAlpha=.35+r()*.4;circle(x,yy+r()*7,.6+r()*1.7,bright?'#d7e1d6':'#b8e3f2');
  }c.globalAlpha=1;
 }
 if(bright){
  // Reflected light in water is a natural image, not a depiction of the Creator.
  for(let i=0;i<18;i++){const y=245+i*13,d=5+i*2.7,x=244+(r()-.5)*d;c.globalAlpha=.35+i*.015;path(`M${x-d} ${y} Q${x} ${y-2} ${x+d} ${y}`,null,'#f8d59e',1.1+i*.025);}
  c.globalAlpha=1;
 }
}
function depthBackdrop(p,r,strong=false){
 // Dark ocean layers, rays refracting from the distant water surface.
 c.globalAlpha=.75;c.fillStyle=radial(239,-10,460,[[0,'#2b5278'],[.24,'#102b50'],[.62,'#0c1932'],[1,'#000000']]);c.fillRect(0,0,W,H);c.globalAlpha=1;
 for(let i=0;i<6;i++){
  const x=40+i*78,drift=(i%2===0?1:-1)*60;
  c.globalAlpha=.12+((i%3)*.035);path(`M${x-4} 0L${x+4} 0 ${x+drift+35} 388 ${x+drift-28} 388Z`,grad(x,0,x+drift,388,['#a0d4ed','#2c668b','#000000']));
 }c.globalAlpha=1;
 for(let i=0;i<(strong?88:120);i++){
  const x=r()*W,y=r()*H;r();c.globalAlpha=.23+r()*.37;circle(x,y,.4+r()*1.6,p[2]);
  if(i%18===0&&y<420){circle(x,y,3.8+r()*4,null,p[1],1.2)}
 }c.globalAlpha=1;
}
const FISH_BODY='M57 253C73 210 127 181 217 181C289 181 343 206 385 236C407 238 435 218 459 191C459 224 450 250 430 267C452 286 458 315 461 340C432 316 406 296 383 294C335 330 274 357 201 350C120 344 71 313 57 253Z';
const FISH_DORSAL='M167 192Q210 131 273 120Q275 164 299 197Z';
const FISH_PECTORAL='M217 289C198 314 190 365 233 389Q254 343 274 314Z';
function drawFish(p,r){
 depthBackdrop(p,r);
 // The animal is intentionally a stylized, anonymous large fish, not a species claim.
 // Stroke, layered dorsal fin, pectoral fin and tail form a recognizable silhouette.
 const body=FISH_BODY;
 const g=grad(32,178,345,356,['#b1daed','#4b8cb1','#2d598b','#16345b']);
 path(FISH_DORSAL,grad(169,118,298,205,['#477eaa','#23486e','#16325b']),'#91d0e7',2);
 path(body,g,'#bfebf9',3.3);
 c.save();const mask=new Path2D(body);c.clip(mask);
 c.globalAlpha=.55;
 path('M46 273Q157 305 322 268Q381 257 422 264L415 340 30 377Z',grad(0,243,0,364,['#6297bb','#31567f','#142547']));
 c.globalAlpha=1;
 // Curved luminous lateral line and nonliteral scales reveal the shape as it moves.
 path('M85 247C160 203 265 227 332 252Q357 263 381 263',null,'#dbf2ff',2.2);
 path('M96 286Q157 326 251 318Q334 305 374 283',null,'#90c9e8',1.7);
 for(let i=0;i<180;i++){
  const x=99+r()*250,y=201+r()*121,rr=3+r()*8;c.globalAlpha=.23+r()*.35;
  c.beginPath();c.arc(x,y,rr,.65,2.4);c.strokeStyle=(i%4===0?'#d7eef8':'#6aaccc');c.lineWidth=.85;c.stroke();
 }c.globalAlpha=1;c.restore();
 path(FISH_PECTORAL,grad(207,295,250,391,['#83bed8','#3a709a','#14365b']),'#a2d4eb',2.5);
 path('M397 254Q426 242 450 216M400 280Q437 296 452 325',null,'#7dbce0',1.4);
 // Upward trails of bubbles lend scale, but no invented narrative detail.
 for(let i=0;i<19;i++){const x=28+r()*37,y=178-r()*140;circle(x,y,2+r()*4,null,'#7cbdd9',1.5)}
}
function drawDarkness(p,r){
 // A quiet deep-water scene: arcs, distant refracted light and gently rising
 // bubbles. No representation of the supplicant, the creature's anatomy, or Allah.
 depthBackdrop(p,r,true);
 c.globalAlpha=.70;circle(240,250,216,radial(240,250,216,[[0,'#070e22'],[.5,'#0c1830'],[.79,'#112744'],[1,'#000000']]));c.globalAlpha=1;
 for(let i=0;i<10;i++){
  const rx=86+i*19,ry=30+i*12;
  c.globalAlpha=.30+i*.03;ellipse(240,288+i*5,rx,ry,null,i%3===0?'#84bfd6':'#3e729c',1.9);
 }c.globalAlpha=1;
 for(let i=0;i<95;i++){
  const y=42+r()*444,x=240+(r()-.5)*(65+Math.abs(y-250)*.23),rr=.8+r()*3.8;
  c.globalAlpha=.25+r()*.55;circle(x,y,rr,null,'#a8e0ee',.9);
 }c.globalAlpha=1;
 for(let i=0;i<6;i++){
  const x=194+i*20,drift=(i-2.5)*15;c.globalAlpha=.13;
  path(`M${x-4} 10L${x+4} 10 ${x+drift+8} 340 ${x+drift-9} 340Z`,grad(x,10,x+drift,340,['#b1d6ec','#335d85','#000000']));
 }c.globalAlpha=1;
}
function drawScene(idx){
 const p=artScenes[idx].palette,r=rng(9817+idx*78);
 c.fillStyle='#000';c.fillRect(0,0,W,H);
 if(idx===0)drawSea(p,r,false);
 else if(idx===1)drawFish(p,r);
 else if(idx===2)drawDarkness(p,r);
 else drawSea(p,r,true);
 const im=c.getImageData(0,0,W,H).data,weighted=[];let total=0;
 for(let y=1;y<H-1;y+=2)for(let x=1;x<W-1;x+=2){
  const k=(y*W+x)*4,rr=im[k],gg=im[k+1],bb=im[k+2],l=Math.max(rr,gg,bb)/255;
  if(l<.10)continue;
  const bright=j=>Math.max(im[j],im[j+1],im[j+2])/255;
  const edge=Math.max(Math.abs(l-bright(k-4)),Math.abs(l-bright(k+4)),Math.abs(l-bright(k-W*4)),Math.abs(l-bright(k+W*4)));
  total+=Math.pow(l,2.05)*(1+edge*4.2);weighted.push([total,x,y,rr,gg,bb,l]);
 }
 const data=new Float32Array(N*6);
 for(let i=0;i<ART;i++){const target=r()*total;let lo=0,hi=weighted.length-1;while(lo<hi){const m=(lo+hi)>>1;if(weighted[m][0]<target)lo=m+1;else hi=m}const z=weighted[lo],j=i*6;
 data[j]=(z[1]+(r()-.5)*2)/W*2-1;data[j+1]=1-(z[2]+(r()-.5)*2)/H*2;data[j+2]=Math.min(1,z[3]/255*1.14+.025);data[j+3]=Math.min(1,z[4]/255*1.14+.025);data[j+4]=Math.min(1,z[5]/255*1.14+.025);data[j+5]=z[6];}
 const field=rng(61853),accent=p[1].slice(1);
 const fr=parseInt(accent.slice(0,2),16)/255,fg=parseInt(accent.slice(2,4),16)/255,fb=parseInt(accent.slice(4,6),16)/255;
 for(let i=ART;i<N;i++){const j=i*6;data[j]=(field()-.5)*3.2;data[j+1]=(field()-.5)*4.15;data[j+2]=fr;data[j+3]=fg;data[j+4]=fb;data[j+5]=.05+field()*.12;}
 return data;
}
// The point identifiers never change. Match each new scene bijectively to the
// preceding point positions, preserving spatial neighborhoods through balanced
// recursive subdivision instead of random cross-scene pairing.
function matchParticleIds(previous,next){
 const output=new Float32Array(next.length),indices=Array.from({length:ART},(_,i)=>i);
 function match(a,b,axis){
   const count=a.length;
   if(count===1){const from=b[0]*6,to=a[0]*6;output.set(next.subarray(from,from+6),to);return}
   // Compare along the longest shared axis; exact rank splitting produces a
   // one-to-one pairing with no discarded, duplicated or regenerated points.
   if(count>32){
     let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
     for(const i of a){const x=previous[i*6],y=previous[i*6+1];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
     for(const i of b){const x=next[i*6],y=next[i*6+1];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
     axis=maxX-minX>maxY-minY?0:1;
   }
   a.sort((i,j)=>previous[i*6+axis]-previous[j*6+axis]||i-j);
   b.sort((i,j)=>next[i*6+axis]-next[j*6+axis]||i-j);
   const mid=count>>1;
   match(a.slice(0,mid),b.slice(0,mid),1-axis);match(a.slice(mid),b.slice(mid),1-axis);
 }
 match(indices.slice(),indices.slice(),0);output.set(next.subarray(ART*6),ART*6);
 return output;
}
const particles=[drawScene(0)];
for(let i=1;i<artScenes.length;i++)particles.push(matchParticleIds(particles[i-1],drawScene(i)));
// Tag the fish's body and fins after identity matching, so the water
// behind it stays independent and every glyph follows its anatomical part.
const fishMask=particles.map((data,art)=>{
 const parts=new Float32Array(N);
 if(art!==1)return parts;
 const paths=[new Path2D(FISH_BODY),new Path2D(FISH_PECTORAL),new Path2D(FISH_DORSAL)];
 c.save();c.lineWidth=7;
 for(let i=0;i<ART;i++){
  const x=(data[i*6]+1)*W/2,y=(1-data[i*6+1])*H/2;
  for(const k of [1,0,2])if(c.isPointInPath(paths[k],x,y)||c.isPointInStroke(paths[k],x,y)){parts[i]=k+1;break}
 }
 c.restore();return parts;
});
const movement=particles.slice(1).map((next,k)=>{
 const prev=particles[k];let sum=0,max=0;
 for(let i=0;i<N;i++){const j=i*6,d=Math.hypot(next[j]-prev[j],next[j+1]-prev[j+1]);sum+=d;max=Math.max(max,d)}
 return {count:N,mean:sum/N,max};
});
window.storyMotion=movement;
window.livingMotionInfo={fishPoints:fishMask[1].filter(v=>v>0).length,finPoints:fishMask[1].filter(v=>v===2).length,tailMotion:true,waterMotion:true};
let renderer=null,render,resize,backend='three.js';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const seed=rng(2314),seeds=Float32Array.from({length:N},seed),depths=Float32Array.from(seeds,(s,i)=>i>=ART?-.4+s*1.7:-.96+s*2.10);
// Inspired by the glyph-atlas rendering principle of FORM//FLUX.
// Independently generated harmless programming glyphs: never Quranic text.
const GLYPHS=Array.from('01ABCDEFabcdef[]{}<>+-=*/!?#%&|_');
const COLS=8,ROWS=Math.ceil(GLYPHS.length/COLS),CELL=48;
const glyphImage=document.createElement('canvas');glyphImage.width=COLS*CELL;glyphImage.height=ROWS*CELL;
const glyphCtx=glyphImage.getContext('2d',{alpha:true});
glyphCtx.clearRect(0,0,glyphImage.width,glyphImage.height);
glyphCtx.fillStyle='#fff';glyphCtx.font='700 36px Menlo, Monaco, Consolas, monospace';glyphCtx.textAlign='center';glyphCtx.textBaseline='middle';
GLYPHS.forEach((value,i)=>glyphCtx.fillText(value,(i%COLS+.5)*CELL,(Math.floor(i/COLS)+.5)*CELL+1));
const glyphSeed=rng(59326),glyphIds=Float32Array.from({length:N},()=>Math.floor(glyphSeed()*GLYPHS.length));
let glyphHash=2166136261;for(const id of glyphIds){glyphHash=Math.imul(glyphHash^id,16777619)>>>0}
const BASE=3.4,FOV=44;let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01=x=>Math.max(0,Math.min(1,x));
// One steady forward camera; four varied visual transitions.
function cameraPose(t){
 const seq=Math.min(4,Math.floor(t/STEP)),part=t-seq*STEP,u=clamp01(part/STEP);
 const z=3.4-t*.00024, x=reduced?0:.055*Math.sin(t*.00024),y=reduced?0:.035*Math.sin(t*.00018);
 return{x,y,z,tx:x,ty:y,tz:z-4,seq,u};
}
try{if(true)throw new Error("Android Canvas profile");renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'});}
catch(error){
 const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
}
if(renderer){
 const vs=`
 precision highp float;
 attribute vec2 scenePos,nextPos;attribute vec4 sceneColor,nextColor;attribute float rnd,layer,glyphId,sceneFish,nextFish;
 uniform mat4 modelViewMatrix,projectionMatrix;
 uniform vec2 sceneSize,artCenter;uniform float clock,px,baseZ,morph,mode,twist,motionEnabled,sceneTravel;uniform vec4 stage;varying vec3 col;varying float lum,cellId,screenSize,lighting;
 ${GLSL_DEFORM}
 void main(){
  float a=rnd*6.2831853;
  float t=morph;
  if(mode>2.5)t=smoothstep(0.,1.,clamp(t*1.35-(scenePos.y+1.)*.175,0.,1.));
  vec2 p=mix(living(scenePos,mode,sceneFish),living(nextPos,min(mode+1.,3.),nextFish),t);
  float arc=sin(t*3.14159265);
  if(mode<.5)p+=vec2(.045*sin(a),.04*cos(a))*arc;
  else if(mode<1.5)p+=vec2(.08*sin(a),.12*cos(a))*arc;
  else if(mode<2.5)p+=vec2((.30+.24*rnd)*sin(t*3.14159265),(.16*sin(a)+.11)*arc);
  else p+=vec2(.04*sin(a),-.13+.03*cos(a))*arc;

  // Slow, staggered streams converge toward the existing silhouette.
  // Position changes remain continuous for the whole ayah.
  float flow=clock*.34+a+length(p)*2.8;
  vec2 orbit=vec2(cos(flow),sin(flow));
  vec2 tangent=vec2(-p.y,p.x);
  float stagger=.48+.72*rnd;
  float fishWeight=mix(step(.5,sceneFish),step(.5,nextFish),t);
  p=p*stage.x+stage.yz+stage.w*stagger*(1.-.72*fishWeight)*(orbit+.45*tangent);
  p+=tangent*twist*.18;
  // Each id has a permanent depth; compensate baseline projection so the
  // vector illustration remains crisp at rest, while camera travel creates
  // physically projected parallax and flies past foreground points.
  vec2 center=p*sceneSize+artCenter;
  vec3 world=vec3(center*(baseZ-layer)/baseZ,layer);
  vec4 view=modelViewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*view;
  vec4 color=mix(sceneColor,nextColor,t);
  col=mix(color.rgb/max(.3,max(color.r,max(color.g,color.b))),vec3(1.),.19);
  // Spatial illumination only. Distant chambers sit in haze and grow
  // brighter as the forward camera approaches; there is no timed fade/rebirth.
  float rangeLight=1.-smoothstep(5.1,10.8,-view.z);
  lum=(.56+color.a*.44)*(.96+.04*sin(clock*1.5+a*9.))*rangeLight;
  float perspective=clamp((baseZ-layer)/max(.22,-view.z),.7,8.);
  screenSize=min(26.,(1.13+color.a*1.82)*(.85+rnd*.4)*perspective);
  gl_PointSize=screenSize*px;
  cellId=glyphId;
  // Lighting reacts continuously to layer and projected proximity, not scene cuts.
  lighting=.79+.16*clamp((layer+.96)/2.26,0.,1.)+.15*clamp((perspective-1.)/3.,0.,1.);
 }
 `;
 const fs=`
 precision mediump float;
 uniform sampler2D glyphAtlas;
 uniform vec2 glyphGrid,glyphTexel;
 varying vec3 col;varying float lum,cellId,screenSize,lighting;
 void main(){
  vec2 local=gl_PointCoord;
  vec2 tile=vec2(mod(cellId,glyphGrid.x),floor(cellId/glyphGrid.x));
  vec2 uv=(tile+local)/glyphGrid;
  float ink=texture2D(glyphAtlas,uv).a;
  // Four local neighbor taps are sufficient for luminous, legible glyph edges;
  // padded cells prevent leakage from neighboring glyphs.
  vec2 dx=vec2(glyphTexel.x*1.65,0.);
  vec2 dy=vec2(0.,glyphTexel.y*1.65);
  float nearInk=max(max(texture2D(glyphAtlas,uv+dx).a,texture2D(glyphAtlas,uv-dx).a),
                    max(texture2D(glyphAtlas,uv+dy).a,texture2D(glyphAtlas,uv-dy).a));
  float r=length(local-.5),dot=(1.-smoothstep(.10,.48,r))+.12*exp(-r*r*13.);
  // At tiny screen sizes a subtle aura preserves silhouettes. During a fly-in
  // the exact same ids reveal sharp individual letters instead of dots.
  float resolved=smoothstep(2.8,6.5,screenSize);
  float distant=dot*.91+ink*.19;
  float letter=ink*1.14+nearInk*.13+dot*.025;
  float alpha=mix(distant,letter,resolved)*lum;
  vec3 lit=mix(col*lighting,min(vec3(1.),col*1.14+.09),ink*.63);
  gl_FragColor=vec4(lit,alpha);
 }
 `;
 const atlas=new THREE.CanvasTexture(glyphImage);
 atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=THREE.LinearFilter;atlas.magFilter=THREE.LinearFilter;atlas.wrapS=atlas.wrapT=THREE.ClampToEdgeWrapping;atlas.needsUpdate=true;
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(FOV,1,.065,30);
 const basePosition=new THREE.BufferAttribute(new Float32Array(N*3),3),seedAttribute=new THREE.BufferAttribute(seeds,1),depthAttribute=new THREE.BufferAttribute(depths,1),glyphAttribute=new THREE.BufferAttribute(glyphIds,1);
 const uniforms={sceneSize:{value:new THREE.Vector2(1,1)},artCenter:{value:new THREE.Vector2(0,0)},clock:{value:0},px:{value:1},baseZ:{value:BASE},morph:{value:0},mode:{value:0},stage:{value:new THREE.Vector4(1,0,0,0)},twist:{value:0},motionEnabled:{value:1},sceneTravel:{value:0},glyphAtlas:{value:atlas},glyphGrid:{value:new THREE.Vector2(COLS,ROWS)},glyphTexel:{value:new THREE.Vector2(1/glyphImage.width,1/glyphImage.height)}};
 const material=new THREE.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation});
 // One set of persistent glyph identifiers. Position correspondences and colors
 // for successive scenes are paired in spatial order; no particles respawn.
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',basePosition);geometry.setAttribute('rnd',seedAttribute);geometry.setAttribute('layer',depthAttribute);geometry.setAttribute('glyphId',glyphAttribute);
 let track=-1;const attrs=particles.map((data,i)=>{const b=new THREE.InterleavedBuffer(data,6);return{pos:new THREE.InterleavedBufferAttribute(b,2,0),color:new THREE.InterleavedBufferAttribute(b,4,2),fish:new THREE.BufferAttribute(fishMask[i],1)}});
 function pair(i){if(i===track)return;track=i;const a=attrs[i],b=attrs[Math.min(i+1,artScenes.length-1)];geometry.setAttribute('scenePos',a.pos);geometry.setAttribute('sceneColor',a.color);geometry.setAttribute('nextPos',b.pos);geometry.setAttribute('nextColor',b.color);geometry.setAttribute('sceneFish',a.fish);geometry.setAttribute('nextFish',b.fish);}
 pair(0);const cloud=new THREE.Points(geometry,material);cloud.frustumCulled=false;world.add(cloud);
 renderer.setClearColor(0x000000,0);
 resize=()=>{
   const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,2.25),w=Math.max(1,r.width),h=Math.max(1,r.height);
   renderer.setPixelRatio(px);renderer.setSize(w,h,false);
   camera.aspect=w/h;camera.updateProjectionMatrix();
   const halfY=BASE*Math.tan(THREE.MathUtils.degToRad(FOV/2)),halfX=halfY*camera.aspect,base=W/H;
   // Portrait art emphasizes the celestial silhouette; landscape keeps it visible.
   const sx=Math.min(halfX*.89,halfY*.77*base),sy=sx/base;
   uniforms.sceneSize.value.set(sx,sy);uniforms.artCenter.value.set(0,halfY*.075);uniforms.px.value=px;
 };
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000,travel=0)=>{
  const p=cameraPose(t);camera.position.set(p.x,p.y,p.z);camera.lookAt(p.tx,p.ty,p.tz);camera.updateMatrixWorld();
  pair(b);uniforms.clock.value=reduced?0:clockTime;uniforms.morph.value=k;uniforms.mode.value=b;uniforms.stage.value.set(stage.scale,stage.x,stage.y,stage.spread);uniforms.twist.value=stage.twist;uniforms.motionEnabled.value=reduced?0:1;uniforms.sceneTravel.value=travel;
  const approach=cameraDepth(travel,!reduced);cloud.position.set(p.x*.8,p.y*.8,p.z-BASE+approach);
  renderer.render(world,camera);
  window.threeStoryInfo={revision:THREE.REVISION,renderer:renderer.isWebGLRenderer,points:renderer.info.render.points,calls:renderer.info.render.calls,count:N,totalPoints:N,perspective:camera.isPerspectiveCamera,camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fov:camera.fov},transition:['ocean','fish','darkness','shoreline'][b],glyphs:{atlas:atlas.isCanvasTexture,characters:GLYPHS.length,width:glyphImage.width,height:glyphImage.height,count:glyphAttribute.count,identity:glyphHash,textures:renderer.info.memory.textures}};

 };
}else{
 backend='canvas';const ctx=canvas.getContext('2d',{alpha:true});ctx.globalCompositeOperation='lighter';
 resize=()=>{const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,r.width*px);canvas.height=Math.max(1,r.height*px);ctx.globalCompositeOperation='lighter'};
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000,travel=0)=>{const pa=particles[b],pb=particles[Math.min(b+1,artScenes.length-1)],w=canvas.width,h=canvas.height,fit=Math.min(w/W,h/H)*1.12;ctx.clearRect(0,0,w,h);for(let i=0;i<N;i+=2){const z=i*6,q=ease(k),nextArt=Math.min(b+1,artScenes.length-1),ap=deformPoint(pa[z],pa[z+1],b,fishMask[b][i],clockTime,travel,!reduced),bp=deformPoint(pb[z],pb[z+1],nextArt,fishMask[nextArt][i],clockTime,travel,!reduced),x=ap[0]+(bp[0]-ap[0])*q,y=ap[1]+(bp[1]-ap[1])*q;const r=pa[z+2]+(pb[z+2]-pa[z+2])*q,g=pa[z+3]+(pb[z+3]-pa[z+3])*q,bb=pa[z+4]+(pb[z+4]-pa[z+4])*q,l=pa[z+5]+(pb[z+5]-pa[z+5])*q;ctx.globalAlpha=(.4+l*.6)*1;ctx.fillStyle=`rgb(${r*255|0},${g*255|0},${bb*255|0})`;const flow=clockTime*.34+seeds[i]*Math.PI*2+Math.hypot(x,y)*2.8,spread=stage.spread*(.48+.72*seeds[i])*(1-.72*((fishMask[b][i]>0?1:0)*(1-q)+(fishMask[nextArt][i]>0?1:0)*q));const xx=x*stage.scale+stage.x+spread*(Math.cos(flow)-.45*y)-y*stage.twist*.18,yy=y*stage.scale+stage.y+spread*(Math.sin(flow)+.45*x)+x*stage.twist*.18;const sx=w/2+xx*W*fit/2,sy=h*.47-yy*H*fit/2,size=1.4+l*1.3;
ctx.fillRect(sx,sy,size,size);
if(i>=ART){const id=glyphIds[i];ctx.globalAlpha=.4;ctx.drawImage(glyphImage,(id%COLS)*CELL,Math.floor(id/COLS)*CELL,CELL,CELL,sx-2,sy-2,5,5)}}ctx.globalAlpha=1};
}
const title=document.getElementById('caption-title'),caption=document.getElementById('caption'),verse=document.getElementById('verse'),playback=document.getElementById('playback'),sourceLabel=document.getElementById('translation-source'),captionWindow=document.getElementById('caption-window');
const embedded=window.parent!==window&&new URLSearchParams(location.search).get('sync')==='1';
let controlled=embedded,controlState=null,controlSignature='';
if(embedded)story.dataset.synchronized='true';
let time=reduced?1000:0,current=0,running=!embedded&&!reduced,last=null,raf=0,captionTimer=0;
function setCaption(i,instant=false){if(i===current&&!instant)return;current=i;clearTimeout(captionTimer);const apply=()=>{const s=scenes[i];story.style.setProperty('--accent',s.accent);title.textContent=s.title;caption.textContent=s.text;verse.textContent=s.v;captions.classList.remove('changing')};if(instant||reduced)apply();else{captions.classList.add('changing');captionTimer=setTimeout(apply,180)}}
// Sub-scenes within the long 87th verse: ocean -> large fish -> deep darkness.
// Verse 88 develops from darkness into a bright horizon. Each pair uses the
// same stable glyph IDs and curved/wind/horizon morph trajectories.
function visualAt(i,progress){const u=clamp01(progress);if(i===0){
 if(u<.09)return{art:0,blend:0,label:'Море'};
 if(u<.28)return{art:0,blend:ease((u-.09)/.19),label:'Большая рыба'};
 if(u<.65)return{art:1,blend:0,label:'Большая рыба'};
 if(u<.85)return{art:1,blend:ease((u-.65)/.20),label:'Глубина'};
 return{art:2,blend:0,label:'Мрак'};
 }if(u<.11)return{art:2,blend:0,label:'Мрак'};
 if(u<.74)return{art:2,blend:ease((u-.11)/.63),label:'Спасение'};
 return{art:3,blend:0,label:'Светлый горизонт'};
}
function draw(){if(controlled&&controlState){drawControlled();return;}const i=Math.min(1,Math.floor(time/STEP)),part=time-i*STEP,progress=clamp01(part/STEP),v=visualAt(i,progress);const a=reduced?{art:i===0?1:3,blend:0}:v;render(Math.max(0,a.art-1),a.art,a.blend,time,scenePose(i,progress,0,reduced),time/1000,progress);setCaption(i);window.storyInfo={backend,count:N,scene:i,time,running,media:false,morph:a.blend,continuous:true,forward:true,development:progress,visual:a.label,reduced};}
function sync(){if(controlled){const status=controlState?.phase,action=['loading','playing','holding','transitioning'].includes(status)?'Пауза':status==='ended'?'Повторить историю':'Продолжить чтение';canvas.setAttribute('aria-label',action+'. Коснитесь экрана или нажмите пробел.');playback.textContent=controlState?.message||action;return;}const ended=time>=DURATION;let text=reduced?'Следующая сцена':running?'Пауза':ended?'Повторить историю':'Продолжить историю';canvas.setAttribute('aria-label',text+'. Коснитесь экрана или нажмите пробел.');playback.textContent=reduced?'Уменьшение движения: переход к следующему неподвижному кадру по касанию.':running?'Воспроизведение':ended?'История завершилась. Коснитесь экрана, чтобы повторить.':'Пауза';}
function frame(ts){raf=0;if(!running||document.hidden){last=null;return}if(last!==null)time=Math.min(DURATION,time+Math.min(100,ts-last));last=ts;if(time>=DURATION){running=false;last=null;sync();draw();return}draw();raf=requestAnimationFrame(frame)}
function schedule(){cancelAnimationFrame(raf);raf=0;last=null;if(!controlled&&running&&!document.hidden)raf=requestAnimationFrame(frame)}
function toggle(){if(controlled){
 try{window.parent.KunYunusStoryAudio?.toggleFromFrame(window)}catch(_){}return;
 }if(reduced){const next=(Math.min(1,Math.floor(time/STEP))+1)%2;time=next*STEP+1000;setCaption(next,true);draw();sync();return}if(time>=DURATION){time=0;setCaption(0,true);running=true}else running=!running;sync();draw();schedule()}
function drawControlled(){
 const s=controlState,i=Math.max(0,Math.min(1,Number(s.index)||0));
 const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 const progress=ayahProgress(s),cross=s.transitioning&&i<1,blend=cross?ease(Math.max(0,Math.min(1,Number(s.transition)||0))):0;
 // The current verse remains on-screen until its actual audio ends and
 // enough reading time has passed. Only then morph to the next scene;
 // the next verse cannot begin before this inter-ayah transition ends.
 time=i*STEP+(cross?(.9+.1*blend):.9*progress)*STEP;running=!!s.running;
 const stage=scenePose(i,progress,cross?blend:0,reduced),v=visualAt(i,progress);
 // Monotonic story clock supplies camera motion; local scale and drift
 // choreograph each celestial object. All clocks freeze on pause.
 const flowClock=Number.isFinite(s.motionTime)?s.motionTime:(i+(cross?.9+.1*blend:.9*progress))*STEP/1000;
 const a=reduced?{art:i===0?1:3,blend:0,label:i===0?'Большая рыба':'Спасение'}:v;
 render(Math.max(0,a.art-1),a.art,a.blend,time,stage,flowClock,progress);
 // No fade-to-black or abrupt opacity reset between the two ayahs.
 // The same water and the same persistent points keep moving across silence.
 canvas.style.opacity=String(reduced?1:.96+.025*Math.sin(flowClock*.38));
 
 const signature=[i,s.translationStatus,s.translation,s.translator].join('|');
 if(signature!==controlSignature){controlSignature=signature;setCaption(i,true);caption.textContent=s.translation||scenes[i].text;
  sourceLabel.textContent=s.translation?('Перевод: '+s.translator):s.translationStatus==='error'?'Краткий пересказ · точный перевод недоступен':'Краткий пересказ · перевод загружается';
  captionWindow.scrollTop=0;
 }
 // Credits-like rolling lines: three lines at a time, first and last
 // lines get their own reading hold. Movement uses the same scene clock;
 // pausing the recitation also freezes this offset. The exact text stays
 // in the DOM and reduced-motion readers can freely scroll a static text.
 const overflow=Math.max(0,captionWindow.scrollHeight-captionWindow.clientHeight);
 if(reduced){captionWindow.tabIndex=0;captionWindow.dataset.overflow='none';}
 else{
  captionWindow.removeAttribute('tabindex');
  const firstHold=Math.min(2.5,length*.18),lastHold=Math.min(2.5,length*.18),travel=Math.max(.5,length-firstHold-lastHold);
  const fraction=cross||s.phase==='ended'?1:clamp01((elapsed-firstHold)/travel);
  captionWindow.scrollTop=overflow*fraction;
  captionWindow.dataset.overflow=overflow<2?'none':fraction<=.005?'top':fraction>=.995?'bottom':'middle';
 }
 window.storyInfo={backend,count:N,scene:i,time,running,media:s.mode==='recitation',audioPhase:s.phase,ayah:s.ayah,development:progress,stage,motionClock:flowClock,position:s.position,duration:s.duration,translationStatus:s.translationStatus,subtitle:{offset:captionWindow.scrollTop,overflow,visibleHeight:captionWindow.clientHeight},morph:blend,continuous:true,forward:true,transition:a.label,visual:a.label,visualArt:a.art,visualBlend:a.blend,reduced};
}
window.KunYunusStoryTimeline=Object.freeze({
 update(s){if(!s||!Number.isInteger(s.index)||s.index<0||s.index>1||s.ayah!==87+s.index||!['recitation','silent'].includes(s.mode))return false;
  controlled=true;story.dataset.synchronized='true';controlState=s;schedule();draw();sync();return true;},
});
story.addEventListener('click',e=>{if(controlled&&e.target.closest?.('section.captions'))return;toggle()});

canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',()=>{resize();draw()});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{reduced=e.matches;if(reduced&&!controlled){running=false;time=Math.min(1,Math.floor(time/STEP))*STEP+1000}sync();draw();schedule()});
resize();setCaption(0,true);if(embedded)sourceLabel.textContent='Краткий пересказ · перевод загружается';sync();draw();schedule();if(embedded)try{window.parent.KunYunusStoryAudio?.readyFromFrame(window)}catch(_){}
})();
