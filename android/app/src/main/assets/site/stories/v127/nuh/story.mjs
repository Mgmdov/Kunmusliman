import * as THREE from '../../v124/ibrahim/vendor/three.module.min.mjs';
import {VERSES,ARTS,FIRST,LAST,COUNT,visualAt} from './story-data.mjs';
import {generateArt,WIDTH as W,HEIGHT as H,POINTS as N,ART_POINTS as ART} from './art.mjs';
import {artPose,deformPoint,GLSL_DEFORM} from './living-motion.mjs';
'use strict';
(()=>{
const STEP=11000,GAP=1250,DURATION=STEP*COUNT+GAP*(COUNT-1)+1800,BASE=3.4,FOV=44;
let canvas=document.getElementById('canvas');const story=document.getElementById('story'),captions=document.getElementById('captions');
const title=document.getElementById('caption-title'),caption=document.getElementById('caption'),verse=document.getElementById('verse'),playback=document.getElementById('playback'),sourceLabel=document.getElementById('translation-source'),captionWindow=document.getElementById('caption-window');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
const r=rng(2314),seeds=Float32Array.from({length:N},r),depths=Float32Array.from(seeds,(s,i)=>i>=ART?-.4+s*1.7:-.96+s*2.10);
const GLYPHS=Array.from('01ABCDEFabcdef[]{}<>+-=*/!?#%&|_'),COLS=8,ROWS=4,CELL=48,glyphImage=document.createElement('canvas');
glyphImage.width=COLS*CELL;glyphImage.height=ROWS*CELL;const glyphCtx=glyphImage.getContext('2d',{alpha:true});glyphCtx.fillStyle='#fff';glyphCtx.font='700 36px Menlo, Monaco, Consolas, monospace';glyphCtx.textAlign='center';glyphCtx.textBaseline='middle';
GLYPHS.forEach((value,i)=>glyphCtx.fillText(value,(i%COLS+.5)*CELL,(Math.floor(i/COLS)+.5)*CELL+1));
const glyphSeed=rng(59326),glyphIds=Float32Array.from({length:N},()=>Math.floor(glyphSeed()*GLYPHS.length));
let glyphHash=2166136261;for(const id of glyphIds)glyphHash=Math.imul(glyphHash^id,16777619)>>>0;
const cache=new Map(),CACHE_LIMIT=5;let activePair=[0,0],warmTask=0,warmTarget=-1,generationCount=0;
function getArt(i){let data=cache.get(i);if(data){cache.delete(i);cache.set(i,data);return data}
 data=generateArt(i);generationCount++;cache.set(i,data);
 while(cache.size>CACHE_LIMIT){const victim=[...cache.keys()].find(k=>!activePair.includes(k)&&k!==i);if(victim===undefined)break;cache.delete(victim)}
 return data;
}
function warm(i){
 if(i<0||i>=ARTS.length||cache.has(i)||warmTarget===i)return;
 if(warmTask){if(window.cancelIdleCallback)cancelIdleCallback(warmTask);else clearTimeout(warmTask)}
 warmTarget=i;const run=()=>{warmTask=0;warmTarget=-1;if(!document.hidden)getArt(i)};
 warmTask=window.requestIdleCallback?requestIdleCallback(run,{timeout:350}):setTimeout(run,60);
}
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,renderer=null,resize,render,backend='three.js';
try{if(true)throw new Error("Android Canvas profile");renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'})}catch(_){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement}
function poseCamera(clock,stage){
 const z=BASE-clock*.12, x=reduced?0:.055*Math.sin(clock*.22)+stage.x*.15,y=reduced?0:.038*Math.sin(clock*.14)+stage.y*.12;
 return{x,y,z,tx:x+(reduced?0:.015*Math.cos(clock*.12)),ty:y,tz:z-4};
}
if(renderer){
 const vs=`
 precision highp float;
 attribute vec2 scenePos,nextPos;attribute vec4 sceneColor,nextColor;attribute float sceneTag,nextTag,rnd,layer,glyphId;
 uniform mat4 modelViewMatrix,projectionMatrix;
 uniform vec2 sceneSize,artCenter,pivotA,pivotB;
 uniform float clock,px,baseZ,morph,stormA,stormB,boatA,boatB,motionEnabled;
 uniform vec3 stage;varying vec3 col;varying float lum,cellId,screenSize,lighting;
 ${GLSL_DEFORM}
 void main(){
  float a=rnd*6.2831853;
  vec2 p=mix(living(scenePos,sceneTag,pivotA,stormA,boatA),living(nextPos,nextTag,pivotB,stormB,boatB),morph);
  p=p*stage.x+stage.yz;
  vec2 center=p*sceneSize+artCenter;
  vec3 world=vec3(center*(baseZ-layer)/baseZ,layer);
  vec4 view=modelViewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*view;
  vec4 color=mix(sceneColor,nextColor,morph);
  vec3 chroma=color.rgb/max(.26,max(color.r,max(color.g,color.b)));col=clamp(mix(color.rgb*1.44,chroma,.47),0.,1.);
  float nearFade=1.-smoothstep(5.1,10.8,-view.z);
  lum=(.68+color.a*.32)*(.96+.04*sin(clock*1.5+a*9.))*nearFade;
  float perspective=clamp((baseZ-layer)/max(.22,-view.z),.7,7.);
  screenSize=min(23.,(1.12+color.a*1.78)*(.85+rnd*.4)*perspective);
  gl_PointSize=screenSize*px;cellId=glyphId;
  lighting=.80+.15*clamp((layer+.96)/2.26,0.,1.)+.10*clamp((perspective-1.)/3.,0.,1.);
 }
 `;
 const fs=`
 precision mediump float;
 uniform sampler2D glyphAtlas;uniform vec2 glyphGrid,glyphTexel;
 varying vec3 col;varying float lum,cellId,screenSize,lighting;
 void main(){
  vec2 local=gl_PointCoord,tile=vec2(mod(cellId,glyphGrid.x),floor(cellId/glyphGrid.x)),uv=(tile+local)/glyphGrid;
  float ink=texture2D(glyphAtlas,uv).a;vec2 dx=vec2(glyphTexel.x*1.65,0.),dy=vec2(0.,glyphTexel.y*1.65);
  float nearInk=max(max(texture2D(glyphAtlas,uv+dx).a,texture2D(glyphAtlas,uv-dx).a),max(texture2D(glyphAtlas,uv+dy).a,texture2D(glyphAtlas,uv-dy).a));
  float r=length(local-.5),dot=(1.-smoothstep(.10,.48,r))+.12*exp(-r*r*13.);
  float resolved=smoothstep(2.8,6.5,screenSize),distant=dot*.91+ink*.19,letter=ink*1.14+nearInk*.13+dot*.025;
  float alpha=mix(distant,letter,resolved)*lum;
  vec3 lit=mix(col*lighting,min(vec3(1.),col*1.12+.05),ink*.63);
  gl_FragColor=vec4(lit,alpha);
 }
 `;
 const atlas=new THREE.CanvasTexture(glyphImage);atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=atlas.magFilter=THREE.LinearFilter;atlas.wrapS=atlas.wrapT=THREE.ClampToEdgeWrapping;atlas.needsUpdate=true;
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(FOV,1,.065,30),geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));geometry.setAttribute('rnd',new THREE.BufferAttribute(seeds,1));geometry.setAttribute('layer',new THREE.BufferAttribute(depths,1));geometry.setAttribute('glyphId',new THREE.BufferAttribute(glyphIds,1));
 // GPU storage is fixed: only two 20,000-glyph interleaved buffers are
 // updated when a beat changes. No per-verse GPU allocation or respawning.
 const sourceBuffer=new THREE.InterleavedBuffer(new Float32Array(N*7),7),targetBuffer=new THREE.InterleavedBuffer(new Float32Array(N*7),7);
 sourceBuffer.setUsage(THREE.DynamicDrawUsage);targetBuffer.setUsage(THREE.DynamicDrawUsage);
 const bind=(prefix,buffer)=>{geometry.setAttribute(prefix+'Pos',new THREE.InterleavedBufferAttribute(buffer,2,0));geometry.setAttribute(prefix+'Color',new THREE.InterleavedBufferAttribute(buffer,4,2));geometry.setAttribute(prefix+'Tag',new THREE.InterleavedBufferAttribute(buffer,1,6))};
 bind('scene',sourceBuffer);bind('next',targetBuffer);
 const uniforms={sceneSize:{value:new THREE.Vector2(1,1)},artCenter:{value:new THREE.Vector2(0,0)},pivotA:{value:new THREE.Vector2()},pivotB:{value:new THREE.Vector2()},clock:{value:0},px:{value:1},baseZ:{value:BASE},morph:{value:0},stormA:{value:0},stormB:{value:0},boatA:{value:0},boatB:{value:0},motionEnabled:{value:1},stage:{value:new THREE.Vector3(1,0,0)},glyphAtlas:{value:atlas},glyphGrid:{value:new THREE.Vector2(COLS,ROWS)},glyphTexel:{value:new THREE.Vector2(1/glyphImage.width,1/glyphImage.height)}};
 const material=new THREE.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation});
 const cloud=new THREE.Points(geometry,material);cloud.frustumCulled=false;world.add(cloud);renderer.setClearColor(0x000000,0);
 let sourceIndex=-1,targetIndex=-1;
 function pair(a,b){activePair=[a,b];if(a!==sourceIndex){sourceIndex=a;const d=getArt(a);sourceBuffer.array.set(d.array);sourceBuffer.needsUpdate=true;uniforms.pivotA.value.fromArray(d.pivot);uniforms.stormA.value=d.storm;uniforms.boatA.value=d.boatMotion}
 if(b!==targetIndex){targetIndex=b;const d=getArt(b);targetBuffer.array.set(d.array);targetBuffer.needsUpdate=true;uniforms.pivotB.value.fromArray(d.pivot);uniforms.stormB.value=d.storm;uniforms.boatB.value=d.boatMotion}
 if(!reduced){warm(Math.max(a,b)+1)}}
 resize=()=>{const rect=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,2),w=Math.max(1,rect.width),h=Math.max(1,rect.height);renderer.setPixelRatio(px);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const halfY=BASE*Math.tan(THREE.MathUtils.degToRad(FOV/2)),halfX=halfY*camera.aspect,ratio=W/H,sx=Math.min(halfX*1.06,halfY*.82*ratio);uniforms.sceneSize.value.set(sx,sx/ratio);uniforms.artCenter.value.set(0,halfY*.11);uniforms.px.value=px};
 render=(v,stage,clock)=>{
  pair(v.art,v.next);const p=poseCamera(clock,stage);camera.position.set(p.x,p.y,p.z);camera.lookAt(p.tx,p.ty,p.tz);camera.updateMatrixWorld();
  uniforms.clock.value=reduced?0:clock;uniforms.morph.value=v.blend;uniforms.stage.value.set(stage.scale,stage.x,stage.y);uniforms.motionEnabled.value=reduced?0:1;
  cloud.position.set(p.x*.8,p.y*.8,p.z-BASE+(reduced?0:stage.depth+.025*Math.sin(clock*.48)));
  renderer.render(world,camera);
  window.threeStoryInfo={revision:THREE.REVISION,renderer:renderer.isWebGLRenderer,points:renderer.info.render.points,calls:renderer.info.render.calls,count:N,totalPoints:N,perspective:camera.isPerspectiveCamera,camera:{x:p.x,y:p.y,z:p.z,fov:FOV},visual:v.label,art:v.art,next:v.next,blend:v.blend,cache:cache.size,generated:generationCount,glyphs:{atlas:atlas.isCanvasTexture,characters:GLYPHS.length,count:N,identity:glyphHash,textures:renderer.info.memory.textures}};
 };
}else{
 backend='canvas';const ctx=canvas.getContext('2d',{alpha:true});ctx.globalCompositeOperation='lighter';
 resize=()=>{const rect=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,rect.width*px);canvas.height=Math.max(1,rect.height*px);ctx.globalCompositeOperation='lighter'};
 render=(v,stage,clock)=>{activePair=[v.art,v.next];const A=getArt(v.art),B=getArt(v.next),a=A.array,b=B.array,w=canvas.width,h=canvas.height,fit=Math.min(w/W,h/H)*.96,k=v.blend;ctx.clearRect(0,0,w,h);
  for(let i=0;i<N;i+=2){const z=i*7,p=deformPoint(a[z],a[z+1],a[z+6],clock,A.pivot,A.storm,A.boatMotion,!reduced),q=deformPoint(b[z],b[z+1],b[z+6],clock,B.pivot,B.storm,B.boatMotion,!reduced),x=(p[0]+(q[0]-p[0])*k)*stage.scale+stage.x,y=(p[1]+(q[1]-p[1])*k)*stage.scale+stage.y,rr=a[z+2]+(b[z+2]-a[z+2])*k,gg=a[z+3]+(b[z+3]-a[z+3])*k,bb=a[z+4]+(b[z+4]-a[z+4])*k,l=a[z+5]+(b[z+5]-a[z+5])*k;ctx.globalAlpha=.4+l*.6;ctx.fillStyle=`rgb(${rr*255|0},${gg*255|0},${bb*255|0})`;ctx.fillRect(w/2+x*W*fit/2,h*.45-y*H*fit/2,1.35+l*1.3,1.35+l*1.3)}ctx.globalAlpha=1;if(!reduced)warm(Math.max(v.art,v.next)+1);
 };
}
const embedded=window.parent!==window&&new URLSearchParams(location.search).get('sync')==='1';
let controlled=embedded,controlState=null,controlSignature='';if(embedded)story.dataset.synchronized='true';
let time=reduced?1000:0,current=-1,running=!embedded&&!reduced,last=null,raf=0,captionTimer=0;
function setCaption(i,instant=false){if(i===current&&!instant)return;current=i;clearTimeout(captionTimer);const apply=()=>{const s=VERSES[i];story.style.setProperty('--accent',ARTS[s.art[0]].palette[2]);title.textContent=s.title;caption.textContent=s.text;verse.textContent=s.verse;sourceLabel.textContent='Краткий смысл';captions.classList.remove('changing')};if(instant||reduced)apply();else{captions.classList.add('changing');captionTimer=setTimeout(apply,180)}}
function localStandalone(t){const chunk=STEP+GAP,i=Math.min(COUNT-1,Math.floor(t/chunk)),part=t-i*chunk;if(i===COUNT-1)return{i,progress:clamp(part/STEP),cross:0,clock:t/1000};return{i,progress:clamp(part/STEP),cross:clamp((part-STEP)/GAP),clock:t/1000}}
function draw(){
 if(controlled&&controlState){drawControlled();return;}
 const s=localStandalone(time),v=visualAt(s.i,s.progress,s.cross,reduced),stage=artPose(v.art,v.local,v.next,v.blend,reduced);render(v,stage,s.clock);setCaption(s.i);window.storyInfo={backend,count:N,scene:s.i,time,running,media:false,development:s.progress,motionTime:s.clock,visual:v.label,visualArt:v.art,visualNext:v.next,visualBlend:v.blend,subsceneCount:ARTS.length,continuous:true,forward:true,reduced};
}
function sync(){if(controlled){const status=controlState?.phase,action=['loading','playing','holding','transitioning'].includes(status)?'Пауза':status==='ended'?'Повторить историю':'Продолжить чтение';canvas.setAttribute('aria-label',action+'. Коснитесь экрана или нажмите пробел.');playback.textContent=controlState?.message||action;return;}const ended=time>=DURATION;let text=reduced?'Следующий аят':running?'Пауза':ended?'Повторить историю':'Продолжить историю';canvas.setAttribute('aria-label',text+'. Коснитесь экрана или нажмите пробел.');playback.textContent=reduced?'Уменьшение движения: следующий неподвижный кадр по касанию.':running?'Воспроизведение':ended?'История завершилась. Коснитесь экрана, чтобы повторить.':'Пауза'}
function frame(ts){raf=0;if(!running||document.hidden){last=null;return}if(last!==null)time=Math.min(DURATION,time+Math.min(100,ts-last));last=ts;if(time>=DURATION){running=false;last=null;sync();draw();return}draw();raf=requestAnimationFrame(frame)}
function schedule(){cancelAnimationFrame(raf);raf=0;last=null;if(!controlled&&running&&!document.hidden)raf=requestAnimationFrame(frame)}
function toggle(){if(controlled){try{window.parent.KunNuhStoryAudio?.toggleFromFrame(window)}catch(_){}return;}if(reduced){const next=(Math.min(COUNT-1,Math.floor(time/(STEP+GAP)))+1)%COUNT;time=next*(STEP+GAP)+1000;setCaption(next,true);draw();sync();return}if(time>=DURATION){time=0;setCaption(0,true);running=true}else running=!running;sync();draw();schedule()}
function drawControlled(){
 const s=controlState,i=Math.max(0,Math.min(COUNT-1,Number(s.index)||0)),elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 const cross=s.transitioning&&i<COUNT-1,progress=cross||s.phase==='ended'?1:clamp(elapsed/length),blend=cross?clamp(Number(s.transition)||0):0;
 const v=visualAt(i,progress,blend,reduced),stage=artPose(v.art,v.local,v.next,v.blend,reduced),clock=Math.max(0,Number(s.motionTime)||0);
 running=!!s.running;time=i*(STEP+GAP)+(cross?STEP+GAP*blend:STEP*progress);render(v,stage,clock);
 const signature=[i,s.translationStatus,s.translation,s.translator].join('|');if(signature!==controlSignature){controlSignature=signature;setCaption(i,true);caption.textContent=s.translation||VERSES[i].text;sourceLabel.textContent=s.translation?('Перевод: '+s.translator):'Краткий смысл · точный перевод '+(s.translationStatus==='error'?'недоступен':'загружается');captionWindow.scrollTop=0;}
 const overflow=Math.max(0,captionWindow.scrollHeight-captionWindow.clientHeight);
 if(reduced){captionWindow.tabIndex=0;captionWindow.dataset.overflow='none'}else{captionWindow.removeAttribute('tabindex');const firstHold=Math.min(2.5,length*.18),lastHold=Math.min(2.5,length*.18),travel=Math.max(.5,length-firstHold-lastHold),fraction=cross||s.phase==='ended'?1:clamp((elapsed-firstHold)/travel);captionWindow.scrollTop=overflow*fraction;captionWindow.dataset.overflow=overflow<2?'none':fraction<=.005?'top':fraction>=.995?'bottom':'middle'}
 window.storyInfo={backend,count:N,scene:i,time,running,media:s.mode==='recitation',audioPhase:s.phase,ayah:s.ayah,development:progress,motionTime:clock,tailTime:s.tailTime,stage,translationStatus:s.translationStatus,subtitle:{offset:captionWindow.scrollTop,overflow,visibleHeight:captionWindow.clientHeight},visual:v.label,visualArt:v.art,visualNext:v.next,visualBlend:v.blend,subsceneCount:ARTS.length,continuous:true,forward:true,reduced};
}
window.KunNuhStoryTimeline=Object.freeze({update(s){if(!s||!Number.isInteger(s.index)||s.index<0||s.index>=COUNT||s.ayah!==FIRST+s.index||!['recitation','silent'].includes(s.mode))return false;controlled=true;story.dataset.synchronized='true';controlState=s;schedule();draw();sync();return true;}});
story.addEventListener('click',e=>{if(controlled&&e.target.closest?.('section.captions'))return;toggle()});
canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',()=>{resize();draw()});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{reduced=e.matches;if(reduced&&!controlled){running=false;time=Math.min(COUNT-1,Math.floor(time/(STEP+GAP)))*(STEP+GAP)+1000}sync();draw();schedule()});
window.addEventListener('pagehide',()=>{if(warmTask){if(window.cancelIdleCallback)cancelIdleCallback(warmTask);else clearTimeout(warmTask)}renderer?.dispose();cache.clear()},{once:true});
resize();setCaption(0,true);if(embedded)sourceLabel.textContent='Краткий смысл · точный перевод загружается';sync();draw();schedule();if(embedded)try{window.parent.KunNuhStoryAudio?.readyFromFrame(window)}catch(_){}
})();
