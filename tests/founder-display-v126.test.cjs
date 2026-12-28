const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const glb=(j,b)=>{const a=Buffer.from(JSON.stringify(j)),pad=Buffer.alloc((4-a.length%4)%4,0x20),bin=Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]),json=Buffer.concat([a,pad]),header=Buffer.alloc(20),bh=Buffer.alloc(8);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+8+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,json,bh,bin]);}
const decode=b=>{const d=Buffer.from(b),n=d.readUInt32LE(12);return{doc:JSON.parse(d.subarray(20,20+n)),bin:d.subarray(20+n+8)}};
test('founder render-only lighting preserves binary geometry textures, source hash and emissive sun',async()=>{
 const {founderPresentationModel}=await import('../js/modules/founder-inline-v117.mjs');
 const originalDoc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Private numeral geometry',mesh:0}],meshes:[{primitives:[{material:0}]}],buffers:[{byteLength:4}],materials:[
 {name:'Emerald',pbrMetallicRoughness:{baseColorFactor:[.004,.072,.037,1],metallicFactor:.28}},
 {name:'Gold',pbrMetallicRoughness:{baseColorFactor:[.97,.56,.17,1],metallicFactor:.945}},
 {name:'Letters',pbrMetallicRoughness:{baseColorFactor:[1,.66,.245,1]}},
 {name:'Citrine',emissiveTexture:{index:1},emissiveFactor:[1,1,1],extensions:{KHR_materials_emissive_strength:{emissiveStrength:2.45}}}
 ],extensionsUsed:['KHR_materials_emissive_strength']};
 const bytes=glb(originalDoc,Buffer.from([1,2,3,4])),blob=new Blob([bytes],{type:'model/gltf-binary'}),render=await founderPresentationModel(blob),result=decode(await render.arrayBuffer());
 assert.deepEqual(result.bin,Buffer.from([1,2,3,4]));assert.deepEqual(decode(await blob.arrayBuffer()).doc,originalDoc);assert.deepEqual(result.doc.meshes,originalDoc.meshes);assert.deepEqual(result.doc.nodes[0],originalDoc.nodes[0]);
 assert.deepEqual(result.doc.materials[3],originalDoc.materials[3]);assert.equal(result.doc.materials[1].pbrMetallicRoughness.metallicFactor,.945);
 assert.ok(result.doc.materials[0].emissiveFactor[1]>.04);assert.ok(result.doc.materials[1].emissiveFactor[0]>.25);assert.ok(result.doc.materials[2].emissiveFactor[0]>.4);assert.equal(result.doc.extensions.KHR_lights_punctual.lights.length,2);
 assert.equal(await founderPresentationModel(new Blob(['bad'])).then(b=>b.text()),'bad');
});
test('private original is validated before any derived rendering, only owner scope loaded, no new grant',()=>{
 const js=fs.readFileSync('js/modules/founder-inline-v117.mjs','utf8'),collection=fs.readFileSync('js/modules/limited-collection-v100.mjs','utf8'),css=fs.readFileSync('css/limited-collection-v100.css','utf8');
 assert.match(js,/await digest\(model\)!==claim.modelSha256/);assert.match(js,/const \[blob\]=await Promise.all\(\[founderModel/);assert.match(js,/await founderPresentationModel\(blob\);if\(!active\(\)\)return;url=URL.createObjectURL\(presentation\)/);
 assert.match(collection,/founder-inline-v117\.mjs\?rev=131/);assert.match(collection,/kl-founder-owned-card/);assert.match(css,/\.kl-founder-owned-card[\s\S]*?background:transparent!important/);
 assert.doesNotMatch(js,/\.doc\([^\n]*\)\.(set|update|delete)\(/);assert.match(js,/URL\.revokeObjectURL/);
});
