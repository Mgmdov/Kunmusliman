'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),a=require('node:assert/strict');
function load(){
  const requested=[];const window={document:{},renderChestCardSmall:(card,owned,opts)=>{requested.push({card,owned,opts});return '<button type="button" data-card-motion-id="'+card.id+'">face</button>'}};
  vm.runInNewContext(fs.readFileSync('js/modules/collection-carousel-v100.js','utf8'),{window});
  return {api:window.kunCollectionCarousel,viewer:window.kunCollection3D,requested};
}
test('carousel requests original artwork only for owned cards and uses an anonymous locked face',()=>{
  const {api,requested}=load();
  const locked=api.makeSlide({id:'secret-fixture',name:'secret name',rarity:'legendary',secret:true},7,false);
  a.doesNotMatch(locked,/secret-fixture|secret name/);a.match(locked,/Закрытая карточка/);a.equal(requested.length,0);
  const c={id:'owned-fixture',name:'original name',rarity:'rare',story:'preserved'};
  const owned=api.makeSlide(c,8,true);
  a.match(owned,/data-kc-index="8"/);a.match(owned,/data-card-motion-id="owned-fixture"/);a.equal(requested.length,1);a.equal(requested[0].card.story,'preserved');a.equal(requested[0].owned,true);a.equal(requested[0].opts.carousel,true);
});
test('carousel does not cap long collections and keeps a selected id when refreshing a category',()=>{
  const {api}=load();const cards=Array.from({length:511},(_,i)=>({id:'id'+i}));
  a.equal(api.indexFor(cards,'id510'),510);a.equal(api.indexFor(cards,'missing'),0);a.equal(api.indexFor([],'id0'),0);
  a.equal(api.clampIndex(510,511),510);a.equal(api.clampIndex(1000,511),510);a.equal(api.clampIndex(-1,511),0);a.equal(api.clampIndex(10,0),0);
});
test('free 3D drag rotates beyond the old tilt limit and increases edge thickness by rarity',()=>{
  const {viewer}=load();
  const angles=viewer.dragAngles({rx:0,ry:0},500,35);a.ok(Math.abs(angles.ry)>180);a.ok(angles.rx<0);
  a.ok(viewer.depthFor('mythic')>viewer.depthFor('legendary'));a.ok(viewer.depthFor('legendary')>viewer.depthFor('epic'));a.ok(viewer.depthFor('epic')>viewer.depthFor('rare'));a.ok(viewer.depthFor('rare')>viewer.depthFor('common'));
  a.equal(viewer.depthFor('bogus'),viewer.depthFor('common'));
});
test('production renderer delegates to carousel and retains explicit original ownership/secret checks',()=>{
  const src=fs.readFileSync('js/modules/collection.js','utf8'),chest=fs.readFileSync('js/modules/chest.js','utf8');
  a.match(src,/kunCollectionCarousel\?\.mount\(grid,cards,unlocked/);a.match(src,/!isSecretCard\(card\) \|\| unlocked\.has\(card\.id\)/);
  a.match(chest,/!collectionOwnedCardIds\(\)\.has\(cardId\)/);a.match(chest,/kunCollection3DMount\?\.\(overlay,card,visualOptions\)/);
  a.match(chest,/!visualOptions\.reward/);
});
