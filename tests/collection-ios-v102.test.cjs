const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('js/modules/collection.js','utf8'),cats=fs.readFileSync('js/modules/collection-cats.js','utf8');
test('collection retains four ownership filters in compact iOS order and live progress IDs',()=>{
 const section=html.split('id="module-collection"')[1].split('id="module-quiz"')[0];
 assert.deepEqual([...section.matchAll(/data-ownership="([^"]+)"/g)].map(m=>m[1]),['all','open','closed','limited']);
 for(const id of ['collectionProgressCount','collectionProgressHint','collectionProgressPercent','collectionProgressRing','collectionOpenCount','collectionClosedCount','premiumCollectionSort','collectionGrid','refreshCollectionBtn','collectionLayoutGallery','collectionLayoutAlbum']) assert.ok(section.includes('id="'+id+'"'),id);
});
test('album is an alternate visual branch preserving existing filtering, ownership and secret guards',()=>{
 assert.match(js,/window\.kunCollectionLayout !== 'album' && window\.kunCollectionCarousel\?\.mount/);
 assert.match(js,/window\.kunCollectionCarousel\?\.destroy\(grid\);\s*grid\.classList\.add\('collection-album-mode'\)/);
 assert.match(js,/if \(!owned\) return/);assert.match(js,/isSecretCard\(card\) \|\| unlocked\.has\(card\.id\)/);
 assert.match(js,/window\._collectionLimit/);
});
test('category picker is a native sheet with explicit close, search and original sort control',()=>{
 assert.match(cats,/showModal\(\)/);assert.match(cats,/close\(\)/);assert.match(cats,/collectionCategorySearch/);
 assert.match(cats,/sheet\.append\(sort\)/);assert.match(cats,/collectionCategorySheet/);
});
test('album opens only account-owned cards using existing 3D detail, not receipt effects',()=>{
 assert.match(js,/renderChestCardSmall\(visual, true, \{carousel:true\}\)/);
 assert.match(js,/collectionOwnedCardIds\(\)\.has\(id\)\)return;[\s\S]*?showChestCardDetail\?\.\(id,\{source,collectionCarousel:true\}\)/);
});
