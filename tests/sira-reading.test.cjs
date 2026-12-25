const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const part=fs.readFileSync(require.resolve('../js/modules/battles.js'),'utf8').split('// ========== ЛОГИКА БИТВ')[0];
const names={early:'prophetEarly',revelation:'prophetRevelation',mecca:'prophetMecca',medina:'prophetMedina',farewell:'prophetFarewell'};
function element(){
 const marks=new Set(),listeners={},attributes={};
 return {marks,listeners,attributes,style:{},dataset:{},disabled:false,
   classList:{toggle:(k,on)=>on?marks.add(k):marks.delete(k)},
   addEventListener:(k,fn)=>{listeners[k]=fn;},setAttribute:(k,v)=>{attributes[k]=v;},removeAttribute:k=>{delete attributes[k];}
 };
}
function start(existing=[],existingCards=[]){
 const button=element(),tabs={},sections={},appended=[],stars=[],xp=[],saves=[],cards=existingCards.slice(),events={},progressLabel=element(),meter=element();
 for(const [key,id] of Object.entries(names)){
  tabs[key]=element();tabs[key].dataset.prophetTab=key;
  tabs[key].textContent=key;
  const art=element(),label=element(),read=element();read.hidden=true;
  tabs[key].children={art,label,read};
  tabs[key].querySelector=selector=>selector==='.kun-sira-read'?read:null;
  sections[id]=element();
 }
 const userData={readEducationalStories:existing.slice(),unlockedCards:cards};
 const document={querySelectorAll:()=>Object.values(tabs),getElementById:id=>id==='markProphetStoryRead'?button:id==='prophetStoryProgress'?progressLabel:id==='prophetStoryMeter'?meter:sections[id],
   createElement:()=>element(),body:{appendChild:el=>appended.push(el)}};
 const ctx={document,userData,setTimeout(){},window:{awardStars:(...a)=>stars.push(a),addEventListener:(k,fn)=>{events[k]=fn;}},
   unlockCardIfNotHave:id=>{if(!cards.includes(id))cards.push(id);},addXP:n=>xp.push(n),saveUserData:()=>saves.push(true)};
 vm.runInNewContext(part,ctx);
 return {button,tabs,sections,appended,stars,xp,saves,cards,events,userData,progressLabel,meter};
}
const choose=(ctx,key)=>ctx.tabs[key].listeners.click();
const mark=ctx=>ctx.button.listeners.click();

test('read the active revelation chapter in place without opening the whole story',()=>{
 const c=start();
 choose(c,'revelation');mark(c);
 assert.equal(c.appended.length,0);
 assert.equal(c.sections.prophetRevelation.style.display,'block');
 assert.equal(c.sections.prophetEarly.style.display,'none');
 assert.equal(c.button.disabled,true);
 assert.match(c.button.innerHTML,/Прочитано/);
 assert.equal(c.tabs.revelation.attributes['aria-selected'],'true');
 assert.deepEqual(c.cards,[]);
 assert.equal(c.saves.length,1);
 choose(c,'mecca');assert.equal(c.button.disabled,false);
 choose(c,'revelation');assert.equal(c.button.disabled,true);
});

test('reward only after all five distinct chapters, once, in any order',()=>{
 const c=start();
 for(const key of ['farewell','early','revelation','medina']){choose(c,key);mark(c);mark(c);}
 assert.deepEqual(c.cards,[]);assert.deepEqual(c.xp,[]);
 choose(c,'mecca');mark(c);mark(c);
 assert.deepEqual(c.cards,['prophet_story']);assert.deepEqual(c.xp,[200]);
 assert.equal(c.stars.length,1);
 assert.ok(c.userData.readEducationalStories.includes('prophet_story'));
});

test('legacy complete marks every chapter read without taking away or granting the reward again',()=>{
 const c=start(['prophet_story'],['prophet_story']);
 c.events['kun:entry-ready']();
 for(const key of Object.keys(names)){choose(c,key);assert.equal(c.button.disabled,true);mark(c);}
 assert.deepEqual(c.cards,['prophet_story']);assert.deepEqual(c.xp,[]);assert.deepEqual(c.stars,[]);
});

test('five compact illustrated tabs keep artwork and titles while separate read state and chapter meter update',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8').split('id="module-prophet-story"')[1].split('id="module-battles"')[0];
 assert.match(html,/class="kun-sira-periods"[^>]*role="tablist"/);
 assert.equal((html.match(/class="kun-sira-art" data-em-art=/g)||[]).length,5);
 assert.equal((html.match(/class="kun-sira-read"/g)||[]).length,5);
 const c=start(),art=c.tabs.revelation.children.art,label=c.tabs.revelation.children.label;
 assert.equal(c.meter.value,0);assert.equal(c.meter.max,5);
 for(const key of ['revelation','early','mecca','medina','farewell']){
  choose(c,key);mark(c);
  assert.equal(c.tabs[key].textContent,key);
  assert.equal(c.tabs[key].children.read.hidden,false);
 }
 assert.equal(c.tabs.revelation.children.art,art);assert.equal(c.tabs.revelation.children.label,label);
 assert.equal(c.meter.value,5);assert.match(c.progressLabel.textContent,/5.*5/);
 assert.equal(c.cards.length,1);assert.equal(c.xp.length,1);assert.equal(c.stars.length,1);
});
