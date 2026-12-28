'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),a=require('node:assert/strict'),{test}=require('node:test');
const src=fs.readFileSync('js/modules/quran-reader.js','utf8'),base='js/vendor/madina-lib/assets/db/v2/Madina-1405H/';
const manifest=JSON.parse(fs.readFileSync(base+'manifest.json'));
const pages=new Map();
for(let j=0;j<30;j++){
 const shard=JSON.parse(fs.readFileSync(base+'juz-'+String(j+1).padStart(2,'0')+'.json'));
 for(const [si,idx,p] of shard.d){if(idx<2)continue;if(!pages.has(p))pages.set(p,[]);pages.get(p).push([si+1,idx-1,j+1]);}
}
test('read-only loader matches every original local page verse identifier, with no synthesized Quran text or progress',async()=>{
 const source=src.slice(src.indexOf('var S=['),src.indexOf('// Стартовые страницы сур'))+'\n'+src.slice(src.indexOf('var QR_PAGE_ENDS='),src.indexOf('function extraEdition'))+'\n'+src.slice(src.indexOf('var localMedinaManifest=null'),src.indexOf('function ensureTranslation'));
 const touched=[],scope={fetch:async file=>{touched.push(file);return {ok:true,json:async()=>JSON.parse(fs.readFileSync(file))}},navigator:{onLine:false},mem:{},lsGet:()=>null,getPage:()=>{throw Error('offline loader unexpectedly requested online metadata')}};
 vm.runInNewContext(source,scope);
 const ids=[];
 for(let p=1;p<=604;p++){
  const m=await scope.getReaderPage(p);a.equal(m.page,p);a.equal(m.localReadOnly,true);a.equal(m.hasTr,false);
  const items=JSON.parse(JSON.stringify(m.ayahs));a.deepEqual(items.map(x=>[x.s,x.a,x.j]),pages.get(p));
  a.ok(items.every(x=>x.t===''&&x.ru===''));ids.push(...items.map(x=>x.n));
 }
 a.equal(ids.length,6236);a.deepEqual(ids,Array.from({length:6236},(_,i)=>i+1));a.equal(new Set(touched).size,31);a.equal(touched.length,31);
});
test('offline display cannot mutate progress, submit protected rewards, cache an online page model, or start recitation',()=>{
 const mark=src.slice(src.indexOf('function markRead('),src.indexOf('// ---------- события ----------'));
 a.match(mark,/if\(st\.data\?\.localReadOnly&&p===st\.data\.page\)[^\n]*return;/);
 a.ok(mark.indexOf('localReadOnly')<mark.indexOf('managedReader.readPage'));
 a.ok(mark.indexOf('localReadOnly')<mark.indexOf("lsSet('qr_readpages'"));
 a.match(src,/if\(!m\.localReadOnly\)saveLast\(m,f\)/);
 a.match(src,/if\(st\.data\?\.localReadOnly\)\{b\.innerHTML='[^']*disabled/);
 a.match(src,/if\(!st\.data\|\|st\.data\.localReadOnly\|\|sleepDue\(\)\)return/);
 a.match(src,/if\(m\.localReadOnly\)return Promise\.reject/);
 const local=src.slice(src.indexOf('var localMedinaManifest=null'),src.indexOf('function ensureTranslation'));
 a.doesNotMatch(local,/cacheSave\(|lsSet\(|awardStars|advanceKhatmPages|readPage\(/);
});
