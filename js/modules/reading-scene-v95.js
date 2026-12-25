/* Image-to-scene-inspired, original manual-depth 2.5D illustration.
 * This is not a neural depth model. It is never attached to the Quran reader,
 * text, card rewards, or sacred-text rendering. Opens only by the user's tap. */
(function(root){
'use strict';
const d=root.document;
const IMAGE='images/emerald/quran-player-cover.jpg',DEPTH='images/emerald/scene-v95-depth.png';
const vertex='attribute vec2 p;varying vec2 uv;void main(){uv=(p+1.0)*.5;gl_Position=vec4(p,0.,1.);}';
const fragment=`
precision mediump float;
uniform sampler2D img;uniform sampler2D dm;uniform vec2 camera;uniform float amount;varying vec2 uv;
void main(){
 vec2 q=(uv-.5)/1.07+.5;
 float nearDepth=texture2D(dm,q).r;
 vec2 p1=q-camera*amount*(nearDepth-.45);
 float second=texture2D(dm,clamp(p1,.012,.988)).r;
 vec2 sampleUV=q-camera*amount*(mix(nearDepth,second,.65)-.45);
 gl_FragColor=texture2D(img,clamp(sampleUV,.012,.988));
}`;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function clampStrength(n){return Number.isFinite(Number(n))?clamp(Number(n),0,100)/100:.65;}
if(typeof module!=='undefined'&&module.exports){module.exports={clampStrength,IMAGE,DEPTH};return;}
if(!d)return;
function openScene(trigger){
 if(d.getElementById('kunReadingScene95'))return;
 const dialog=d.createElement('dialog');dialog.id='kunReadingScene95';dialog.className='kun-reading-scene95';dialog.setAttribute('aria-labelledby','kunReadingSceneTitle95');
 dialog.innerHTML='<header><div><h2 id="kunReadingSceneTitle95">Живая иллюстрация</h2><p>Коран у горного озера</p></div><button type="button" class="krs-close" aria-label="Закрыть">×</button></header>'+
 '<div class="krs-modes" role="group" aria-label="Режим иллюстрации"><button type="button" data-mode="still" aria-pressed="false">Оригинал</button><button type="button" data-mode="depth" aria-pressed="true">Объёмная сцена</button></div>'+
 '<div class="krs-view" tabindex="0" role="region" aria-label="Проведите пальцем или используйте стрелки для движения иллюстрации"><img src="'+IMAGE+'" alt="Иллюстрация: книга на деревянной подставке в арке, озеро и горы"><canvas aria-hidden="true"></canvas><button type="button" class="krs-reset" aria-label="Вернуть исходное положение">↺</button><span class="krs-hint">Двигай пальцем</span></div>'+
 '<div class="krs-controls"><button type="button" class="krs-auto" aria-pressed="false">▶ Движение</button><label class="krs-slider">Глубина сцены <output>65%</output><input type="range" min="0" max="100" step="1" value="65" aria-label="Глубина сцены"></label></div>'+
 '<p class="krs-note">2.5D · ручная карта глубины. Эффект только на художественной иллюстрации.</p><span class="krs-status" role="status" aria-live="polite"></span>';
 d.body.append(dialog);
 if(typeof dialog.showModal!=='function'){dialog.remove();root.showNotification?.('На этом устройстве объёмная иллюстрация недоступна.');return;}
 const q=s=>dialog.querySelector(s),view=q('.krs-view'),canvas=q('canvas'),original=q('img'),reduced=root.matchMedia('(prefers-reduced-motion: reduce)');
 const state={gl:null,program:null,buffer:null,tex:[],uniform:null,mode:'depth',strength:.65,target:{x:0,y:0},pos:{x:0,y:0},frame:0,demo:false,demoStart:0,pointer:null,ready:false,closed:false};
 const abort=new AbortController(),opt={signal:abort.signal};
 dialog.showModal();q('.krs-close').focus();
 function label(status){
  const both=dialog.querySelectorAll('button[data-mode]');both.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));
  view.dataset.mode=state.mode;q('.krs-hint').hidden=state.mode==='still'||!state.ready;q('.krs-reset').hidden=state.mode==='still'||!state.ready;
  if(status)q('.krs-status').textContent=status;
 }
 function stopAuto(){state.demo=false;q('.krs-auto').setAttribute('aria-pressed','false');q('.krs-auto').textContent='▶ Движение';}
 function reset(){stopAuto();state.target.x=state.target.y=0;requestDraw();}
 function fallback(){
  if(state.closed)return;stopAuto();state.ready=false;state.mode='still';view.classList.remove('ready');
  q('[data-mode="depth"]').disabled=true;q('.krs-auto').disabled=true;q('input').disabled=true;
  label('На этом устройстве WebGL недоступен. Показан оригинал.');
  q('.krs-note').textContent='Оригинальная иллюстрация · объёмный эффект недоступен на этом устройстве.';
 }
 function setMode(m){if(m==='depth'&&!state.ready)return;state.mode=m;if(m==='still')reset();label();}
 function imageReady(im){return im.complete&&im.naturalWidth?Promise.resolve(im):new Promise((res,rej)=>{im.addEventListener('load',()=>res(im),{once:true,signal:abort.signal});im.addEventListener('error',rej,{once:true,signal:abort.signal});})}
 function shader(type,src){const gl=state.gl,s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(error)}return s;}
 function upload(im,index){const gl=state.gl,t=gl.createTexture();state.tex.push(t);gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);}
 function resize(){const gl=state.gl;if(!state.ready||!gl||state.closed)return;const dpr=Math.min(2,root.devicePixelRatio||1),w=Math.max(1,Math.round(view.clientWidth*dpr)),h=Math.max(1,Math.round(view.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}requestDraw();}
 async function init(){
  try{
   const depth=new Image();depth.src=DEPTH;await Promise.all([imageReady(original),imageReady(depth)]);if(state.closed)return;
   const gl=canvas.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL unavailable');state.gl=gl;
   const program=state.program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
   gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);const buffer=state.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);upload(original,0);upload(depth,1);
   gl.uniform1i(gl.getUniformLocation(program,'img'),0);gl.uniform1i(gl.getUniformLocation(program,'dm'),1);state.uniform={camera:gl.getUniformLocation(program,'camera'),amount:gl.getUniformLocation(program,'amount')};
   state.ready=true;view.classList.add('ready');label();resize();
  }catch(_){fallback();}
 }
 function draw(){const gl=state.gl;if(!state.ready||state.closed||!gl||state.mode!=='depth')return;gl.useProgram(state.program);gl.uniform2f(state.uniform.camera,state.pos.x,-state.pos.y);gl.uniform1f(state.uniform.amount,state.strength*.11);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 function render(now){state.frame=0;if(state.closed)return;if(state.demo&&!reduced.matches){const t=(now-state.demoStart)/1300;state.target.x=Math.sin(t)*.77;state.target.y=Math.sin(t*.66)*.42;}const k=reduced.matches?1:.13;state.pos.x+=(state.target.x-state.pos.x)*k;state.pos.y+=(state.target.y-state.pos.y)*k;draw();if(state.mode==='depth'&&(state.demo||Math.abs(state.pos.x-state.target.x)+Math.abs(state.pos.y-state.target.y)>.001))requestDraw();}
 function requestDraw(){if(!state.frame&&!state.closed&&!d.hidden)state.frame=root.requestAnimationFrame(render);}
 function move(e){if(!state.ready||state.mode!=='depth')return;const b=view.getBoundingClientRect();state.target.x=clamp((e.clientX-b.left)/b.width*2-1,-1,1);state.target.y=clamp((e.clientY-b.top)/b.height*2-1,-1,1);requestDraw();}
 view.addEventListener('pointerdown',e=>{if(e.target.closest('button')||!state.ready||state.mode!=='depth')return;stopAuto();state.pointer=e.pointerId;try{view.setPointerCapture(e.pointerId)}catch(_){}move(e);},opt);
 view.addEventListener('pointermove',e=>{if(e.pointerId===state.pointer||e.pointerType==='mouse'&&state.pointer===null)move(e);},opt);
 function release(e){if(e.pointerId!==state.pointer)return;state.pointer=null;try{view.releasePointerCapture(e.pointerId)}catch(_){}}
 view.addEventListener('pointerup',release,opt);view.addEventListener('pointercancel',e=>{release(e);reset();},opt);
 view.addEventListener('keydown',e=>{if(!state.ready||state.mode!=='depth')return;const m={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];if(!m)return;e.preventDefault();stopAuto();state.target.x=clamp(state.target.x+m[0],-1,1);state.target.y=clamp(state.target.y+m[1],-1,1);requestDraw();},opt);
 q('[data-mode="still"]').onclick=()=>setMode('still');q('[data-mode="depth"]').onclick=()=>setMode('depth');q('.krs-reset').onclick=reset;
 q('input').oninput=e=>{state.strength=clampStrength(e.target.value);q('output').value=e.target.value+'%';q('output').textContent=e.target.value+'%';requestDraw();};
 q('.krs-auto').onclick=()=>{if(!state.ready)return;if(state.demo){reset();return;}if(reduced.matches){q('.krs-status').textContent='Автодвижение отключено системной настройкой. Можно двигать вручную.';return;}setMode('depth');state.demo=true;state.demoStart=performance.now();q('.krs-auto').setAttribute('aria-pressed','true');q('.krs-auto').textContent='Ⅱ Пауза';requestDraw();};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();},opt);
 const ro='ResizeObserver' in root?new ResizeObserver(resize):null;if(ro)ro.observe(view);else root.addEventListener('resize',resize,opt);
 d.addEventListener('visibilitychange',()=>{if(d.hidden){stopAuto();if(state.frame)root.cancelAnimationFrame(state.frame);state.frame=0;}else requestDraw();},opt);
 reduced.addEventListener('change',()=>{if(reduced.matches)reset();},opt);
 root.addEventListener('pagehide',()=>dialog.close(),opt);
 q('.krs-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}},opt);
 dialog.addEventListener('close',()=>{
  if(state.closed)return;state.closed=true;abort.abort();ro?.disconnect();if(state.frame)root.cancelAnimationFrame(state.frame);const gl=state.gl;
  if(gl){state.tex.forEach(t=>gl.deleteTexture(t));if(state.buffer)gl.deleteBuffer(state.buffer);if(state.program)gl.deleteProgram(state.program);gl.getExtension('WEBGL_lose_context')?.loseContext();}
  dialog.remove();try{trigger.focus({preventScroll:true});}catch(_){}
 },{once:true});
 label();init();
}
function boot(){const host=d.querySelector('#module-hub-quran .hub-actions');if(!host||d.getElementById('kunReadingSceneOpen95'))return;
 const button=d.createElement('button');button.type='button';button.id='kunReadingSceneOpen95';button.className='hub-action krs-open';
 button.innerHTML='<span class="hub-action-icon krs-art"><img src="'+IMAGE+'" alt="" loading="lazy" decoding="async"></span><span><b>Живая иллюстрация</b><small>Объёмная картина · 2.5D</small></span><i class="fas fa-chevron-right" aria-hidden="true"></i>';
 host.append(button);button.addEventListener('click',()=>openScene(button));
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window!=='undefined'?window:globalThis);
