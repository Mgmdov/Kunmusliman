const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('chest selector has no preview or demo and genuine opening remains attached to real reward flow',()=>{
 const viewer=fs.readFileSync('js/modules/chest-model-viewer-v98.js','utf8'),chest=fs.readFileSync('js/modules/chest.js','utf8'),css=fs.readFileSync('css/chest-model-viewer-v98.css','utf8');
 assert.doesNotMatch(viewer,/Пробное открытие|kun-glb-demo|kun-glb-dialog|function preview\(/);
 assert.doesNotMatch(chest,/kunChestViewerSelector/);
 assert.doesNotMatch(css,/kun-glb-dialog|kun-glb-trigger|kun-glb-badge/);
 assert.match(viewer,/root\.kunChestViewerOpening=function/);
 assert.match(chest,/visualOptions\.receipt===true&&!reduceMotion\)\{window\.kunChestViewerOpening/);
 assert.match(chest,/window\.kunChestViewerOpening\?\.\(overlay,type\)/);
});
test('translation and transliteration can be hidden independently and preferences survive render',()=>{
 const store=new Map(),callbacks={},c={document:{getElementById:id=>['toggleRuTranslation','toggleRuTranslit'].includes(id)?{addEventListener:(_,fn)=>callbacks[id]=fn}:null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v))},addEventListener(){},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},console};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('js/modules/azkar.js','utf8'),c);const v=s=>vm.runInContext(s,c),markup=()=>v("azkarTextMarkup(MORNING_AZKAR_FULL[0],x=>x)");
 assert.match(markup(),/az95-translation/);assert.match(markup(),/az95-translit/);
 callbacks.toggleRuTranslation();assert.doesNotMatch(markup(),/az95-translation/);assert.match(markup(),/az95-translit/);
 callbacks.toggleRuTranslit();assert.doesNotMatch(markup(),/az95-translation|az95-translit/);
 callbacks.toggleRuTranslation();assert.match(markup(),/az95-translation/);assert.doesNotMatch(markup(),/az95-translit/);
 assert.equal(store.get('kun.azkar.showTranslation'),'true');assert.equal(store.get('kun.azkar.showTranslit'),'false');
 const page=fs.readFileSync('index.html','utf8');assert.match(page,/id="toggleRuTranslation"/);
});
test('repeat and navigation are in viewport-fixed dock, independent of slide height, with reserved space',()=>{
 const az=fs.readFileSync('js/modules/azkar.js','utf8'),css=fs.readFileSync('css/azkar-quiz-v95.css','utf8');
 assert.match(az,/az97-fixed-dock[^]*?az95-counter[^]*?az95-actions/);
 assert.match(css,/\.az97-fixed-dock\{[^}]*position:fixed[^}]*bottom:/);
 assert.match(css,/\.az97-fixed-dock \.az95-count-button\{[^}]*width:/);
 assert.match(css,/\.az95-shell\{[^}]*padding-bottom:.*!important/);
 assert.match(css,/#module-azkar\.active\{animation:none!important\}/);
 assert.match(css,/az97-reader-sheet\{transform:none!important;filter:none!important;backdrop-filter:none!important/);
});
