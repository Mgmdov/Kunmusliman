import * as THREE from '../../v124/ibrahim/vendor/three.module.min.mjs';
import {scenePose,ayahProgress} from './scene-motion.mjs';
import {deformPoint,cameraDepth,GLSL_DEFORM} from './living-motion.mjs';
'use strict';
(()=>{
const W=480,H=560,N=12000,ART=11750,STEP=11000,MORPH=2800,DURATION=STEP*5;
let canvas=document.getElementById('canvas');const story=document.getElementById('story'),captions=document.getElementById('captions');
const scenes=[
 {v:'6:75',title:'Знамения',text:'Аллах показал Ибрахиму царство небес и земли, чтобы он обрёл твёрдую убеждённость.',accent:'#bad6f8',palette:['#202e65','#6d7fbc','#dfecff']},
 {v:'6:76',title:'Звезда',text:'Во мраке ночи Ибрахим увидел звезду. Когда она зашла, он сказал, что не любит то, что заходит.',accent:'#a6dcff',palette:['#263e93','#678fda','#d6f1ff']},
 {v:'6:77',title:'Луна',text:'Когда луна зашла, Ибрахим сказал, что без руководства Господа он оказался бы среди заблудших.',accent:'#d0e5ff',palette:['#415a7e','#92a9c5','#f1f3eb']},
 {v:'6:78',title:'Солнце',text:'Солнце было больше, но и оно зашло. Ибрахим отверг приобщение сотоварищей Аллаху.',accent:'#ffcf8a',palette:['#ad4016','#ef903e','#fff2bc']},
 {v:'6:79',title:'К Творцу',text:'Ибрахим обратился к Тому, Кто сотворил небеса и землю, не приобщая к Нему сотоварищей.',accent:'#e5ca93',palette:['#284c72','#d3796a','#ffe2ad']}
];
const scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
const c=scratch.getContext('2d',{willReadFrequently:true});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function path(d,fill,stroke,width=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
function grad(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function circle(x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function sparkle(x,y,r,color){path(`M${x-r} ${y}Q${x} ${y-1} ${x} ${y-r}Q${x+1} ${y} ${x+r} ${y}Q${x} ${y+1} ${x} ${y+r}Q${x-1} ${y} ${x-r} ${y}Z`,color)}
// All scenes are procedurally drawn into a private sampling surface.
// This art is a symbolic rendering of celestial phenomena only.
function skyStars(r,n=115,colors=['#354879','#92a9d8','#dfedff']){
 for(let i=0;i<n;i++){
  const x=6+r()*468,y=4+r()*475;
  const z=r();c.globalAlpha=.30+r()*.70;
  circle(x,y,.45+z*1.65,colors[Math.floor(r()*colors.length)]);
  if(i%18===0)sparkle(x,y,3.8+r()*4,colors[2]);
 }
 c.globalAlpha=1;
}
function radial(x,y,rx,stops){const g=c.createRadialGradient(x,y,0,x,y,rx);stops.forEach(([f,color])=>g.addColorStop(f,color));return g}
function starburst(x,y,r,half,colors){
 // A brilliant stellar core, surrounded by narrow diffraction spikes.
 circle(x,y,r*1.32,radial(x,y,r*1.32,[[0,colors[1]],[.19,colors[0]],[.46,'#162b65'],[.76,'#0e1b30'],[1,'#000000']]));
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,length=i%2===0?r*1.34:r*.62,w=i%2===0?half*1.45:half*.62;
  c.save();c.translate(x,y);c.rotate(a);path(`M 0 0 L ${w} ${length*.36} L 0 ${length} L ${-w} ${length*.36} Z`,grad(0,0,0,length,[colors[2],colors[2],colors[1]]),colors[1],1.2);c.restore();
 }
 circle(x,y,r*.19,colors[2]);circle(x,y,r*.085,'#ffffff');
}
function hill(x,color,stroke,w=1){path(x,color,stroke,w)}
function drawMoon(r,p){
 const x=241,y=246,R=151;
 // A shaded full moon with maria, craters, and restrained reflected edge.
 circle(x,y,R+13,radial(x,y,R+13,[[0,'#1c355a'],[.82,'#1b385e'],[.94,'#7796ba'],[1,'#000000']]));
 c.save();c.beginPath();c.arc(x,y,R,0,Math.PI*2);c.clip();
 const g=c.createRadialGradient(x-48,y-68,7,x+12,y+14,R*1.2);
 g.addColorStop(0,'#ebece6');g.addColorStop(.52,'#b1bdd4');g.addColorStop(.82,'#8397ba');g.addColorStop(1,'#293c65');
 circle(x,y,R,g);
 // Broad lunar plains and distinctive pale crater rings.
 const seas=[[-54,-65,56,35],[35,-43,38,53],[60,22,30,44],[-52,44,40,28],[-65,-9,24,46],[12,80,40,29]];
 for(const [xx,yy,rx,ry] of seas){c.globalAlpha=.73;ellipse(x+xx,y+yy,rx,ry,'#35486c');c.globalAlpha=1;}
 for(let i=0;i<165;i++){
  const a=r()*Math.PI*2,rr=Math.sqrt(r())*R*.93,xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr,cr=2.2+r()*9;
  c.globalAlpha=.35+r()*.27;circle(xx,yy,cr,'#384b71', '#bdcee5',.9);c.globalAlpha=1;
  if(i%14===0){c.beginPath();c.arc(xx,yy,cr,2.7,5.5);c.strokeStyle='#e3edff';c.lineWidth=1.2;c.stroke();}
 }
 for(const [xx,yy,cr] of [[-71,-25,17],[48,65,21],[-36,81,12],[12,-85,14],[94,-18,11]]){circle(x+xx,y+yy,cr,'#233659','#b5c5df',2.3);c.beginPath();c.arc(x+xx,y+yy,cr,2.7,5.5);c.strokeStyle='#e7e9ef';c.lineWidth=2.2;c.stroke();}
 c.restore();circle(x,y,R,null,'#dfe8ff',2.2);
 c.beginPath();c.arc(x,y,R+1,2.95,5.60);c.strokeStyle='#ffffff';c.lineWidth=3.0;c.stroke();
}
function drawSun(r,p){
 const x=240,y=245,R=119;
 circle(x,y,R+88,radial(x,y,R+88,[[0,'#ffa13f'],[.45,'#a94b22'],[.68,'#8e3d19'],[.88,'#35120a'],[1,'#000000']]));
 for(let i=0;i<96;i++){
  const a=i*Math.PI*2/96,length=R+25+r()*63;
  const start=R+2,end=length,twist=(r()-.5)*.12;
  c.globalAlpha=.25+r()*.55;
  path(`M${x+Math.cos(a)*start} ${y+Math.sin(a)*start} Q${x+Math.cos(a+twist)*(start+end)*.5} ${y+Math.sin(a+twist)*(start+end)*.5} ${x+Math.cos(a+twist)*end} ${y+Math.sin(a+twist)*end}`,null,i%5===0?'#ffe9a8':'#d95d21',i%5===0?2.1:1);
 }
 c.globalAlpha=1;
 c.save();c.beginPath();c.arc(x,y,R,0,Math.PI*2);c.clip();
 circle(x,y,R,radial(x-16,y-28,R*1.4,[[0,'#fff0b5'],[.34,'#f9c265'],[.77,'#ef7330'],[1,'#b6430e']]));
 // Convection-cell texture, loops and filaments suggest a living star surface.
 for(let i=0;i<260;i++){
  const a=r()*Math.PI*2,d=Math.sqrt(r())*R,xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d,rx=2+r()*9;
  c.globalAlpha=.17+r()*.31;ellipse(xx,yy,rx,rx*(.5+r()*.5),null,i%3===0?'#fef5cc':'#a53c15',.9);
 }
 for(let i=0;i<18;i++){
  const a=r()*Math.PI*2,q=(.2+r()*.7)*R;c.globalAlpha=.48;
  c.beginPath();c.ellipse(x+Math.cos(a)*q,y+Math.sin(a)*q,14+r()*18,8+r()*15,a,0,Math.PI*1.4);c.strokeStyle='#ffc15f';c.lineWidth=1.2;c.stroke();
 }
 c.globalAlpha=1;c.restore();circle(x,y,R,null,'#fff0c1',2.8);
}
function dawn(r,p){
 // The horizon is a visual illustration of created nature, not of its Creator.
 c.save();c.translate(0,30);
 ellipse(240,304,230,152,radial(240,304,222,[[0,'#ffb268'],[.35,'#b76868'],[.72,'#3b405f'],[1,'#000000']]));
 for(let i=0;i<7;i++){
  const y=170+i*14;c.globalAlpha=.34-i*.03;
  path(`M0 ${y+Math.sin(i)*17} Q75 ${y-15} 145 ${y+2} T480 ${y-14}`,null,i%2?'#cb7e83':'#837eac',1.8);
 }
 c.globalAlpha=1;
 const mx=244,my=348;
 c.save();c.beginPath();c.rect(0,0,W,my);c.clip();circle(mx,my,86,radial(mx,my,92,[[0,'#fff3bc'],[.65,'#ffd688'],[1,'#e58e54']]),'#ffe4a3',2);c.restore();
 hill('M0 371L66 313 103 333 145 284 205 351 244 323 295 347 337 284 391 346 441 310 480 338 480 540 0 540Z',grad(0,260,0,530,['#8d8aac','#36476e','#182d48']), '#c1a8bc',1.4);
 hill('M0 410L57 341 102 371 145 352 199 407 244 365 301 398 348 345 400 383 452 353 480 396 480 546 0 546Z',grad(0,350,0,550,['#54709b','#1d3454','#07202e']),'#8fabc2',1.7);
 hill('M0 476Q76 421 143 446Q219 418 270 453Q348 432 480 468L480 548 0 548Z',grad(0,430,0,548,['#3d687d','#24404c','#071821']),'#ad8d7e',1.6);
 // Layers of mist, with the broad horizon receding into distance.
 for(let i=0;i<5;i++){const y=390+i*17;path(`M${5+i*14} ${y} Q147 ${y+12} 240 ${y-5} T${475-i*11} ${y+3}`,null,i%2?'#725b76':'#b48484',.65)}
 c.restore();
}
function drawScene(idx){
 const p=scenes[idx].palette,r=rng(9817+idx*78);
 c.fillStyle='#000';c.fillRect(0,0,W,H);
 if(idx===0){
  skyStars(r,300,['#526695','#829bd6','#ddf3ff']);
  for(let i=0;i<11500;i++){
   const arm=i%2,a=r()*6.9+arm*Math.PI,d=14+(a-arm*Math.PI)*29;const spread=(r()-.5)*(7+d*.24);
   const dx=Math.cos(a)*d+spread,dy=Math.sin(a)*d*.55+(r()-.5)*8;
   const x=240+dx*.87-dy*.48,y=235+dx*.48+dy*.87;
   const z=Math.max(.12,1-d/235)*(.3+r()*.7);c.globalAlpha=z*.67;
   circle(x,y,.35+r()*1.7,['#778bc4','#c0c6ec','#f5e1c8'][Math.floor(r()*3)]);
  }c.globalAlpha=1;
  ellipse(240,235,26,17,radial(240,235,31,[[0,'#e1e6f3'],[.47,'#777ba5'],[1,'#000000']]));
  hill('M0 460L84 409 141 445 205 391 267 442 329 399 390 433 480 397 480 560 0 560Z',grad(0,395,0,550,['#536287','#1d2d49','#060e1b']),'#8895c8',1.2);
 }else if(idx===1){
  skyStars(r,245,['#526695','#829bd6','#ddf3ff']);
  // Delicate, tilted ribbon of stellar dust leading into a bright singular star.
  for(let i=0;i<540;i++){
   const x=r()*W,y=388-.51*x+(r()-.5)*100;
   if(y<35||y>500)continue;c.globalAlpha=.13+r()*.33;circle(x,y,.3+r()*1.7,['#6379bc','#95b2e9','#d9efff'][Math.floor(r()*3)]);
  }c.globalAlpha=1;
  starburst(238,232,115,10,p);
 }else if(idx===2){skyStars(r,135,p);drawMoon(r,p);}
 else if(idx===3){drawSun(r,p);}
 else{skyStars(r,30,['#7791b3','#9bafc3','#dbe7db']);dawn(r,p);}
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
for(let i=1;i<scenes.length;i++)particles.push(matchParticleIds(particles[i-1],drawScene(i)));
const movement=particles.slice(1).map((next,k)=>{
 const prev=particles[k];let sum=0,max=0;
 for(let i=0;i<N;i++){const j=i*6,d=Math.hypot(next[j]-prev[j],next[j+1]-prev[j+1]);sum+=d;max=Math.max(max,d)}
 return {count:N,mean:sum/N,max};
});
window.storyMotion=movement;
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
 attribute vec2 scenePos,nextPos;attribute vec4 sceneColor,nextColor;attribute float rnd,layer,glyphId;
 uniform mat4 modelViewMatrix,projectionMatrix;
 uniform vec2 sceneSize,artCenter;uniform float clock,px,baseZ,morph,mode,twist,motionEnabled;uniform vec4 stage;varying vec3 col;varying float lum,cellId,screenSize,lighting;
 ${GLSL_DEFORM}
 void main(){
  float a=rnd*6.2831853;
  float t=morph;
  if(mode>2.5&&t>0.&&t<1.)t=smoothstep(0.,1.,clamp(t*1.35-clamp(scenePos.y+1.,0.,2.)*.175,0.,1.));
  vec2 p=mix(living(scenePos,mode),living(nextPos,min(4.,mode+1.)),t);
  float arc=t<=0.||t>=1.?0.:sin(t*3.14159265);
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
  p=p*stage.x+stage.yz+stage.w*stagger*(orbit+.45*tangent);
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
 const uniforms={sceneSize:{value:new THREE.Vector2(1,1)},artCenter:{value:new THREE.Vector2(0,0)},clock:{value:0},px:{value:1},baseZ:{value:BASE},morph:{value:0},mode:{value:0},stage:{value:new THREE.Vector4(1,0,0,0)},twist:{value:0},motionEnabled:{value:1},glyphAtlas:{value:atlas},glyphGrid:{value:new THREE.Vector2(COLS,ROWS)},glyphTexel:{value:new THREE.Vector2(1/glyphImage.width,1/glyphImage.height)}};
 const material=new THREE.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation});
 // One set of persistent glyph identifiers. Position correspondences and colors
 // for successive scenes are paired in spatial order; no particles respawn.
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',basePosition);geometry.setAttribute('rnd',seedAttribute);geometry.setAttribute('layer',depthAttribute);geometry.setAttribute('glyphId',glyphAttribute);
 let track=-1;const attrs=particles.map(data=>{const b=new THREE.InterleavedBuffer(data,6);return{pos:new THREE.InterleavedBufferAttribute(b,2,0),color:new THREE.InterleavedBufferAttribute(b,4,2)}});
 function pair(i){if(i===track)return;track=i;const a=attrs[i],b=attrs[Math.min(i+1,scenes.length-1)];geometry.setAttribute('scenePos',a.pos);geometry.setAttribute('sceneColor',a.color);geometry.setAttribute('nextPos',b.pos);geometry.setAttribute('nextColor',b.color);}
 pair(0);const cloud=new THREE.Points(geometry,material);cloud.frustumCulled=false;world.add(cloud);
 renderer.setClearColor(0x000000,0);
 resize=()=>{
   const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,2.25),w=Math.max(1,r.width),h=Math.max(1,r.height);
   renderer.setPixelRatio(px);renderer.setSize(w,h,false);
   camera.aspect=w/h;camera.updateProjectionMatrix();
   const halfY=BASE*Math.tan(THREE.MathUtils.degToRad(FOV/2)),halfX=halfY*camera.aspect,base=W/H;
   // Portrait art emphasizes the celestial silhouette; landscape keeps it visible.
   const sx=Math.min(halfX*1.14,halfY*.81*base),sy=sx/base;
   uniforms.sceneSize.value.set(sx,sy);uniforms.artCenter.value.set(0,halfY*.075);uniforms.px.value=px;
 };
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000)=>{
  const p=cameraPose(clockTime*1000);camera.position.set(p.x,p.y,p.z);camera.lookAt(p.tx,p.ty,p.tz);camera.updateMatrixWorld();
  pair(b);uniforms.clock.value=reduced?0:clockTime;uniforms.morph.value=k;uniforms.mode.value=b;uniforms.stage.value.set(stage.scale,stage.x,stage.y,stage.spread);uniforms.twist.value=stage.twist;uniforms.motionEnabled.value=reduced?0:1;
  const approach=cameraDepth(clockTime,!reduced);cloud.position.set(p.x*.8,p.y*.8,p.z-BASE+approach);
  renderer.render(world,camera);
  window.threeStoryInfo={revision:THREE.REVISION,renderer:renderer.isWebGLRenderer,points:renderer.info.render.points,calls:renderer.info.render.calls,count:N,totalPoints:N,perspective:camera.isPerspectiveCamera,camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fov:camera.fov},transition:['develop','curve','wind','horizon','hold'][b],glyphs:{atlas:atlas.isCanvasTexture,characters:GLYPHS.length,width:glyphImage.width,height:glyphImage.height,count:glyphAttribute.count,identity:glyphHash,textures:renderer.info.memory.textures}};

 };
}else{
 backend='canvas';const ctx=canvas.getContext('2d',{alpha:true});ctx.globalCompositeOperation='lighter';
 resize=()=>{const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,r.width*px);canvas.height=Math.max(1,r.height*px);ctx.globalCompositeOperation='lighter'};
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000)=>{const pa=particles[b],pb=particles[Math.min(b+1,scenes.length-1)],w=canvas.width,h=canvas.height,fit=Math.min(w/W,h/H)*1.12*(1+cameraDepth(clockTime,!reduced)*.30);ctx.clearRect(0,0,w,h);for(let i=0;i<N;i+=2){const z=i*6,q=k,A=deformPoint(pa[z],pa[z+1],b,clockTime,!reduced),B=deformPoint(pb[z],pb[z+1],Math.min(4,b+1),clockTime,!reduced),x=A[0]+(B[0]-A[0])*q,y=A[1]+(B[1]-A[1])*q;const r=pa[z+2]+(pb[z+2]-pa[z+2])*q,g=pa[z+3]+(pb[z+3]-pa[z+3])*q,bb=pa[z+4]+(pb[z+4]-pa[z+4])*q,l=pa[z+5]+(pb[z+5]-pa[z+5])*q;ctx.globalAlpha=(.4+l*.6)*1;ctx.fillStyle=`rgb(${r*255|0},${g*255|0},${bb*255|0})`;const flow=clockTime*.34+seeds[i]*Math.PI*2+Math.hypot(x,y)*2.8,spread=stage.spread*(.48+.72*seeds[i]);const xx=x*stage.scale+stage.x+spread*(Math.cos(flow)-.45*y)-y*stage.twist*.18,yy=y*stage.scale+stage.y+spread*(Math.sin(flow)+.45*x)+x*stage.twist*.18;const sx=w/2+xx*W*fit/2,sy=h*.47-yy*H*fit/2,size=1.4+l*1.3;
ctx.fillRect(sx,sy,size,size);
if(i>=ART){const id=glyphIds[i];ctx.globalAlpha=.4;ctx.drawImage(glyphImage,(id%COLS)*CELL,Math.floor(id/COLS)*CELL,CELL,CELL,sx-2,sy-2,5,5)}}ctx.globalAlpha=1};
}
const title=document.getElementById('caption-title'),caption=document.getElementById('caption'),verse=document.getElementById('verse'),playback=document.getElementById('playback'),sourceLabel=document.getElementById('translation-source'),captionWindow=document.getElementById('caption-window');
const embedded=window.parent!==window&&new URLSearchParams(location.search).get('sync')==='1';
let controlled=embedded,controlState=null,controlSignature='';
if(embedded)story.dataset.synchronized='true';
let time=reduced?1000:0,current=0,running=!embedded&&!reduced,last=null,raf=0,captionTimer=0;
function setCaption(i,instant=false){if(i===current&&!instant)return;current=i;clearTimeout(captionTimer);const apply=()=>{const s=scenes[i];story.style.setProperty('--accent',s.accent);title.textContent=s.title;caption.textContent=s.text;verse.textContent=s.v;captions.classList.remove('changing')};if(instant||reduced)apply();else{captions.classList.add('changing');captionTimer=setTimeout(apply,180)}}
function draw(){if(controlled&&controlState){drawControlled();return;}const seq=Math.min(4,Math.floor(time/STEP)),part=time-seq*STEP;const blend=reduced||seq===4?0:ease((part-(STEP-MORPH))/MORPH);render(Math.max(0,seq-1),seq,blend,time);setCaption(reduced?seq:Math.min(4,Math.floor((time+300)/STEP)));window.storyInfo={backend,count:N,scene:seq,time,running,media:false,morph:blend,continuous:true,forward:true,transition:['develop','curve','wind','horizon','hold'][seq],reduced};}
function sync(){if(controlled){const status=controlState?.phase,action=['loading','playing','holding','transitioning'].includes(status)?'Пауза':status==='ended'?'Повторить историю':'Продолжить чтение';canvas.setAttribute('aria-label',action+'. Коснитесь экрана или нажмите пробел.');playback.textContent=controlState?.message||action;return;}const ended=time>=DURATION;let text=reduced?'Следующая сцена':running?'Пауза':ended?'Повторить историю':'Продолжить историю';canvas.setAttribute('aria-label',text+'. Коснитесь экрана или нажмите пробел.');playback.textContent=reduced?'Уменьшение движения: переход к следующему неподвижному кадру по касанию.':running?'Воспроизведение':ended?'История завершилась. Коснитесь экрана, чтобы повторить.':'Пауза';}
function frame(ts){raf=0;if(!running||document.hidden){last=null;return}if(last!==null)time=Math.min(DURATION,time+Math.min(100,ts-last));last=ts;if(time>=DURATION){running=false;last=null;sync();draw();return}draw();raf=requestAnimationFrame(frame)}
function schedule(){cancelAnimationFrame(raf);raf=0;last=null;if(!controlled&&running&&!document.hidden)raf=requestAnimationFrame(frame)}
function toggle(){if(controlled){
 try{window.parent.KunIbrahimStoryAudio?.toggleFromFrame(window)}catch(_){}return;
 }if(reduced){const next=(Math.min(4,Math.floor(time/STEP))+1)%5;time=next*STEP+1000;setCaption(next,true);draw();sync();return}if(time>=DURATION){time=0;setCaption(0,true);running=true}else running=!running;sync();draw();schedule()}
