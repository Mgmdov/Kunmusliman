const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const src=fs.readFileSync('js/modules/card-renderer-v98.js','utf8');
test('owned-only card renderer accepts mythic and existing secret policy, denies closed and ordinary cards',()=>{
 const owns=new Set(['ordinary','mythic','fixture-secret','ee_fixture','p24','prophet_story']);const window={document:{currentScript:{src:'https://example.test/js/modules/card-renderer-v98.js'}}};vm.runInNewContext(src,{window,collectionOwnedCardIds:()=>owns});const ok=window.kunCardRendererEligible;
 assert.equal(ok({id:'ordinary',rarity:'legendary'}),false);assert.equal(ok({id:'mythic',rarity:'mythic'}),true);assert.equal(ok({id:'fixture-secret',secret:true,rarity:'rare'}),true);assert.equal(ok({id:'ee_fixture',rarity:'epic'}),true);assert.equal(ok({id:'p24',rarity:'mythic'}),true);assert.equal(ok({id:'prophet_story',rarity:'legendary'}),true);assert.equal(ok({id:'unowned',rarity:'mythic'}),false);owns.delete('fixture-secret');assert.equal(ok({id:'fixture-secret',secret:true}),false);assert.equal(ok(null),false);
});
test('view consumes existing DOM artwork, no reward operations, no hidden asset map, no audio',()=>{
 assert.match(src,/querySelector\('img\.collection-illustration, img'\)/);assert.match(src,/holder\.querySelector\('svg'\)/);assert.match(src,/if\(!eligible\(card\)/);assert.match(src,/import\(new URL\('\.\.\/vendor\/card-renderer-v98\/engine\.mjs\?rev=98'/);assert.match(src,/s\.engine\?\.dispose\(\)/);assert.match(src,/dataset\.kunHaptic='selection'/);assert.doesNotMatch(src,/\bfetch\s*\(|new\s+Audio\s*\(|saveUserData\s*\(|awardStars\s*\(|rollChestCard\s*\(|addRewardToHistory\s*\(|KUN_COLLECTION_ILLUSTRATIONS/);
});
