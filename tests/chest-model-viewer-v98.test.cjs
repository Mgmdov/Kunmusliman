const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
const {paletteFor,MATERIALS}=require('../js/modules/chest-model-viewer-v98');
test('real local GLB has grouped body, hinged lid and original 108-degree opening clip',()=>{
 const b=fs.readFileSync('images/emerald/treasure-chest-v98.glb');assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);
 const size=b.readUInt32LE(12);const doc=JSON.parse(b.toString('utf8',20,20+size));assert.equal(doc.meshes.length,2);assert.equal(doc.nodes.length,3);assert.equal(doc.animations.length,1);const a=doc.animations[0];assert.equal(a.name,'OpenLid');assert.equal(a.channels[0].target.path,'rotation');const n=doc.nodes[a.channels[0].target.node];assert.match(n.name,/hinge/);assert.equal(n.children.length,1);assert.equal(doc.meshes.reduce((sum,m)=>sum+m.primitives.length,0),13);
 const out=doc.accessors[a.samplers[0].output],view=doc.bufferViews[out.bufferView],offset=20+size+8+(view.byteOffset||0)+(out.byteOffset||0);assert.ok(Math.abs(b.readFloatLE(offset+12)-1)<1e-5);const w=b.readFloatLE(offset+(out.count-1)*16+12);assert.ok(Math.abs(2*Math.acos(w)*180/Math.PI-108)<.1);
 assert.deepEqual(new Set(doc.materials.map(m=>m.name)),new Set(Object.keys(MATERIALS)));
});
test('all five visual materials differ, invalid type never accepted, model is one local asset',()=>{
 const ps=['wooden','silver','gold','emerald','sapphire'].map(x=>paletteFor(x));assert.equal(new Set(ps.map(x=>JSON.stringify(x.jade))).size,5);assert.equal(ps[0].bodyMetal,0);assert.equal(paletteFor('fake'),null);
 for(const p of ps)for(const val of Object.values(p)){if(Array.isArray(val))assert.ok(val.every(x=>Number.isFinite(x)&&x>=0&&x<=1));}
 const source=fs.readFileSync('js/modules/chest-model-viewer-v98.js','utf8');
 assert.match(source,/treasure-chest-v98\.glb\?rev=98/);assert.match(source,/model-viewer\.min\.js\?rev=98/);assert.doesNotMatch(source,/saveData|awardStars|Math\.random|rollChestCard|localStorage|userData|firebase/);
 assert.match(source,/!s\.stage\.classList\.contains\('chest-stage-shaking'\)/);
 assert.match(source,/425/);
});
