'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('successful scoped legacy entry closes gate even if auth observer briefly reopened it during signup',()=>{
 const src=fs.readFileSync('js/app.js','utf8');
 const fn=src.slice(src.indexOf('    function signalEntryReady()'),src.indexOf('    function openAuthModal()'));
 let visible=true,events=0; const c={window:{kunWalletLegacyMutationAllowed:()=>true,dispatchEvent(){events++;}},hideWalletGate(){},hideEntryGate(){visible=false},localStorage:{getItem:k=>k==='entry'?'email':null},ENTRY_CHOICE_KEY:'entry',currentUser:{uid:'fixture-local',isAnonymous:false},auth:{currentUser:{uid:'fixture-local',isAnonymous:false}},offlineGuest:false,Event:class{}};
 vm.runInNewContext(fn+'\n;globalThis.ready=signalEntryReady;',c);
 c.ready();a.equal(visible,false);a.equal(c.window.__kunEntryUid,'fixture-local');a.equal(events,1);
 visible=true;c.ready();a.equal(visible,false,'duplicate successful readiness also closes gate');a.equal(events,1);
});

test('stale readiness cannot dismiss gate for another SDK session or authentication kind',()=>{
 const src=fs.readFileSync('js/app.js','utf8');
 const fn=src.slice(src.indexOf('    function signalEntryReady()'),src.indexOf('    function openAuthModal()'));
 let visible=true,events=0;const c={window:{kunWalletLegacyMutationAllowed:()=>true,dispatchEvent(){events++;}},hideWalletGate(){},hideEntryGate(){visible=false},localStorage:{getItem:k=>k==='entry'?'email':null},ENTRY_CHOICE_KEY:'entry',currentUser:{uid:'fixture-local',isAnonymous:false},auth:{currentUser:{uid:'fixture-other',isAnonymous:false}},offlineGuest:false,Event:class{}};
 vm.runInNewContext(fn+'\n;globalThis.ready=signalEntryReady;',c);
 c.ready();a.equal(visible,true);a.equal(events,0);a.equal(c.window.__kunEntryUid,undefined);
 c.auth.currentUser={uid:'fixture-local',isAnonymous:true};c.ready();a.equal(visible,true);a.equal(events,0);
 c.auth.currentUser=null;c.ready();a.equal(visible,true);a.equal(events,0);
 c.auth.currentUser={uid:'fixture-local',isAnonymous:false};c.ready();a.equal(visible,false);a.equal(events,1);a.equal(c.window.__kunEntryUid,'fixture-local');
});
