'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
test('front and back rectify perspective, exclude dark photographed top-right background, and keep face content',async()=>{
 const {rectifyNrFace,faceFields}=await import('../js/modules/limited-nur-v101.mjs');const w=1024,h=1536,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4; data[i]=y<34+(x-86)*37/879?15:220;data[i+1]=160;data[i+2]=120;data[i+3]=255;}
 const painted={getContext:()=>({getImageData:()=>({data})})};
 for(const side of ['front','back']){
  let pixels;const c={width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:out=>pixels=out.data})};
  rectifyNrFace(c,side,painted);a.equal(c.width,768);a.equal(c.height,1216);
  a.ok(pixels[(767)*4]>190,'top-right is the gold face, not the dark background');
  a.equal(pixels[(600*768+380)*4],220);a.ok(faceFields(side,1).every(x=>x.text==='01 / 10'||x.text==='NR-001'));
 }
 const css=fs.readFileSync('css/limited-collection-v100.css','utf8');
 a.match(css,/\.kl-nr-owned-card\{[^}]*background:transparent!important;box-shadow:none!important/);
});
