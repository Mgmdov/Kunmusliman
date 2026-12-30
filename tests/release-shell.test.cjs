const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
test('every local stylesheet/script uses the same new release revision and is a required precache asset',()=>{
 const refs=[...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+?\.(?:mjs|js|css)(?:\?[^"]*)?)"/g)].map(m=>m[1]);
 assert.ok(refs.length>80);
 const core=sw.slice(sw.indexOf('const coreFiles = ['),sw.indexOf('await cache.addAll'));
 for(const ref of refs){
  assert.match(ref,/[?&]rev=132(?:&|$)/,ref);
  assert.ok(core.includes("'./"+ref+"'"),'missing core '+ref);
  assert.ok(fs.existsSync(ref.split('?')[0]),ref);
 }
 assert.match(html,/<meta name="kun-release" content="132">/);
 assert.match(sw,/kunmusliman-v132-atomic/);
});
test('new shell is not activated until full precache and matching revision; navigation only overwrites matching index shell',()=>{
 assert.match(sw,/await cache\.addAll[\s\S]*?shell\.text\(\)[\s\S]*?kun-release[\s\S]*?skipWaiting/);
 assert.match(sw,/fetch\(request, \{cache:'no-store'\}\)/);
 assert.match(sw,/isIndex[\s\S]*?content="132"/);
});

test('new heavy visual engines load only when needed, but haptics entry and core modules are present offline',()=>{for(const f of ['js/vendor/chest-model-viewer-v98/model-viewer.min.js','images/emerald/treasure-chest-v98.glb','js/vendor/card-renderer-v98/engine.mjs','js/vendor/rive-v98/rive.js','js/vendor/rive-v98/rive.wasm','js/vendor/rive-v98/rive_fallback.wasm','js/vendor/rive-v98/emerald-halo.riv']){assert.ok(fs.existsSync(f),f);assert.ok(!sw.includes(f),f+' must use normal on-demand cache');}assert.match(sw,/web-haptics-v98\/index.mjs/);});

test('visible version labels match the released shell revision',()=>{
 const version=html.match(/<meta name="kun-release" content="(\d+)">/)?.[1];
 const labels=[...html.matchAll(/Kunmusliman v(\d+)/gi)].map(m=>m[1]);
 assert.equal(version,'132');
 assert.equal(labels.length,2);
 assert.ok(labels.every(v=>v===version),'visible label must equal published revision');
});
