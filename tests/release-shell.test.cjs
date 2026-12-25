const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
test('every local stylesheet/script uses the same new release revision and is a required precache asset',()=>{
 const refs=[...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+?\.(?:js|css)(?:\?[^"]*)?)"/g)].map(m=>m[1]);
 assert.ok(refs.length>80);
 const core=sw.slice(sw.indexOf('const coreFiles = ['),sw.indexOf('await cache.addAll'));
 for(const ref of refs){
  assert.match(ref,/[?&]rev=96(?:&|$)/,ref);
  assert.ok(core.includes("'./"+ref+"'"),'missing core '+ref);
  assert.ok(fs.existsSync(ref.split('?')[0]),ref);
 }
 assert.match(html,/<meta name="kun-release" content="96">/);
 assert.match(sw,/kunmusliman-v96-atomic/);
});
test('new shell is not activated until full precache and matching revision; navigation only overwrites matching index shell',()=>{
 assert.match(sw,/await cache\.addAll[\s\S]*?shell\.text\(\)[\s\S]*?kun-release[\s\S]*?skipWaiting/);
 assert.match(sw,/fetch\(request, \{cache:'no-store'\}\)/);
 assert.match(sw,/isIndex[\s\S]*?content="96"/);
});
