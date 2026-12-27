'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('calendar renders absent historic per-day log without fabricating a mark or changing protected profile',()=>{
 const s=fs.readFileSync('js/modules/ramadan.js','utf8'),fn=s.slice(s.indexOf('  function stateOf('),s.indexOf('  window.renderRamadanCalendar'));
 const c={};vm.runInNewContext(fn+'\n;globalThis.stateOf=stateOf;',c);
 const legacy=Object.freeze({year:null,days:Object.freeze({})});
 a.equal(c.stateOf(legacy,'2027-02-08'),undefined);
 a.equal(c.stateOf({log:{'2027-02-08':{state:'fasted'}}},'2027-02-08'),'fasted');
 a.equal(Object.hasOwn(legacy,'log'),false);
});
