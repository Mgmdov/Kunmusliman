import * as THREE from '../../v124/ibrahim/vendor/three.module.min.mjs';
import {scenePose,ayahProgress} from './scene-motion.mjs';
import {deformPoint,cameraDepth,GLSL_DEFORM} from './living-motion.mjs';
import {yusufEpisode} from './episodes.mjs';
import {paintYusufShot} from './scenic-art.mjs';
'use strict';
(()=>{
const initTime=performance.now(),params=new URLSearchParams(location.search);
const episode=yusufEpisode(params.get('episode')||(params.get('sync')==='1'?null:1));if(!episode){document.getElementById('story').textContent='Эпизод недоступен';return;}
const {scenes,artScenes}=episode,LAST=scenes.length-1,coverMode=params.get('cover')==='1';
const W=480,H=560,N=12000,ART=11750,STEP=11000,DURATION=STEP*scenes.length;
let canvas=document.getElementById('canvas');const story=document.getElementById('story'),captions=document.getElementById('captions');
document.title='KunMusliman — Йусуф · '+episode.title;document.querySelector('header h1').textContent='Йусуф · '+episode.title;document.querySelector('header p').textContent='Сура «Йусуф» · 12:'+episode.first+'–'+episode.last;
const scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
const c=scratch.getContext('2d',{willReadFrequently:true});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function drawScene(idx){
 const p=artScenes[idx].palette,r=rng(9817+artScenes[idx].seed);
 paintYusufShot(c,W,H,artScenes[idx]);
 const im=c.getImageData(0,0,W,H).data,weighted=[];let total=0;
 for(let y=1;y<H-1;y+=2)for(let x=1;x<W-1;x+=2){
  const k=(y*W+x)*4,rr=im[k],gg=im[k+1],bb=im[k+2],l=Math.max(rr,gg,bb)/255;
  if(l<.10)continue;
  const bright=j=>Math.max(im[j],im[j+1],im[j+2])/255;
  const edge=Math.max(Math.abs(l-bright(k-4)),Math.abs(l-bright(k+4)),Math.abs(l-bright(k-W*4)),Math.abs(l-bright(k+W*4)));
  total+=Math.pow(l,1.91)*(1+edge*3.0);weighted.push([total,x,y,rr,gg,bb,l]);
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
const particles=[],fishMask=[],movement=[];
const livingStats={fabricPoints:0,grainPoints:0,solidPoints:0,artworks:artScenes.length};window.livingMotionInfo=livingStats;window.storyMotion=movement;
const prepInfo={prepared:0,total:artScenes.length,typedBytes:0,peakSinglePrepMs:0,firstFrameMs:null,firstFramePrepared:null,firstFrameTypedBytes:null};
window.yusufPrepInfo=prepInfo;
function prepareOne(){
 const start=performance.now(),art=particles.length;if(art>=artScenes.length)return;
 let data=drawScene(art);if(art>0)data=matchParticleIds(particles[art-1],data);
 const parts=new Float32Array(N),kind=artScenes[art].kind;
 for(let i=0;i<ART;i++){const x=(data[i*6]+1)*W/2,y=(1-data[i*6+1])*H/2;
  if(kind==='cloth'&&x>=90&&x<=405&&y>=160&&y<=405){parts[i]=1;livingStats.fabricPoints++;}
  else if(kind==='grain'&&y>=210){parts[i]=2;livingStats.grainPoints++;}
  else if(artScenes[art].motion===3&&x>=35&&x<=450&&y>=90&&y<=440){parts[i]=3;livingStats.solidPoints++;}
 }
 if(art>0){const prev=particles[art-1];let sum=0,max=0;for(let i=0;i<N;i++){const j=i*6,d=Math.hypot(data[j]-prev[j],data[j+1]-prev[j+1]);sum+=d;max=Math.max(max,d)}movement.push({count:N,mean:sum/N,max});}
 particles.push(data);fishMask.push(parts);
 prepInfo.prepared=particles.length;prepInfo.typedBytes+=data.byteLength+parts.byteLength;prepInfo.peakSinglePrepMs=Math.max(prepInfo.peakSinglePrepMs,performance.now()-start);
}
function ensureArt(i){for(;particles.length<=Math.min(i,artScenes.length-1);)prepareOne();}
let wanted=3,preparing=false,closed=false;
function warmNext(){
 if(preparing||closed||particles.length>wanted||particles.length>=artScenes.length)return;
 preparing=true;
 const job=()=>{preparing=false;if(closed)return;if(document.hidden){setTimeout(warmNext,350);return;}prepareOne();setTimeout(warmNext,100);};
 if(typeof requestIdleCallback==='function')requestIdleCallback(job,{timeout:850});else setTimeout(job,90);
}
function requestArt(i){
 // Guaranteed exact neighboring positions for this render; idle prefetch only
 // a few future scenes, preserving deterministic bijective matching.
 ensureArt(i+1);wanted=Math.min(artScenes.length-1,Math.max(wanted,i+3));warmNext();
}
window.addEventListener('pagehide',()=>{closed=true;},{once:true});
// Only the first pair before first frame. Future shots are prepared lazily.
ensureArt(1);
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
 const seq=Math.min(LAST,Math.floor(t/STEP)),part=t-seq*STEP,u=clamp01(part/STEP);
 const seconds=t/1000,z=3.4-.36*(1-Math.exp(-seconds/38))+.07*Math.sin(seconds*.08),x=reduced?0:.065*Math.sin(seconds*.16),y=reduced?0:.045*Math.sin(seconds*.12);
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
 uniform vec2 sceneSize,artCenter;uniform float clock,px,baseZ,morph,mode,twist,motionEnabled,sceneTravel,artMotion,nextMotion;uniform vec4 stage;varying vec3 col;varying float lum,cellId,screenSize,lighting;
 ${GLSL_DEFORM}
 void main(){
  float a=rnd*6.2831853;
  float t=morph;
  if(mode>2.5&&t>0.&&t<1.)t=smoothstep(0.,1.,clamp(t*1.35-clamp(scenePos.y+1.,0.,2.)*.175,0.,1.));
  vec2 p=mix(living(scenePos,artMotion,sceneFish),living(nextPos,nextMotion,nextFish),t);
  float arc=t<=0.||t>=1.?0.:sin(t*3.14159265);
  float choreography=mod(mode,4.);
  if(choreography<.5)p+=vec2(.045*sin(a),.04*cos(a))*arc;
  else if(choreography<1.5)p+=vec2(.08*sin(a),.12*cos(a))*arc;
  else if(choreography<2.5)p+=vec2((.17+.12*rnd)*arc,(.08*sin(a)+.05)*arc);
  else p+=vec2(.04*sin(a),-.08+.03*cos(a))*arc;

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
  vec3 chroma=color.rgb/max(.3,max(color.r,max(color.g,color.b)));
  // Cool water and warm stone/copper retain their color even at dense edges.
  float warm=step(.5,artMotion)*(1.-step(1.5,artMotion))+step(2.5,artMotion);float warmNext=step(.5,nextMotion)*(1.-step(1.5,nextMotion))+step(2.5,nextMotion);
  vec3 tint=mix(vec3(.30,.84,1.),vec3(1.,.69,.36),mix(warm,warmNext,t));
  col=mix(chroma,tint,.32);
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
  vec3 lit=mix(col*lighting,min(vec3(1.),col*1.10+.035),ink*.58);
  gl_FragColor=vec4(lit,alpha);
 }
 `;
 const atlas=new THREE.CanvasTexture(glyphImage);
 atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=THREE.LinearFilter;atlas.magFilter=THREE.LinearFilter;atlas.wrapS=atlas.wrapT=THREE.ClampToEdgeWrapping;atlas.needsUpdate=true;
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(FOV,1,.065,30);
 const basePosition=new THREE.BufferAttribute(new Float32Array(N*3),3),seedAttribute=new THREE.BufferAttribute(seeds,1),depthAttribute=new THREE.BufferAttribute(depths,1),glyphAttribute=new THREE.BufferAttribute(glyphIds,1);
 const uniforms={sceneSize:{value:new THREE.Vector2(1,1)},artCenter:{value:new THREE.Vector2(0,0)},clock:{value:0},px:{value:1},baseZ:{value:BASE},morph:{value:0},mode:{value:0},stage:{value:new THREE.Vector4(1,0,0,0)},twist:{value:0},motionEnabled:{value:1},sceneTravel:{value:0},artMotion:{value:0},nextMotion:{value:0},glyphAtlas:{value:atlas},glyphGrid:{value:new THREE.Vector2(COLS,ROWS)},glyphTexel:{value:new THREE.Vector2(1/glyphImage.width,1/glyphImage.height)}};
 const material=new THREE.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation});
 // One set of persistent glyph identifiers. Position correspondences and colors
 // for successive scenes are paired in spatial order; no particles respawn.
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',basePosition);geometry.setAttribute('rnd',seedAttribute);geometry.setAttribute('layer',depthAttribute);geometry.setAttribute('glyphId',glyphAttribute);
 let track=-1;
 function slot(){const b=new THREE.InterleavedBuffer(new Float32Array(N*6),6);b.setUsage(THREE.DynamicDrawUsage);const fish=new THREE.BufferAttribute(new Float32Array(N),1);fish.setUsage(THREE.DynamicDrawUsage);return {buf:b,pos:new THREE.InterleavedBufferAttribute(b,2,0),color:new THREE.InterleavedBufferAttribute(b,4,2),fish};}
 const aSlot=slot(),bSlot=slot();
 geometry.setAttribute('scenePos',aSlot.pos);geometry.setAttribute('sceneColor',aSlot.color);geometry.setAttribute('nextPos',bSlot.pos);geometry.setAttribute('nextColor',bSlot.color);geometry.setAttribute('sceneFish',aSlot.fish);geometry.setAttribute('nextFish',bSlot.fish);
 function fillSlot(slot,i){slot.buf.array.set(particles[i]);slot.fish.array.set(fishMask[i]);slot.buf.needsUpdate=true;slot.fish.needsUpdate=true}
 function pair(i){if(i===track)return;requestArt(i);track=i;fillSlot(aSlot,i);fillSlot(bSlot,Math.min(i+1,artScenes.length-1));}
 pair(0);const cloud=new THREE.Points(geometry,material);cloud.frustumCulled=false;world.add(cloud);
 renderer.setClearColor(0x000000,0);
 resize=()=>{
   const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,2.25),w=Math.max(1,r.width),h=Math.max(1,r.height);
   renderer.setPixelRatio(px);renderer.setSize(w,h,false);
   camera.aspect=w/h;camera.updateProjectionMatrix();
   const halfY=BASE*Math.tan(THREE.MathUtils.degToRad(FOV/2)),halfX=halfY*camera.aspect,base=W/H;
   // Portrait art emphasizes the celestial silhouette; landscape keeps it visible.
   const sx=Math.min(halfX*.94,halfY*.80*base),sy=sx/base;
   uniforms.sceneSize.value.set(sx,sy);uniforms.artCenter.value.set(0,halfY*.075);uniforms.px.value=px;
 };
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000,travel=0)=>{
  const p=cameraPose(clockTime*1000);camera.position.set(p.x,p.y,p.z);camera.lookAt(p.tx,p.ty,p.tz);camera.updateMatrixWorld();
  pair(b);uniforms.clock.value=reduced?0:clockTime;uniforms.morph.value=k;uniforms.mode.value=b;uniforms.stage.value.set(stage.scale,stage.x,stage.y,stage.spread);uniforms.twist.value=stage.twist;uniforms.motionEnabled.value=reduced?0:1;uniforms.sceneTravel.value=travel;uniforms.artMotion.value=artScenes[b].motion;uniforms.nextMotion.value=artScenes[Math.min(b+1,artScenes.length-1)].motion;
  const approach=cameraDepth(clockTime,!reduced);cloud.position.set(p.x*.8,p.y*.8,p.z-BASE+approach);
  renderer.render(world,camera);
  window.threeStoryInfo={revision:THREE.REVISION,renderer:renderer.isWebGLRenderer,points:renderer.info.render.points,calls:renderer.info.render.calls,count:N,totalPoints:N,perspective:camera.isPerspectiveCamera,camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fov:camera.fov},transition:artScenes[b].label,glyphs:{atlas:atlas.isCanvasTexture,characters:GLYPHS.length,width:glyphImage.width,height:glyphImage.height,count:glyphAttribute.count,identity:glyphHash,textures:renderer.info.memory.textures}};

 };
}else{
 backend='canvas';const ctx=canvas.getContext('2d',{alpha:true});ctx.globalCompositeOperation='lighter';
 resize=()=>{const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,r.width*px);canvas.height=Math.max(1,r.height*px);ctx.globalCompositeOperation='lighter'};
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000,travel=0)=>{requestArt(b);const pa=particles[b],pb=particles[Math.min(b+1,artScenes.length-1)],w=canvas.width,h=canvas.height,fit=Math.min(w/W,h/H)*1.12;ctx.clearRect(0,0,w,h);for(let i=0;i<N;i+=2){const z=i*6,q=ease(k),nextArt=Math.min(b+1,artScenes.length-1),ap=deformPoint(pa[z],pa[z+1],artScenes[b].motion,fishMask[b][i],clockTime,travel,!reduced),bp=deformPoint(pb[z],pb[z+1],artScenes[nextArt].motion,fishMask[nextArt][i],clockTime,travel,!reduced),x=ap[0]+(bp[0]-ap[0])*q,y=ap[1]+(bp[1]-ap[1])*q;const r=pa[z+2]+(pb[z+2]-pa[z+2])*q,g=pa[z+3]+(pb[z+3]-pa[z+3])*q,bb=pa[z+4]+(pb[z+4]-pa[z+4])*q,l=pa[z+5]+(pb[z+5]-pa[z+5])*q;ctx.globalAlpha=(.4+l*.6)*1;ctx.fillStyle=`rgb(${r*255|0},${g*255|0},${bb*255|0})`;const flow=clockTime*.34+seeds[i]*Math.PI*2+Math.hypot(x,y)*2.8,spread=stage.spread*(.48+.72*seeds[i])*(1-.72*((fishMask[b][i]>0?1:0)*(1-q)+(fishMask[nextArt][i]>0?1:0)*q));const xx=x*stage.scale+stage.x+spread*(Math.cos(flow)-.45*y)-y*stage.twist*.18,yy=y*stage.scale+stage.y+spread*(Math.sin(flow)+.45*x)+x*stage.twist*.18;const sx=w/2+xx*W*fit/2,sy=h*.47-yy*H*fit/2,size=1.4+l*1.3;
ctx.fillRect(sx,sy,size,size);
if(i>=ART){const id=glyphIds[i];ctx.globalAlpha=.4;ctx.drawImage(glyphImage,(id%COLS)*CELL,Math.floor(id/COLS)*CELL,CELL,CELL,sx-2,sy-2,5,5)}}ctx.globalAlpha=1};
}
const title=document.getElementById('caption-title'),caption=document.getElementById('caption'),verse=document.getElementById('verse'),playback=document.getElementById('playback'),sourceLabel=document.getElementById('translation-source'),captionWindow=document.getElementById('caption-window');
const embedded=window.parent!==window&&new URLSearchParams(location.search).get('sync')==='1';
let controlled=embedded,controlState=null,controlSignature='';
if(embedded)story.dataset.synchronized='true';
let time=reduced?1000:0,current=0,running=!embedded&&!reduced&&!coverMode,last=null,raf=0,captionTimer=0;
function setCaption(i,instant=false){if(i===current&&!instant)return;current=i;clearTimeout(captionTimer);const apply=()=>{const s=scenes[i];story.style.setProperty('--accent',s.accent);title.textContent=s.title;caption.textContent=s.text;verse.textContent=s.v;captions.classList.remove('changing')};if(instant||reduced)apply();else{captions.classList.add('changing');captionTimer=setTimeout(apply,180)}}
// A single environment spans allied verses. Move only when the narrative changes;
// the next artwork develops in the last inter-ayah transition.
function visualAt(i,progress,cross=0){
 const {art,end}=scenes[i],next=scenes[Math.min(LAST,i+1)].art,u=clamp01(progress);
 if(cross>0){return{art:end,blend:next>end?cross:0,label:artScenes[end].label};}
 if(end===art)return{art,blend:0,label:artScenes[art].label};
 // The scene stays recognisable for most of each shot, then transforms
 // coherently. Long ayahs have multiple distinct compositions.
 const count=end-art+1,position=u*count,k=Math.min(count-1,Math.floor(position));
 if(k===count-1)return{art:end,blend:0,label:artScenes[end].label};
 const local=position-k,blend=ease((local-.52)/.48);
 return{art:art+k,blend,label:artScenes[art+k].label};
}
function draw(){if(coverMode){const [kind,variant]=episode.cover.split(':'),a=artScenes.findIndex(o=>o.kind===kind&&o.variant===variant),idx=Math.max(0,a);render(0,idx,0,0,scenePose(0,0,0,true),0);window.storyInfo={backend,count:N,episode:episode.id,cover:true,visualArt:idx,visual:artScenes[idx].label};return;}if(controlled&&controlState){drawControlled();return;}const i=Math.min(LAST,Math.floor(time/STEP)),part=time-i*STEP,progress=clamp01(part/STEP),v=visualAt(i,progress,ease((progress-.85)/.15));const a=reduced?{art:scenes[i].art,blend:0}:v;render(0,a.art,a.blend,time,scenePose(i,progress,0,reduced),time/1000);setCaption(i);window.storyInfo={backend,count:N,episode:episode.id,scene:i,time,running,media:false,morph:a.blend,continuous:true,development:progress,visual:a.label,reduced};}
function sync(){if(controlled){const status=controlState?.phase,action=['loading','playing','holding','transitioning'].includes(status)?'Пауза':status==='ended'?'Повторить историю':'Продолжить чтение';canvas.setAttribute('aria-label',action+'. Коснитесь экрана или нажмите пробел.');playback.textContent=controlState?.message||action;return;}const ended=time>=DURATION;let text=reduced?'Следующая сцена':running?'Пауза':ended?'Повторить историю':'Продолжить историю';canvas.setAttribute('aria-label',text+'. Коснитесь экрана или нажмите пробел.');playback.textContent=reduced?'Уменьшение движения: переход к следующему неподвижному кадру по касанию.':running?'Воспроизведение':ended?'История завершилась. Коснитесь экрана, чтобы повторить.':'Пауза';}
function frame(ts){raf=0;if(!running||document.hidden){last=null;return}if(last!==null)time=Math.min(DURATION,time+Math.min(100,ts-last));last=ts;if(time>=DURATION){running=false;last=null;sync();draw();return}draw();raf=requestAnimationFrame(frame)}
function schedule(){cancelAnimationFrame(raf);raf=0;last=null;if(!controlled&&running&&!document.hidden)raf=requestAnimationFrame(frame)}
function toggle(){if(coverMode)return;if(controlled){
 try{window.parent.KunYusufStoryAudio?.toggleFromFrame(window)}catch(_){}return;
 }if(reduced){const next=(Math.min(LAST,Math.floor(time/STEP))+1)%scenes.length;time=next*STEP+1000;setCaption(next,true);draw();sync();return}if(time>=DURATION){time=0;setCaption(0,true);running=true}else running=!running;sync();draw();schedule()}
function drawControlled(){
 const s=controlState,i=Math.max(0,Math.min(LAST,Number(s.index)||0));
 const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 const progress=ayahProgress(s),cross=s.transitioning&&i<LAST,blend=cross?ease(Math.max(0,Math.min(1,Number(s.transition)||0))):0;
 // The current verse remains on-screen until its actual audio ends and
 // enough reading time has passed. Only then morph to the next scene;
 // the next verse cannot begin before this inter-ayah transition ends.
 time=i*STEP+(cross?(.9+.1*blend):.9*progress)*STEP;running=!!s.running;
 const stage=scenePose(i,progress,cross?blend:0,reduced),v=visualAt(i,progress,cross?blend:0);
 // Monotonic story clock supplies camera motion; local scale and drift
 // choreograph each celestial object. All clocks freeze on pause.
 const flowClock=Number.isFinite(s.motionTime)?s.motionTime:(i+(cross?.9+.1*blend:.9*progress))*STEP/1000;
 const a=reduced?{art:scenes[i].art,blend:0,label:artScenes[scenes[i].art].label}:v;
 render(Math.max(0,a.art-1),a.art,a.blend,time,stage,flowClock,progress);
 // No fade-to-black or abrupt opacity reset between the two ayahs.
 // The same water and the same persistent points keep moving across silence.
 canvas.style.opacity='1';
 
 const signature=[i,s.translationStatus,s.translation,s.translator].join('|');
 if(signature!==controlSignature){controlSignature=signature;setCaption(i,true);caption.textContent=s.translation||'';
  sourceLabel.textContent=s.translation?('Перевод: '+s.translator):s.translationStatus==='error'?'Точный перевод недоступен':'Перевод загружается';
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
 window.storyInfo={backend,count:N,episode:episode.id,scene:i,time,running,media:s.mode==='recitation',audioPhase:s.phase,ayah:s.ayah,development:progress,stage,motionClock:flowClock,tailTime:s.tailTime,position:s.position,duration:s.duration,translationStatus:s.translationStatus,subtitle:{offset:captionWindow.scrollTop,overflow,visibleHeight:captionWindow.clientHeight},morph:blend,continuous:true,forward:true,transition:a.label,visual:a.label,visualArt:a.art,visualBlend:a.blend,reduced};
}
window.KunYusufStoryTimeline=Object.freeze({episode:episode.id,
 update(s){if(!s||s.episode!==episode.id||!Number.isInteger(s.index)||s.index<0||s.index>LAST||s.ayah!==episode.first+s.index||!['recitation','silent'].includes(s.mode))return false;
  controlled=true;story.dataset.synchronized='true';controlState=s;schedule();draw();sync();return true;},
});
story.addEventListener('click',e=>{if(controlled&&e.target.closest?.('section.captions'))return;toggle()});

canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',()=>{resize();draw()});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{reduced=e.matches;if(reduced&&!controlled){running=false;time=Math.min(LAST,Math.floor(time/STEP))*STEP+1000}sync();draw();schedule()});
if(coverMode){document.querySelector('header').hidden=true;captions.hidden=true;story.dataset.cover='true';}resize();setCaption(0,true);if(embedded)sourceLabel.textContent='Перевод загружается';sync();draw();prepInfo.firstFrameMs=performance.now()-initTime;prepInfo.firstFramePrepared=particles.length;prepInfo.firstFrameTypedBytes=prepInfo.typedBytes;schedule();if(embedded)try{window.parent.KunYusufStoryAudio?.readyFromFrame(window)}catch(_){}
})();
