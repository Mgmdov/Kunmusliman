'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.KM_ROOT||path.resolve(__dirname,'..');
const composition=fs.readFileSync(process.env.ACCOUNT_OVERRIDE||path.join(root,'js/modules/emerald-mountains.js'),'utf8');
const settings=fs.readFileSync(path.join(root,'js/modules/settings.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
class MiniNode {
 constructor(className){this.className=className;this.children=[];this.parentElement=null;this.style={};this.hidden=false;this.textContent='';this.value='';}
 append(...nodes){for(const node of nodes){if(node.parentElement){const siblings=node.parentElement.children;siblings.splice(siblings.indexOf(node),1);}this.children.push(node);node.parentElement=this;}}
 insertAdjacentElement(where,node){assert.equal(where,'afterend');const parent=this.parentElement;assert.ok(parent);if(node.parentElement){const siblings=node.parentElement.children;siblings.splice(siblings.indexOf(node),1);}parent.children.splice(parent.children.indexOf(this)+1,0,node);node.parentElement=parent;}
 closest(c){for(let node=this;node;node=node.parentElement)if(node.className===c.replace('.',''))return node;return null;}
 addEventListener(){}
}
function fixture(){
 const profile=new MiniNode('kun-profile-card'),head=new MiniNode('kun-profile-head'),group=new MiniNode('kun-settings-account');
 const ids=['loginBtnSettings','signOutBtnSettings','deleteAccountBtn'],byId=new Map();
 profile.append(head);
 for(const id of ids){const n=new MiniNode('ios-button');group.append(n);byId.set(id,n);}
 const profileNodes=['settingsStatus','settingsSessionLabel','settingsEmail','settingsIdDisplay','settingsStarsDisplay','settingsStreakDisplay','settingsKhatmsDisplay'];
 for(const id of profileNodes){const n=new MiniNode('field'),row=new MiniNode('kun-profile-detail');row.append(n);profile.append(row);byId.set(id,n);}
 const query=(selector)=>selector==='#module-settings .kun-profile-card'?profile:selector==='.kun-profile-head'?head:null;
 const ctx=vm.createContext({q:query,d:{getElementById:id=>byId.get(id)},make:(_,c)=>new MiniNode(c),
  document:{getElementById:id=>byId.get(id)},window:{addEventListener(){}},currentUser:null,userData:{}});
 // Run actual production profile composition and account-state code.
 const begin=composition.indexOf(" const profile=q('#module-settings .kun-profile-card')");
 const end=composition.indexOf(" const settings=q('#module-settings .kun-settings-group')",begin);
 assert.ok(begin>=0&&end>begin);
 vm.runInContext(composition.slice(begin,end),ctx);
 const beginSettings=settings.indexOf('function updateAccountInfo()'),endSettings=settings.indexOf('async function copySettingsProfileId()',beginSettings);
 vm.runInContext(settings.slice(beginSettings,endSettings),ctx);
 return {ctx,group,byId,profile,ids};
}
test('original account management markup contains exactly one login, sign-out and deletion button',()=>{
 const group=html.match(/<div class="kun-settings-group kun-settings-account">([\s\S]*?)<\/div>/)?.[1];
 assert.ok(group);
 for(const id of ['loginBtnSettings','signOutBtnSettings','deleteAccountBtn']){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
  assert.match(group,new RegExp('id="'+id+'"'),id);
 }
});
test('profile styling leaves the guest login in account management',()=>{
 const f=fixture();f.ctx.updateAccountInfo();
 assert.equal(f.byId.get(f.ids[0]).parentElement,f.group);
 assert.equal(f.byId.get(f.ids[0]).style.display,'block');
 for(const id of f.ids.slice(1))assert.equal(f.byId.get(id).style.display,'none',id);
});
test('same controls transition from anonymous to member and back without duplication or relocation',()=>{
 const f=fixture(), states=[
  [{uid:'synthetic-anonymous',isAnonymous:true},['block','none','none']],
  [{uid:'synthetic-member',isAnonymous:false,email:'sample@example.invalid'},['none','block','block']],
  [null,['block','none','none']]
 ];
 for(const [u,visible] of states){
  f.ctx.currentUser=u;f.ctx.updateAccountInfo();
  assert.equal(f.group.children.length,3);
  assert.deepEqual(f.ids.map(id=>f.byId.get(id).style.display),visible);
  for(const id of f.ids)assert.equal(f.byId.get(id).parentElement,f.group,id);
 }
});
test('account login style supplies explicit readable accent and inset in both themes',()=>{
 const css=fs.readFileSync(process.env.ACCOUNT_CSS_OVERRIDE||path.join(root,'css/emerald-mountains.css'),'utf8');
 const colors=[['light',[255,255,255]],['dark',[22,22,24]]];
 const lum=rgb=>rgb.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
 for(const [theme,bg] of colors){
  const hex=css.match(new RegExp('body\\.em-design\\.theme-'+theme+' #module-settings \\.kun-settings-account #loginBtnSettings\\{color:#([a-fA-F0-9]{6})!important\\}'))?.[1];
  assert.ok(hex,theme);
  const fg=hex.match(/../g).map(n=>parseInt(n,16)),a=lum(bg),b=lum(fg);
  assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,theme);
 }
 const row=css.match(/#module-settings \.kun-settings-account>button\{([^}]+)\}/)?.[1];
 assert.match(row,/padding:14px 16px!important/);
});
