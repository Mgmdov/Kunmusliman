'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('js/modules/v47-features.js','utf8');
function fixture(){
 const cards=[{id:'uhud',name:'Битва при Ухуде',rarity:'epic',emoji:'🏹'},{id:'rahman',name:'Ар-Рахман',rarity:'rare'},{id:'p24',name:'Печать',rarity:'mythic',secret:true},{id:'closed',name:'Закрытый тест',rarity:'legendary'},{id:'evil',name:'Неверный путь',rarity:'common'}];
 const storage={'kun_widgets_v1':JSON.stringify({next:false,coll:true,cards:['uhud','rahman','p24','closed']}),'kun_home_hide_v1':'{"mig":2}'};
 const host={innerHTML:'',addEventListener(){},querySelector(){return null;},insertAdjacentHTML(pos,html){this.innerHTML=html;}};
 const document={body:{classList:{toggle(){},remove(){}}},documentElement:{style:{removeProperty(){}}},getElementById:id=>id==='v47Widgets'?host:null,querySelector:()=>({}),addEventListener(){},readyState:'loading'};
 let owned=new Set(['uhud','rahman','p24']);
 const window={userData:{unlockedCards:[...owned]},KUN_COLLECTION_ILLUSTRATIONS:{uhud:'visible/uhud.webp',rahman:'visible/rahman.webp',closed:'visible/closed.webp',p24:'visible/p24.webp',evil:'https://invalid.test/x'},kunSecretArt:{isSecret:id=>id==='p24'},addEventListener(){}};
 vm.runInNewContext(source,{window,document,localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},getAllCollectionCards:()=>cards,collectionOwnedCardIds:()=>owned,nextPrayerAt:()=>null});
 return {window,host,storage,setOwned:ids=>{owned=new Set(ids);window.userData={unlockedCards:ids}}};
}
test('home widget shows only three owned cards with real local art and separate protected secret holder',()=>{
 const f=fixture();f.window.renderV47Widgets();const html=f.host.innerHTML;
 a.match(html,/v47-cabinet/);a.match(html,/images\/collection-illustrations\/visible\/uhud\.webp/);a.match(html,/images\/collection-illustrations\/visible\/rahman\.webp/);a.match(html,/chest-card-art[^>]+data-card="p24"/);a.doesNotMatch(html,/visible\/p24|closed\.webp|Закрытый тест|invalid\.test/);a.match(html,/Битва при Ухуде/);a.match(html,/Ар-Рахман/);
});
test('lost ownership removes selected card and invalid image paths are not used; no duplicate cards',()=>{
 const f=fixture();f.setOwned(['evil']);f.storage.kun_widgets_v1=JSON.stringify({next:false,coll:true,cards:['evil','evil','p24']});f.window.renderV47Widgets();const html=f.host.innerHTML;
 a.equal((html.match(/data-widget-card="evil"/g)||[]).length,1);a.doesNotMatch(html,/invalid\.test|data-card="p24"|Печать/);
});
