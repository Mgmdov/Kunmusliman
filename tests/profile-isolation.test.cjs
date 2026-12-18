const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../js/app.js'), 'utf8');
test('signup and a second login do not inherit guest cards; isolated backups still restore', () => {
  const values = new Map([['muslim_tracker_backup', '{"unlockedCards":["legacy-guest"]}']]);
  const ctx=vm.createContext({window:{__kunEntryReady:true},console,ensureFullDataStructure(){},
    localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v))}});
  vm.runInContext(source.slice(source.indexOf('    let currentUser'),source.indexOf('    // УВЕЛИЧЕННЫЕ')) +
    source.slice(source.indexOf('    function loadLocalBackup()'),source.indexOf('    function normalizeBattleProgress()')) +
    'this.switchTo=(u)=>{currentUser=u;selectProfile(u);};this.cards=()=>Array.from(userData.unlockedCards);this.earn=(id)=>userData.unlockedCards.push(id);',ctx);
  ctx.switchTo({uid:'guest1',isAnonymous:true});
  ctx.earn('s1');
  ctx.switchTo({uid:'new',isAnonymous:false});
  assert.deepEqual(Array.from(ctx.cards()),[]);
  ctx.earn('s2');
  ctx.switchTo({uid:'other',isAnonymous:false});
  assert.deepEqual(Array.from(ctx.cards()),[]);
  ctx.switchTo({uid:'new',isAnonymous:false});
  assert.deepEqual(Array.from(ctx.cards()),['s2']);
  ctx.switchTo({uid:'guest2',isAnonymous:true});
  assert.deepEqual(Array.from(ctx.cards()),['legacy-guest','s1']);
});
