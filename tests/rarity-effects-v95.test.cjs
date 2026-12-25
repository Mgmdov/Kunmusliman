const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=()=>fs.readFileSync('js/modules/rarity-effects-v95.js','utf8');
test('five ordered presentation tiers have distinct material and effects, without touching balances',()=>{
 const context={window:{document:{currentScript:{src:'https://example.test/js/modules/rarity-effects-v95.js?rev=95'},addEventListener(){}},addEventListener(){}},URL};
 vm.runInNewContext(source(),context);
 const api=context.window.kunRarityEffectPolicy;
 const tiers=['common','rare','epic','legendary','mythic'].map(api);
 assert.equal(new Set(tiers.map(x=>x.edge)).size,5);
 assert.ok(tiers.every((v,i)=>i===0||v.strength>tiers[i-1].strength));
 assert.equal(api('invalid'),tiers[0]);assert.deepEqual([...tiers[4].particles],['embers','glitter']); // subtle embers and gold particles on new receipt
 assert.doesNotMatch(source(),/rollChestCard|saveData|awardStars|totalStars|unlockCardIfNotHave/);
});
test('visual hooks follow existing committed chest receipt, only owned detail, and preserve one intact mythic receipt',()=>{
 const chest=fs.readFileSync('js/modules/chest.js','utf8'),mythic=fs.readFileSync('js/modules/mythic-motion.js','utf8');
 const open=chest.slice(chest.indexOf('window.openChestOfType ='),chest.indexOf('function runChestOpeningMotion'));
 assert.ok(open.indexOf('window.saveData()')<open.indexOf('showChestOpening(card, type'));
 assert.match(open,/kunRarityMount\?\.\(overlay,card,\{receipt:visualOptions\.receipt===true\}\)/);
 const detail=chest.slice(chest.indexOf('window.showChestCardDetail ='),chest.indexOf('window.showChestCardLocked ='));
 assert.ok(detail.indexOf('collectionOwnedCardIds().has(cardId)')<detail.indexOf('kunRarityMount?.'));
 assert.match(mythic,/kunRarityMount\?\.\(overlay,card,\{mythic:true,receipt:options\.receipt===true\}\)/);
 assert.doesNotMatch(source(),/kr95-toggle|Эффекты карточки|aria-pressed/);
 assert.match(open,/km-mythic-receipt/);
 assert.doesNotMatch(open,/kunMythicRecentGesture|soundGesture/);
 assert.match(chest,/kunRarityStop\?\.\(overlay\)/);
});
