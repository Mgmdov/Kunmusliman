'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),a=require('node:assert/strict'),{test}=require('node:test');
const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
test('offline entry has the exact previously pinned official Firebase 10.12.2 browser bundles in the atomic app shell',()=>{
 const revision=html.match(/<meta name="kun-release" content="(\d+)">/)[1];
 const dir='js/vendor/firebase-10.12.2/';
 const checks={'app':'24a1fd90a9424647636669f59013201ba385eff82a58f88c76a7d400d4d71139','auth':'277f6ef70525168247921e7a51fe995ecc66f9c3cf56c97f0d2bc262f74b5906','firestore':'25133ac64bef210c19384ed72eafdec440c27c02a6b48e9d2b6b48bf7b00ad04'};
 const core=sw.slice(sw.indexOf('const coreFiles = ['),sw.indexOf('await cache.addAll'));
 const shell=sw.slice(sw.indexOf('const APP_SHELL = ['),sw.indexOf("self.addEventListener('install'"));
 let previous=-1;
 for(const [name,sha] of Object.entries(checks)){
  const file=dir+'firebase-'+name+'-compat.js',ref=file+'?rev='+revision;
  const i=html.indexOf('src="'+ref+'"');a.ok(i>previous,'SDK load order '+name);previous=i;
  a.ok(core.includes("'./"+ref+"'"),'SDK is mandatory before SW activation: '+name);
  a.ok(shell.includes("'./"+ref+"'"),'SDK is part of app shell '+name);
  a.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),sha);
 }
 a.doesNotMatch(html,/https:\/\/www\.gstatic\.com\/firebasejs\//);
 a.ok(previous<html.indexOf('src="js/app.js?'),'SDK is loaded before app.js');
 a.match(fs.readFileSync(dir+'LICENSE','utf8'),/Apache License/);
});
