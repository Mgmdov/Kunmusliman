/* One rigid, rounded card mesh. All textures are provided by the confirmed
   owner's protected artwork; no public asset, remote mesh or serial mutation. */
const W=.62,H=W*1.59,D=.032,R=.050,B=.006;
const align=n=>(n+3)&~3;
function rounded(w,h,r){const out=[];for(const [cx,cy,a] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,Math.PI/2],[-w/2+r,-h/2+r,Math.PI],[w/2-r,-h/2+r,3*Math.PI/2]])for(let k=0;k<=7;k++){const t=a+Math.PI/2*k/7;out.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}return out}
const ring=(p,z)=>p.map(([x,y])=>[x,y,z]);
function normal(a,b,c){const u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l)}
export function buildNrRigidModel({front,back,edge}){
 const images=[front,back,edge];if(images.some(b=>!(b instanceof Uint8Array)||!b.length||b.length>4_000_000))throw Error('invalid-texture');
 const mesh=[0,1,2,3].map(()=>({p:[],n:[],uv:[]}));
 function triangle(m,points,uv,n=normal(...points)){const o=mesh[m];for(let i=0;i<3;i++){o.p.push(...points[i]);o.n.push(...n);o.uv.push(...uv[i])}}
 const iw=W-2*B,ih=H-2*B,inner=rounded(iw,ih,R-B),outer=rounded(W,H,R),f=ring(inner,D/2),fm=ring(outer,D/2-B),bm=ring(outer,-D/2+B),b=ring(inner,-D/2);
 const tex=(p,rev=false)=>[(rev?-p[0]:p[0])/iw+.5,.5-p[1]/ih];
 for(let i=0;i<f.length;i++){const j=(i+1)%f.length,cf=[0,0,D/2],cb=[0,0,-D/2];triangle(0,[cf,f[i],f[j]],[tex(cf),tex(f[i]),tex(f[j])],[0,0,1]);triangle(1,[cb,b[j],b[i]],[tex(cb,true),tex(b[j],true),tex(b[i],true)],[0,0,-1]);}
 function rim(a,b,main){for(let i=0;i<a.length;i++){const j=(i+1)%a.length,p=a[i],q=b[i],r=b[j],s=a[j],side=main&&Math.abs(a[j][1]-a[i][1])>H*.45?3:2,uv=x=>side===3?[.5+x[1]/H,(D/2-x[2])/D]:[0,0],n=normal(p,q,r);triangle(side,[p,q,r],[uv(p),uv(q),uv(r)],n);triangle(side,[p,r,s],[uv(p),uv(r),uv(s)],n)}}
 rim(f,fm,false);rim(fm,bm,true);rim(bm,b,false);
 const chunks=[],views=[],accessors=[],primitives=[];let offset=0;
 function put(u,target){const padding=align(offset)-offset;if(padding){chunks.push(new Uint8Array(padding));offset+=padding}const start=offset;chunks.push(u);offset+=u.byteLength;const v={buffer:0,byteOffset:start,byteLength:u.byteLength};if(target)v.target=target;views.push(v);return views.length-1}
 function floats(list,n,type,bounds=false){const f=new Float32Array(list),view=put(new Uint8Array(f.buffer),34962),acc={bufferView:view,componentType:5126,count:list.length/n,type};if(bounds){acc.min=Array(n).fill(Infinity);acc.max=Array(n).fill(-Infinity);for(let i=0;i<list.length;i++){const j=i%n;acc.min[j]=Math.min(acc.min[j],list[i]);acc.max[j]=Math.max(acc.max[j],list[i]);}}accessors.push(acc);return accessors.length-1;}
 for(let m=0;m<mesh.length;m++){const a=mesh[m];if(a.p.length)primitives.push({material:m,attributes:{POSITION:floats(a.p,3,'VEC3',true),NORMAL:floats(a.n,3,'VEC3'),TEXCOORD_0:floats(a.uv,2,'VEC2')}})}
 const imgViews=images.map(u=>({bufferView:put(u),mimeType:'image/jpeg'}));const endPad=align(offset)-offset;if(endPad){chunks.push(new Uint8Array(endPad));offset+=endPad}
 const mats=[{name:'NR front',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:.06,roughnessFactor:.72}},{name:'NR back',pbrMetallicRoughness:{baseColorTexture:{index:1},metallicFactor:.06,roughnessFactor:.72}},{name:'NR chamfer',pbrMetallicRoughness:{baseColorFactor:[.76,.44,.25,1],metallicFactor:.64,roughnessFactor:.36}},{name:'NR side engraving',pbrMetallicRoughness:{baseColorTexture:{index:2},metallicFactor:.12,roughnessFactor:.65}}];
 const json={asset:{version:'2.0',generator:'Kun Musliman rigid NR'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Rigid card',mesh:0}],meshes:[{primitives}],materials:mats,images:imgViews,textures:imgViews.map((_,source)=>({source,sampler:0})),samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],buffers:[{byteLength:offset}],bufferViews:views,accessors};
 const raw=new TextEncoder().encode(JSON.stringify(json)),j=new Uint8Array(align(raw.length));j.fill(32);j.set(raw);const header=new ArrayBuffer(20),h=new DataView(header);h.setUint32(0,0x46546c67,true);h.setUint32(4,2,true);h.setUint32(8,20+j.length+8+offset,true);h.setUint32(12,j.length,true);h.setUint32(16,0x4e4f534a,true);const bin=new ArrayBuffer(8),v=new DataView(bin);v.setUint32(0,offset,true);v.setUint32(4,0x004e4942,true);return new Blob([header,j,bin,...chunks],{type:'model/gltf-binary'});
}
