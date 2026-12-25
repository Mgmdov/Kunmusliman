import {writeFileSync} from 'node:fs';
import {RiveFile,hex,rgba,PropertyKey as K} from './scene-builder.mjs';
import {createRiv} from './node_modules/rive-mcp-server/dist/rivWriter.js';
const f=new RiveFile(),a=f.addArtboard({name:'Emerald Halo',width:360,height:440});
const gold='#f5d894',pale='#fff0c1';
function poly(parent,name,x,y,pts,fill,stroke){
 const s=f.addShape(parent,{name,x,y});const p=f.addPointsPath(s,{closed:true});pts.forEach(([x,y])=>f.addVertex(p,{x,y}));
 if(fill)f.addSolidColor(f.addFill(s),fill);if(stroke)f.addSolidColor(f.addStroke(s,{thickness:1}),stroke);return s;
}
function ellipse(p,name,x,y,w,h,stroke){
 const s=f.addShape(p,{name,x,y});f.addEllipse(s,{width:w,height:h});f.addSolidColor(f.addStroke(s,{thickness:1.5}),stroke);return s;
}
function star(p,name,x,y,r,n=4){return poly(p,name,x,y,Array.from({length:2*n},(_,i)=>{const a=i*Math.PI/n-Math.PI/2,k=i%2?r*.27:r;return [Math.cos(a)*k,Math.sin(a)*k]}),gold,pale)}
const halo=f.addNode(a,{name:'Halo',x:180,y:220,scaleX:.01,scaleY:.01});
ellipse(halo,'Outer orbital line',0,0,290,406,'#b99a5b88');ellipse(halo,'Inner orbital line',0,0,274,390,'#f3d99666');
for(let i=0;i<8;i++){const t=i*Math.PI/4;star(halo,'Ornament '+i,Math.sin(t)*145,Math.cos(t)*203,i%2?7:10,i%2?4:8);}
const seal=f.addNode(a,{name:'Seal',x:180,y:24,scaleX:.01,scaleY:.01});
star(seal,'Crown star',0,0,16,8);
ellipse(seal,'Seal outline',0,0,36,36,'#d9b670aa');
const particles=[];
for(let i=0;i<20;i++){const t=(i+0.3)*Math.PI*2/20;const x=180+Math.sin(t)*130,y=220+Math.cos(t)*182;const p=f.addNode(a,{name:'Particle '+i,x,y,scaleX:.01,scaleY:.01});star(p,'Spark '+i,0,0,i%5===0?7:3.5);particles.push({p,t,x,y,i});}
const an=f.addLinearAnimation(a,{name:'Reveal',fps:60,duration:72,loop:'oneShot'});
function keyed(o,prop,keyframes){const keyed=f.addKeyedObject(an,o),p=f.addKeyedProperty(keyed,prop);for(const [frame,value] of keyframes)f.addKeyFrameDouble(p,{frame,value});}
function scale(o,frames){keyed(o,K.scaleX,frames);keyed(o,K.scaleY,frames)}
scale(halo,[[0,.01],[5,.66],[18,.94],[35,1],[52,1.04],[72,1.04]]);
scale(seal,[[0,.01],[6,.01],[16,.95],[25,1.06],[40,1],[72,1]]);
for(const {p,t,x,y,i} of particles){const start=6+i%4*3;keyed(p,K.x,[[0,x],[start,x],[start+26,x+Math.sin(t)*33],[72,x+Math.sin(t)*38]]);keyed(p,K.y,[[0,y],[start,y],[start+26,y+Math.cos(t)*35],[72,y+Math.cos(t)*40]]);scale(p,[[0,.01],[start,.01],[start+9,1],[start+20,.7],[start+35,.01],[72,.01]]);}
const spec=f.scene;writeFileSync(new URL('./emerald-halo.scene.json',import.meta.url),JSON.stringify(spec,null,2));const {bytes,warnings}=createRiv(spec);if(warnings.length)throw Error(warnings.join('\n'));writeFileSync(process.argv[2]||new URL('../../js/vendor/rive-v98/emerald-halo.riv',import.meta.url),bytes);console.log(bytes.length);
