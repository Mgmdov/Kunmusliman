const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sw=fs.readFileSync('sw.js','utf8');
test('only the two current user-approved local azan recordings are precached',()=>{
 for(const id of ['1','6']){a.ok(fs.existsSync('azan/azan-'+id+'.m4a'));a.match(sw,new RegExp("'./azan/azan-"+id+"\\.m4a'"));}
 for(const id of ['2','3','4','5'])a.doesNotMatch(sw,new RegExp("'./azan/azan-"+id+"\\.m4a'"));
});
const part=vm.runInNewContext(sw.slice(sw.indexOf('async function cachedAzanRange('),sw.indexOf("self.addEventListener('fetch'"))+';cachedAzanRange',{Response});
for(const [range,start,end] of [['bytes=0-1',0,1],['bytes=3-',3,9],['bytes=-3',7,9],['bytes=0-999',0,9],['bytes=-999',0,9]])test('cached range '+range,async()=>{
 const r=await part(new Response('0123456789',{headers:{'Content-Type':'audio/mp4'}}),range);
 a.equal(r.status,206);a.equal(r.headers.get('Content-Range'),`bytes ${start}-${end}/10`);a.equal(await r.text(),'0123456789'.slice(start,end+1));
});
for(const range of ['bytes=10-','bytes=8-2','bytes=-0','bytes=0-1,4-5','bytes=','bytes=999999999999999999999-'])test('invalid range '+range,async()=>{
 const r=await part(new Response('0123456789'),range);a.equal(r.status,416);a.equal(r.headers.get('Content-Range'),'bytes */10');
});
