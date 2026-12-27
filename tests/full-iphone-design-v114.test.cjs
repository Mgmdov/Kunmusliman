'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const R=f=>fs.readFileSync(f,'utf8');
test('real app retains Firebase, all eleven managed wallet modules, and isolated NR while mounting new shell and cassette',()=>{
 const h=R('index.html'),s=R('sw.js'),app=R('js/app.js');
 for(const m of ['profile-gate','browser-client','session','account-deletion','managed-quiz','managed-khatm','managed-p24','managed-economy','managed-practice','managed-group','managed-navigation'])a.match(h,new RegExp('js/wallet-'+m+'\\.js'));
 for(const f of ['firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js','data-collection="limited-owned"','serviceWorker.register','css/iphone-shell.css','css/quran-cassette-deck.css','js/modules/iphone-shell.js','js/modules/iphone-viewport.js','js/modules/quran-cassette-deck.js','openQuranCassetteDeck()'])a.ok(h.includes(f),f);
 a.ok(!h.includes('preview.js'),'never import demo Firebase replacement');
 a.match(app,/projectId: "muslim-tracker-2d567"/);a.ok(!app.includes('kmReview'));
 a.match(s,/kunmusliman-v121-atomic/);
});
test('owned NR display and wallet-backed reader safeguards are intact, but gear opens direct settings',()=>{
 const q=R('js/modules/quran-reader.js'),nr=R('js/modules/limited-collection-v100.mjs');
 a.match(q,/qr-medina-gear" data-act="settings"/);a.match(q,/qr-settings-advanced/);a.match(q,/qr-read-quick/);
 a.match(q,/read.disabled=!state\?\.ready\|\|state.done/);a.match(q,/managedReader\.readPage\(input\)/);
 a.match(q,/st\.loadedTok===st\.navTok/);a.match(q,/function openDeckPlaybackReader\(\)\{\s*if\(window\.kunWalletLegacyMutationAllowed/);
 a.match(q,/if\(P\.deck\)\{stopAudio\(\);return;\}/);
 a.match(nr,/mountNurInline/);
});
