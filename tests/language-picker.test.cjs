const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../js/modules/i18n.js'),'utf8');
function open(first,lang='ru'){
 const events=[],values=new Map();
 let picker,click,key;
 const ctx=vm.createContext({lang, tr:s=>s, LANGS:['ru','en','ar','ky','tg','uz','tr'].map(c=>({c,n:c,f:c})),KEY:'test',
  Event:class{constructor(type){this.type=type}}, localStorage:{setItem:(k,v)=>values.set(k,v)},setLang:c=>events.push(c),
  window:{dispatchEvent:e=>events.push(e.type)},document:{activeElement:{focus:()=>events.push('focus')},getElementById(){},body:{appendChild(x){picker=x;}},
     createElement:()=>({setAttribute(){},addEventListener(n,f){if(n==='click')click=f;else if(n==='keydown')key=f;},remove(){events.push('close');},querySelector(){return null;}})}});
 vm.runInContext(source.slice(source.indexOf('  window.openKunLang ='),source.indexOf('  function init()')),ctx);
 ctx.window.openKunLang(first);
 return {html:picker.innerHTML,click:c=>click({target:{closest:(s)=>s==='.kun-lang-btn'&&c!=='back'?{dataset:{c}}:s==='.kun-lang-back'&&c==='back'?{}:null}}),escape:()=>key({key:'Escape'}),events,values};
}
test('first run presents seven languages and one selected row, without a back shortcut',()=>{
 const f=open(true,'en');
 assert.equal((f.html.match(/data-c=/g)||[]).length,7);
 assert.match(f.html,/aria-pressed="true"[^>]+data-c="en"/);
 assert.doesNotMatch(f.html,/kun-lang-back/);
 f.click('ar');assert.deepEqual(f.events,['ar','close','kun:lang-chosen']);
 assert.equal(f.values.get('test_chosen'),'1');
});
test('Settings can dismiss by Back or Escape without saving a language',()=>{
 for(const method of ['click','escape']){
  const f=open(false);assert.match(f.html,/kun-lang-back/);
  f[method]('back');assert.deepEqual(f.events,['close','focus']);assert.equal(f.values.size,0);
 }
});
