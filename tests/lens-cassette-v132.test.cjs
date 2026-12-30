'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const q=fs.readFileSync('js/modules/quran-reader.js','utf8'),deck=fs.readFileSync('js/modules/quran-cassette-deck.js','utf8'),css=fs.readFileSync('css/quran-cassette-deck.css','utf8');
test('lens placement stays precisely above a finger at every edge while the sampled line is independent',()=>{
 const src=q.slice(q.indexOf('function medinaLensGeometry('),q.indexOf('// Sample one rendered line earlier'));
 const f=vm.runInNewContext(src+';medinaLensGeometry');
 for(const w of [360,393,430])for(const x of [0,1,25,w/2,w-25,w-1,w])for(const y of [0,1,75,300,639,852]){
  const source={left:13,top:45},z=1.8,size=174,outer=176,sample=Math.max(45,y-46),g=f(source,x,y,size,z,outer,sample);
  a.equal(g.left+outer/2,x);a.equal(g.top+outer,y-22);a.ok(Math.abs(g.tx+(x-source.left)*z-size/2)<1e-8);a.ok(Math.abs(g.ty+(sample-source.top)*z-size/2)<1e-8);
 }
});
test('lens samples real previous rendered row spacing, bounds sample only',()=>{
 const src=q.slice(q.indexOf('function medinaLensSampleY('),q.indexOf('function medinaLensSource('));
 const f=vm.runInNewContext(src+';medinaLensSampleY',{getComputedStyle:()=>({lineHeight:'40px'})});
 const rows=[100,146,192,238].map(top=>({getBoundingClientRect:()=>({top,height:46,bottom:top+46})}));
 const s={offsetHeight:200,querySelectorAll:()=>rows},r={top:100,bottom:300,height:200};
 a.equal(f(s,r,169,true),123);a.equal(f(s,r,215,true),169);a.equal(f(s,r,100,true),100);
 a.equal(f(s,r,200,false),160);a.equal(f(s,r,101,false),100);
});
test('lens settings switch gates both pointer activation and delayed display',()=>{
 a.match(q,/toggleRow\('Лупа','medinaLens',true,'set-lens'\)/);
 a.match(q,/function beginMedinaLens\(state,e\)\{\s*if\(!setting\('medinaLens',true\)/);
 a.match(q,/if\(!setting\('medinaLens',true\)\|\|medinaState!==state/);
 a.match(q,/var enabled=!setting\('medinaLens',true\);putSetting\('medinaLens',enabled\)/);
});
test('engraved lights use true selected volume and cassette sticker uses only reciter name',()=>{
 const paint=deck.slice(deck.indexOf('function paintVolume('),deck.indexOf('function commitVolume('));
 const marks=Array.from({length:17},()=>({lit:false,classList:{toggle(_,v){this.owner.lit=v}}}));marks.forEach(m=>m.classList.owner=m);
 const range={value:'',setAttribute(){}},dial={style:{setProperty(){}}},label={textContent:''};
 const fn=vm.runInNewContext(paint+';paintVolume',{q:k=>({'#qdVolume':range,'.qd-photo-dial':dial,'.qd-volume-percent':label})[k],all:()=>marks});
 for(const [v,n] of [[0,0],[.5,9],[.9,15],[1,17],[.4,7],[0,0]]){fn(v);a.equal(marks.filter(x=>x.lit).length,n);a.equal(label.textContent,Math.round(v*100)+'%');}
 a.match(deck,/qd-photo-reciter-label.*esc\(rec\(id\)\?\.name\|\|smallName\(id\)\)/);
 a.match(deck,/label.textContent=rec\(loaded\)\?\.name\|\|''/);
 a.doesNotMatch(css,/qd-photo-dial::before\{[^}]*conic-gradient/);
 a.match(css,/\.qd-photo-volume-marks path\.lit\{opacity:1\}/);
});
