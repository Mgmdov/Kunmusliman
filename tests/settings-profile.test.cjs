const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=fs.readFileSync(require.resolve('../js/modules/settings.js'),'utf8');
const index=fs.readFileSync(require.resolve('../index.html'),'utf8');
function page() {
 const nodes=new Map();
 const get=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',style:{},hidden:false,value:'',addEventListener(){}});return nodes.get(id)};
 const copies=[];
 const ctx=vm.createContext({document:{getElementById:get},window:{kunAvatarHTML:()=>'',addEventListener(){}},navigator:{clipboard:{writeText:async id=>copies.push(id)}},showNotification(){},prompt(){},currentUser:null,userData:{}});
 const block=code.slice(code.indexOf('function updateAccountInfo()'),code.indexOf('function loadSettingsUI()'));
 vm.runInContext(block,ctx);
 return {get,ctx,copies};
}
test('profile uses current session and shows live stars, streak and completed khatms',()=>{
 const f=page();
 f.ctx.currentUser={uid:'abcd123456789xyz',displayName:'Display',email:'qa@example.invalid',isAnonymous:false};
 f.ctx.userData={nickname:'Ислам',stars:{totalStars:314},streakData:{streak:8},khatm:{completedKhatms:2}};
 f.ctx.updateAccountInfo();
 assert.equal(f.get('settingsStatus').textContent,'Ислам');
 assert.equal(f.get('settingsEmail').textContent,'qa@example.invalid');
 assert.equal(f.get('settingsIdDisplay').textContent,'abcd…9xyz');
 assert.equal(f.get('settingsStarsDisplay').textContent,'314');
 assert.equal(f.get('settingsStreakDisplay').textContent,'8');
 assert.equal(f.get('settingsKhatmsDisplay').textContent,'2');
 f.ctx.currentUser={uid:'anon',isAnonymous:true};
 f.ctx.userData={};
 f.ctx.updateAccountInfo();
 assert.equal(f.get('settingsStatus').textContent,'Гость');
 assert.equal(f.get('settingsEmail').textContent,'—');
 assert.equal(f.get('settingsIdDisplay').textContent,'—');
 assert.equal(f.get('settingsCopyId').hidden,true);
});
test('copy sends the full current ID, not the shortened label or a prior session',async()=>{
 const f=page();
 f.ctx.currentUser={uid:'full-user-id-example',isAnonymous:false};
 await f.ctx.copySettingsProfileId();
 f.ctx.currentUser={uid:'anon',isAnonymous:true};
 await f.ctx.copySettingsProfileId();
 assert.deepEqual(f.copies,['full-user-id-example']);
});
test('all existing settings controls remain accessible from Settings',()=>{
 const section=index.slice(index.indexOf('id="module-settings"'),index.indexOf('src="js/modules/settings.js"'));
 assert.match(section,/class="kun-profile-card"/);
 for(const s of ['settingsNickInput','openAvatarPicker','openSettingsThemes','openSettingsData','openQA','reportBug','openGlassSettings','openNotifSettings','openKunLang','openLegal','signOutBtnSettings','deleteAccountBtn','loginBtnSettings','saveSettingsBtn','WhatsApp'])assert.ok(section.includes(s),s);
});