function drawControlled(){
 const s=controlState,i=Math.max(0,Math.min(4,Number(s.index)||0));
 const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 const progress=ayahProgress(s),cross=s.transitioning&&i<4,blend=cross?ease(Math.max(0,Math.min(1,Number(s.transition)||0))):0;
 // The current verse remains on-screen until its actual audio ends and
 // enough reading time has passed. Only then morph to the next scene;
 // the next verse cannot begin before this inter-ayah transition ends.
 time=i*STEP+(cross?(.9+.1*blend):.9*progress)*STEP;running=!!s.running;
 const stage=scenePose(i,progress,cross?blend:0,reduced);
 // Monotonic story clock supplies camera motion; local scale and drift
 // choreograph each celestial object. All clocks freeze on pause.
 const flowClock=Math.max(0,Number(s.motionTime)||0);
 render(Math.max(0,i-1),reduced&&cross&&blend>.5?i+1:i,reduced?0:blend,time,stage,flowClock);
 canvas.style.opacity='1';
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
 window.storyInfo={backend,count:N,scene:i,time,running,media:s.mode==='recitation',audioPhase:s.phase,ayah:s.ayah,development:progress,motionTime:flowClock,tailTime:s.tailTime,stage,position:s.position,duration:s.duration,translationStatus:s.translationStatus,subtitle:{offset:captionWindow.scrollTop,overflow,visibleHeight:captionWindow.clientHeight},morph:blend,continuous:true,forward:true,transition:['develop','curve','wind','horizon','hold'][i],reduced};
}
window.KunIbrahimStoryTimeline=Object.freeze({
 update(s){if(!s||!Number.isInteger(s.index)||s.index<0||s.index>4||s.ayah!==75+s.index||!['recitation','silent'].includes(s.mode))return false;
  controlled=true;story.dataset.synchronized='true';controlState=s;schedule();draw();sync();return true;},
});
story.addEventListener('click',e=>{if(controlled&&e.target.closest?.('section.captions'))return;toggle()});

canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',()=>{resize();draw()});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{reduced=e.matches;if(reduced&&!controlled){running=false;time=Math.min(4,Math.floor(time/STEP))*STEP+1000}sync();draw();schedule()});
resize();setCaption(0,true);if(embedded)sourceLabel.textContent='Краткий пересказ · перевод загружается';sync();draw();schedule();if(embedded)try{window.parent.KunIbrahimStoryAudio?.readyFromFrame(window)}catch(_){}
})();
