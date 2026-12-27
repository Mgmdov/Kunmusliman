const SERIES='founders',MAX_BYTES=3_000_000,MAX_MODEL=8_000_000;
export const founderClaimRef=(db,uid)=>db.collection('kun_founder_claims_v1').doc(uid);
export function isFounderClaim(c,uid){return c?.series===SERIES&&c.uid===uid&&Number.isInteger(c.serial)&&c.serial>=1&&c.serial<=10&&typeof c.name==='string'&&c.name.length>=1&&c.name.length<=100&&Number.isInteger(c.revision)&&c.revision>=1&&Number.isInteger(c.parts)&&c.parts>=1&&c.parts<=12&&Number.isInteger(c.bytes)&&c.bytes>0&&c.bytes<=MAX_BYTES&&Number.isInteger(c.modelBytes)&&c.modelBytes>0&&c.modelBytes<=MAX_MODEL&&/^[a-f0-9]{64}$/.test(c.sha256)&&/^[a-f0-9]{64}$/.test(c.modelSha256);}
export const founderNumber=s=>String(s).padStart(2,'0')+' / 10';
const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
export async function founderModel({db,claim,uid,alive}){
 if(!isFounderClaim(claim,uid)||!alive())throw Error('account');const folder=db.collection('kun_founder_art_v1').doc(uid).collection('parts');
 const packed=new Uint8Array(claim.bytes);let offset=0;
 for(let base=0;base<claim.parts;base+=3){const docs=await Promise.all(Array.from({length:Math.min(3,claim.parts-base)},(_,i)=>folder.doc(claim.revision+'-'+String(base+i).padStart(3,'0')).get({source:'server'})));
 for(let i=0;i<docs.length;i++){const d=docs[i].data(),arr=d?.data?.toUint8Array?.();if(!alive()||!docs[i].exists||d.uid!==uid||d.revision!==claim.revision||d.index!==base+i||!(arr instanceof Uint8Array)||offset+arr.length>packed.length)throw Error('part');packed.set(arr,offset);offset+=arr.length;}}
 if(!alive()||offset!==packed.length||await digest(packed)!==claim.sha256)throw Error('integrity');
 const reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();const model=new Uint8Array(claim.modelBytes);offset=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(!alive()||offset+value.length>model.length)throw Error('size');model.set(value,offset);offset+=value.length;}}finally{await reader.cancel().catch(()=>{});}
 if(!alive()||offset!==model.length||await digest(model)!==claim.modelSha256||new DataView(model.buffer).getUint32(0,true)!==0x46546c67)throw Error('model');return new Blob([model],{type:'model/gltf-binary'});
}
// Derive a display-only copy of the already verified personal model. Some
// Safari/WebKit GPUs render the environment map black; only emissive sunlight
// survives. Give the existing non-emissive surfaces a restrained illumination
// floor and front/back local directional lights. No ownership, artwork data,
// geometry, textures, serial or original hash is changed in storage.
const JSON_CHUNK=0x4e4f534a,GLB=0x46546c67,BIN_CHUNK=0x004e4942;
const MATERIAL_FLOOR=Object.freeze({Emerald:.70,Gold:.31,Filigree:.29,Letters:.44});
export async function founderPresentationModel(source){
 const data=new Uint8Array(await source.arrayBuffer()),view=new DataView(data.buffer);
 if(data.length<28||view.getUint32(0,true)!==GLB||view.getUint32(4,true)!==2||view.getUint32(8,true)!==data.length)return source;
 const len=view.getUint32(12,true),end=20+len;
 if(view.getUint32(16,true)!==JSON_CHUNK||len%4||end+8>data.length||view.getUint32(end+4,true)!==BIN_CHUNK||end+8+view.getUint32(end,true)!==data.length)return source;
 let gltf;try{gltf=JSON.parse(new TextDecoder().decode(data.subarray(20,end)));}catch(_){return source;}
 if(!Array.isArray(gltf.materials)||!Array.isArray(gltf.nodes)||!Array.isArray(gltf.scenes)||gltf.asset?.version!=='2.0')return source;
 let changed=0;
 for(const mat of gltf.materials){
  const floor=MATERIAL_FLOOR[mat?.name],base=mat?.pbrMetallicRoughness?.baseColorFactor;
  if(!floor||mat.emissiveTexture||!Array.isArray(base)||base.length!==4||!base.slice(0,3).every(x=>Number.isFinite(x)&&x>=0&&x<=1))continue;
  const old=Array.isArray(mat.emissiveFactor)?mat.emissiveFactor:[0,0,0];
  mat.emissiveFactor=base.slice(0,3).map((v,i)=>Math.min(1,Math.max(old[i]||0,v*floor)));
  changed++;
 }
 if(!changed)return source;
 // Existing materials remain physically based, so the raised edges and metal
 // still respond to light when the normal environment map is available.
 // A small directional fill remains available even if it is not.
 if(!gltf.extensions?.KHR_lights_punctual&&gltf.scenes[gltf.scene??0]?.nodes){
  const lightDef=[{name:'Founder front fill',type:'directional',color:[1,.94,.83],intensity:1.05},
   {name:'Founder back fill',type:'directional',color:[.92,.96,1],intensity:.95}];
  gltf.extensions={...gltf.extensions,KHR_lights_punctual:{lights:lightDef}};
  gltf.extensionsUsed=[...new Set([...(gltf.extensionsUsed||[]),'KHR_lights_punctual'])];
  const nodes=gltf.scenes[gltf.scene??0].nodes;
  nodes.push(gltf.nodes.length);gltf.nodes.push({name:'Founder view light front',rotation:[.20,.12,0,.9724],extensions:{KHR_lights_punctual:{light:0}}});
  nodes.push(gltf.nodes.length);gltf.nodes.push({name:'Founder view light back',rotation:[0,.98,.199,0],extensions:{KHR_lights_punctual:{light:1}}});
 }
 const raw=new TextEncoder().encode(JSON.stringify(gltf)),padded=(raw.length+3)&~3,header=new Uint8Array(20),hv=new DataView(header.buffer),json=new Uint8Array(padded);
 hv.setUint32(0,GLB,true);hv.setUint32(4,2,true);hv.setUint32(8,20+padded+data.length-end,true);hv.setUint32(12,padded,true);hv.setUint32(16,JSON_CHUNK,true);json.fill(0x20);json.set(raw);
 return new Blob([header,json,data.subarray(end)],{type:'model/gltf-binary'});
}
export function mountFounderInline({host,db,claim,uid,alive}){
 if(!host?.isConnected||!alive()||!isFounderClaim(claim,uid))return ()=>{};let dead=false,url=null,model=null,timer=null;const ctrl=new AbortController();const active=()=>!dead&&host.isConnected&&alive();const stage=document.createElement('div'),status=document.createElement('p');stage.className='kp-inline-stage swiper-no-swiping kl-nr-inline-stage kl-founder-stage';stage.classList.add('swiper-no-swiping');status.className='kp-inline-status';status.setAttribute('role','status');status.textContent='Готовим твою именную карточку…';stage.append(status);host.replaceChildren(stage);
 const disposeModel=()=>{clearTimeout(timer);model?.removeAttribute('src');model?.remove();model=null;if(url){URL.revokeObjectURL(url);url=null;}};const stop=()=>{dead=true;ctrl.abort();disposeModel();stage.remove();};const fail=()=>{if(!active())return;disposeModel();status.textContent='Карточка сохранена. Не удалось загрузить 3D.';};
 (async()=>{try{const [blob]=await Promise.all([founderModel({db,claim,uid,alive:active}),import('../vendor/chest-model-viewer-v98/model-viewer.min.js')]);if(!active())return;await customElements.whenDefined('model-viewer');if(!active())return;const presentation=await founderPresentationModel(blob);if(!active())return;url=URL.createObjectURL(presentation);model=document.createElement('model-viewer');model.className='kp-inline-model kl-nr-inline-model';for(const [k,v] of [['camera-controls',''],['disable-pan',''],['interaction-prompt','none'],['environment-image','neutral'],['exposure','1.15'],['loading','eager'],['camera-orbit','0deg 90deg auto'],['alt','У истоков KunMusliman · '+founderNumber(claim.serial)]])model.setAttribute(k,v);stage.prepend(model);model.addEventListener('load',()=>{if(!active())return;clearTimeout(timer);stage.classList.add('kp-inline-ready');status.textContent='Вращай и приближай пальцами';},{once:true,signal:ctrl.signal});model.addEventListener('error',fail,{once:true,signal:ctrl.signal});model.src=url;timer=setTimeout(fail,25000);}catch(_){fail()}})();stage.addEventListener('click',e=>e.stopPropagation(),{signal:ctrl.signal});return stop;
}
