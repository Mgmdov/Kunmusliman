import * as THREE from './three.module.min.js';
export function mountGoldPack(stage,{serial,open,alive=()=>true,cardCanvas}){
let controller=null; const opening={click:open};
function canvasTexture(draw,w=768,h=1024){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function foil(ctx,w,h,back=false){
 const gr=ctx.createLinearGradient(0,0,w,h);for(const [a,b] of [[0,'#a86d20'],[.11,'#ebc366'],[.28,'#9b6824'],[.43,'#f3d37e'],[.62,'#bc892f'],[.78,'#f7d888'],[1,'#87551d']])gr.addColorStop(a,b);ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
 // Fine printed diagonal metal grain.
 ctx.strokeStyle='#ffedaf23';ctx.lineWidth=1;for(let i=-h;i<w;i+=8){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+h,h);ctx.stroke()}
 ctx.fillStyle='#70461bb2';ctx.fillRect(w*.07,h*.075,w*.86,h*.85);
 const g=ctx.createLinearGradient(0,h*.075,w,h*.925);g.addColorStop(0,'#c89b48');g.addColorStop(.52,'#654516');g.addColorStop(1,'#e3bf6b');ctx.fillStyle=g;ctx.fillRect(w*.1,h*.095,w*.8,h*.81);
 ctx.strokeStyle='#f8dead';ctx.lineWidth=3;ctx.strokeRect(w*.11,h*.105,w*.78,h*.79);ctx.strokeStyle='#b88a42';ctx.strokeRect(w*.14,h*.125,w*.72,h*.75);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff0b8';ctx.shadowColor='#39260e';ctx.shadowOffsetY=2;ctx.shadowBlur=1;
 ctx.font='600 33px Arial';ctx.fillText('KUN MUSLIMAN',w/2,h*.2);ctx.font='52px Georgia';ctx.fillText(back?'COLLECTOR EDITION':'GOLD EDITION',w/2,h*.294);
 ctx.shadowBlur=0;ctx.lineWidth=4;ctx.strokeStyle='#f2d189';ctx.beginPath();ctx.arc(w/2,h*.49,w*.18,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(w/2,h*.49,w*.155,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#fff1b1';ctx.font='104px Georgia';ctx.fillText(String(serial).padStart(2,'0'),w/2,h*.49);
 ctx.font='500 33px Arial';ctx.fillText('№ '+String(serial).padStart(2,'0')+' / 10',w/2,h*.7);ctx.font='24px Arial';ctx.fillText(back?'EXCLUSIVE COLLECTIBLE':'SEALED • LIMITED EDITION',w/2,h*.78);
}
function stripTexture(){
 return canvasTexture((c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#80501a');g.addColorStop(.5,'#fadd87');g.addColorStop(1,'#ac6b25');c.fillStyle=g;c.fillRect(0,0,w,h);for(let x=0;x<w;x+=11){c.fillStyle='#70451c99';c.fillRect(x,0,3,h);c.fillStyle='#ffeead99';c.fillRect(x+4,0,2,h)}c.fillStyle='#3b280f';c.font='bold 22px Arial';c.textAlign='center';c.fillText('KUN MUSLIMAN  ·  SEALED',w/2,h*.65)},768,96);
}
function envelopeGeometry(yMin,yMax,sign){
 const g=new THREE.PlaneGeometry(2.2,yMax-yMin,40,44);const p=g.attributes.position;const uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i), y=p.getY(i)+(yMin+yMax)/2, u=x/1.1, v=y/1.56;
  const core=Math.max(0,1-Math.pow(Math.abs(u),5))*Math.max(0,1-Math.pow(Math.abs(v),8));
  const wr=(Math.sin(x*31+y*11)*.013+Math.sin(y*17-x*6)*.017+Math.sin(x*55-y*23)*.005)*core;
  p.setXYZ(i,x,y,sign*(.025+core*.145+wr));
  uv.setXY(i,(u+1)/2,(y+1.56)/3.12);
 }g.computeVertexNormals();return g;
}
function init(){
 if(controller)return;
 let renderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch(e){return}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
 renderer.domElement.className='foil-webgl';renderer.domElement.setAttribute('aria-label','Объёмная упаковка. Проведи по верхнему краю для распаковки.');renderer.domElement.setAttribute('role','img');renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;z-index:5;';stage.append(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,80);camera.position.set(0,.15,6.1);camera.lookAt(0,0,0);
 const env=canvasTexture((ctx,w,h)=>{ctx.fillStyle='#393129';ctx.fillRect(0,0,w,h);const rects=[[.07,.05,.22,.85,'#fff2b0'],[.48,.05,.08,.91,'#ffffff'],[.62,.15,.20,.75,'#c798fb'],[.82,.12,.08,.8,'#8653ba'],[.92,.1,.06,.65,'#fff3d4']];for(const [x,y,a,b,c] of rects){ctx.fillStyle=c;ctx.fillRect(x*w,y*h,a*w,b*h)}},512,256);env.mapping=THREE.EquirectangularReflectionMapping;
 const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(env).texture;
 const hemi=new THREE.HemisphereLight('#fff0d4','#47311c',2.2);scene.add(hemi);for(const [x,y,z,i] of [[-3,3,4,3.8],[3,.9,2,2.1],[-2,-3,1,1.5]]){const l=new THREE.DirectionalLight(x>0?'#d4adff':'#fff0ce',i);l.position.set(x,y,z);scene.add(l)}
 const bundle=new THREE.Group(),body=new THREE.Group(),tear=new THREE.Group(),reward=new THREE.Group();bundle.add(body,tear,reward);scene.add(bundle);
 const front=canvasTexture((c,w,h)=>foil(c,w,h)),back=canvasTexture((c,w,h)=>foil(c,w,h,true));
 const material=tex=>new THREE.MeshPhysicalMaterial({map:tex,color:0xffffff,metalness:.82,roughness:.23,side:THREE.DoubleSide,envMapIntensity:1.85,clearcoat:1,clearcoatRoughness:.06,iridescence:.45,iridescenceIOR:1.45,iridescenceThicknessRange:[120,360]});
 const fmat=material(front),bmat=material(back);
 for(const sign of [1,-1]){
   const lower=new THREE.Mesh(envelopeGeometry(-1.56,1.29,sign),sign===1?fmat:bmat);body.add(lower);
   const upper=new THREE.Mesh(envelopeGeometry(1.29,1.56,sign),sign===1?fmat:bmat);tear.add(upper);
 }
 const crimpMat=material(stripTexture()),plain=new THREE.MeshStandardMaterial({color:0xb28235,metalness:.9,roughness:.23,envMapIntensity:1.8});
 for(const [parent,y] of [[body,-1.47],[tear,1.47]]) {const bar=new THREE.Mesh(new THREE.BoxGeometry(2.25,.18,.065,1,1,1),[plain,plain,plain,plain,crimpMat,crimpMat]);bar.position.y=y;parent.add(bar)}
 for(const x of [-1.1,1.1]){const seam=new THREE.Mesh(new THREE.BoxGeometry(.035,2.88,.055),plain);seam.position.set(x,-.1,0);body.add(seam)}
 const cardTex=canvasTexture((c,w,h)=>{if(cardCanvas){c.drawImage(cardCanvas,0,0,w,h);return}const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#ffe9a1');g.addColorStop(.5,'#9b6b27');g.addColorStop(1,'#e4bc64');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='#fff4bf';c.lineWidth=14;c.strokeRect(18,18,w-36,h-36);c.fillStyle='#332919';c.fillRect(45,45,w-90,h-90);c.fillStyle='#f7d789';c.textAlign='center';c.font='600 33px Arial';c.fillText('GOLD EDITION · '+String(serial).padStart(2,'0')+' / 10',w/2,115);c.font='170px serif';c.direction='rtl';c.fillText('اقْرَأْ',w/2,h*.51);c.direction='ltr';c.font='42px Georgia';c.fillText('KUN MUSLIMAN',w/2,h*.82)});
 const cMat=material(cardTex);const shape=new THREE.Shape();const w=.95,h=1.38,r=.1;shape.moveTo(-w+r,-h);shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);const slab=new THREE.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:3,steps:1});slab.translate(0,0,-.075);const card=new THREE.Mesh(slab,[plain,plain]);reward.add(card);const decal=new THREE.Mesh(new THREE.PlaneGeometry(1.89,2.72),cMat);decal.position.z=.124;reward.add(decal);reward.position.z=-.21;reward.visible=false;
 let rx=-.09,ry=-.20,sx=0,sy=0,bx=0,by=0,drag=false,start=0,animating=false,frame=0;
 function resize(){const r=stage.getBoundingClientRect();const w=Math.max(1,r.width),h=Math.max(1,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera)}
 const ro=new ResizeObserver(resize);ro.observe(stage);
 function render(t){if(!stage.isConnected||!alive()){frame=0;return}if(stage.offsetParent===null){frame=0;return}const elapsed=animating?Math.max(0,t-start):0;let p=Math.min(1,elapsed/1700);
  if(animating){reward.visible=true;const e=p*p*(3-2*p),tearP=Math.min(1,p/.45),te=tearP*tearP*(3-2*tearP),slide=Math.max(0,(p-.24)/.76),se=slide*slide*(3-2*slide);tear.position.set(te*2.1,te*1.5,te*.7);tear.rotation.set(te*.9,te*.65,-te*.85);body.position.y=-Math.max(0,(p-.35))*4.5;body.rotation.z=Math.max(0,p-.35)*.5;reward.position.set(0,.85*Math.sin(se*Math.PI*.85),-.21+se*.78);reward.rotation.y=.12*Math.sin(se*Math.PI);bundle.rotation.x=rx*.7;bundle.rotation.y=ry*.6;}else{bundle.rotation.x=rx;bundle.rotation.y=ry+Math.sin(t*.0016)*.035}
  renderer.render(scene,camera);frame=requestAnimationFrame(render)}
 function run(){if(!frame)frame=requestAnimationFrame(render)}
 function reset(){cancelAnimationFrame(frame);frame=0;start=0;animating=false;rx=-.09;ry=-.20;body.position.set(0,0,0);body.rotation.set(0,0,0);tear.position.set(0,0,0);tear.rotation.set(0,0,0);reward.position.set(0,0,-.21);reward.rotation.set(0,0,0);reward.visible=false;resize();run()}
 function cut(){if(!animating){animating=true;start=performance.now();run()}}
 renderer.domElement.addEventListener('pointerdown',e=>{if(animating)return;drag=true;sx=e.clientX;sy=e.clientY;bx=rx;by=ry;renderer.domElement.setPointerCapture(e.pointerId)});
 renderer.domElement.addEventListener('pointermove',e=>{if(!drag||animating)return;const rect=renderer.domElement.getBoundingClientRect();if(sy-rect.top<rect.height*.25&&Math.abs(e.clientX-sx)>45&&Math.abs(e.clientX-sx)>Math.abs(e.clientY-sy)*1.3){drag=false;opening.click();return}rx=bx-(e.clientY-sy)*.012;ry=by+(e.clientX-sx)*.012});
 renderer.domElement.addEventListener('pointerup',e=>{if(drag&&Math.abs(e.clientX-sx)>45&&Math.abs(e.clientX-sx)>Math.abs(e.clientY-sy)*1.3&&sy-renderer.domElement.getBoundingClientRect().top<renderer.domElement.clientHeight*.25)opening.click();drag=false});renderer.domElement.addEventListener('pointercancel',()=>drag=false);
 stage.classList.add('kl-pack-gpu');controller={reset,cut,dispose(){cancelAnimationFrame(frame);frame=0;ro.disconnect();scene.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m){m.map?.dispose();m.dispose?.()}}});scene.environment?.dispose();env.dispose();pmrem.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();stage.classList.remove('kl-pack-gpu')}};reset();
}
try{init();return controller}catch(e){controller?.dispose();stage.classList.remove('kl-pack-gpu');stage.querySelector('.foil-webgl')?.remove();return null}
} 
