const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const source=fs.readFileSync('js/modules/nav-globals.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const screen=(id,next)=>html.slice(html.indexOf('id="module-'+id+'"'),html.indexOf('id="module-'+next+'"'));
const actions=(s)=>[...s.matchAll(/onclick="openModule\('([^']+)'\)"/g)].map(m=>m[1]);
test('approved eight home rows and unchanged five actual bottom tabs',()=>{
 const home=html.slice(html.indexOf('class="icon-grid home-hub-grid"'),html.indexOf('<!-- ========== НИЖНИЙ TAB BAR'));
 assert.deepEqual(actions(home),['hub-quran','zikr','fasting','juma','hub-knowledge','hub-progress','live-stories','hub-rewards']);
 const bottom=html.slice(html.indexOf('<nav class="tab-bar"'),html.indexOf('</nav>',html.indexOf('<nav class="tab-bar"')));
 assert.deepEqual([...bottom.matchAll(/data-tab="([^"]+)"/g)].map(m=>m[1]),['home','hub-quran','azkar','collection','settings']);
 assert.equal(home.includes('Ибадат'),false);assert.equal(home.includes('Ещё'),false);
});
test('knowledge and progress split history, faith, achievements and army without duplicate collection or rewards',()=>{
 const knowledge=screen('hub-knowledge','hub-progress'),progress=screen('hub-progress','live-stories','hub-rewards'),rewards=screen('hub-rewards','treasure-vault');
 assert.deepEqual(actions(knowledge),['faith','names','dictionary','quiz','prophet-story','battles']);
 assert.deepEqual(actions(progress),['achievements','army']);
 assert.match(progress,/openPremiumProgress\(\)/);assert.match(progress,/openLeaderboard\(\)/);
 for(const f of ['openTreasureVault','openChestRoll','openFathWheel'])assert.ok(rewards.includes(f+'()'));
 assert.ok(!rewards.includes("openModule('stars')"));
 assert.match(knowledge,/Основы и обучение[\s\S]*Викторина[\s\S]*<h3[^>]*>История<\/h3>[\s\S]*Жизнь Пророка/);
});
test('tasbih lives in the zikr mode controls; calendar in prayer; tutorials and backup in settings',()=>{
 assert.doesNotMatch(html,/id="navTasbihBtn"/);
 const zikr=fs.readFileSync('js/modules/zikr.js','utf8');assert.match(zikr,/data-zikr-counter[^>]*>[\s\S]*?Счётчик/);assert.match(zikr,/openModule\('tasbih'\)/);
 const prayer=screen('prayer','juma'),settings=html.slice(html.indexOf('id="module-settings"'));
 assert.match(prayer,/openIslamicCalendar\(\)/);for(const f of ['openKunmuslimanTutorial','openSettingsData'])assert.ok(settings.includes(f+'('),f);assert.doesNotMatch(settings,/openPrayerBackgroundSettings\(/);
});
test('a single faith screen has two tabs and all eleven original story controls',()=>{
 const faith=html.slice(html.indexOf('id="module-faith"'),html.indexOf('id="module-prophet-story"'));
 assert.match(faith,/role="tablist"/);assert.match(faith,/data-faith-tab="islam"/);assert.match(faith,/data-faith-tab="iman"/);
 assert.equal([...faith.matchAll(/showPillarStory\('islam[1-5]'\)/g)].length,5);assert.equal([...faith.matchAll(/showPillarStory\('iman[1-6]'\)/g)].length,6);
 const f=vm.runInNewContext('('+source.match(/function selectFaithTab\(tab\) \{[\s\S]*?\n\}/)[0]+')',{document:{
   querySelectorAll(selector){return selector.includes('data-faith-tab')?buttons:panels;}
 }});
 const buttons=['islam','iman'].map(tab=>({dataset:{faithTab:tab},attrs:{},setAttribute(k,v){this.attrs[k]=v}}));
 const panels=['islam','iman'].map(tab=>({dataset:{faithPanel:tab},hidden:tab==='iman'}));
 f('iman');assert.equal(panels[0].hidden,true);assert.equal(panels[1].hidden,false);assert.equal(buttons[1].attrs['aria-selected'],'true');assert.equal(buttons[0].attrs['aria-selected'],'false');
 f('islam');assert.equal(panels[0].hidden,false);assert.equal(panels[1].hidden,true);
});
test('tutorial preserves first-run key, has four illustrated steps and is replayable from settings',()=>{
 const welcome=fs.readFileSync('js/modules/welcome.js','utf8');
 assert.match(welcome,/kunmusliman_onboarding_v1/);assert.match(welcome,/window.openKunmuslimanTutorial/);assert.equal([...welcome.matchAll(/\{art:'/g)].length,4);
 assert.ok(welcome.includes('Настройки'));assert.doesNotMatch(welcome,/«Ещё»|«Ибадат»/);
});

test('retired stars screen and streak badges are absent; old route redirects without discarding reward logic',()=>{assert.doesNotMatch(html,/id="module-stars"|id="badge(?:7|30|100|365)"|Бейджи за серию/);assert.match(source,/moduleId === 'stars'\) moduleId = 'hub-rewards'/);assert.match(fs.readFileSync('js/modules/daily-tasks.js','utf8'),/window\.kunMarkActivity/);});
