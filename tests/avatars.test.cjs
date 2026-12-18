const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const mod=name=>fs.readFileSync(path.join(__dirname,'../js/modules',name+'.js'),'utf8');
function app(){
  const nodes={},buttons=[],paid=[],writes=[],saves=[];
  const dom={
    getElementById:id=>nodes[id]||null,
    createElement:()=>({style:{},setAttribute(){},addEventListener(){},remove(){},querySelector:id=>id==='#avGrid'?{appendChild:b=>buttons.push(b)}:id==='#avShopGrid'?{appendChild:b=>paid.push(b)}:{}}),
    body:{appendChild:el=>{nodes[el.id]=el;}}
  };
  const ctx=vm.createContext({document:dom,console:{log(){}},setTimeout(){},clearTimeout(){},
    localStorage:{getItem:k=>k==='mt_avatar'?'🕌':null,setItem(){}},
    kunAvatarPrices:{'kun-avatar-sapphire':5000,'kun-avatar-obsidian':7500},
    userData:{avatar:'🌙'},_currentUser:{uid:'test'},saveData(){saves.push(ctx.userData.avatar);},
    _db:{collection:()=>({doc:()=>({set:data=>{writes.push(data);return Promise.resolve()}})})},
  });
  ctx.window=ctx;
  vm.runInContext(mod('nickname'),ctx);
  return {ctx,buttons,paid,writes,saves};
}

test('avatar picker offers only eight free and two exclusive choices and saves an ID',()=>{
  const {ctx,buttons,paid,writes,saves}=app();
  ctx.openAvatarPicker();
  assert.equal(buttons.length,8);
  assert.equal(paid.length,2);
  assert.equal(new Set(buttons.concat(paid).map(b=>b.innerHTML.match(/src="([^"]+)"/)[1])).size,10);
  assert.match(buttons[4].innerHTML,/Рассвет/);
  assert.match(paid[0].innerHTML,/Сапфировый свод/);
  assert.match(paid[1].innerHTML,/7.500 ★/);
  assert.equal(ctx.setAvatar('kun-avatar-sapphire'),false);
  assert.match(buttons[0].innerHTML,/Двор мечети/);
  assert.match(buttons[1].innerHTML,/data:image\/svg\+xml;base64/);
  buttons[4].onclick();
  assert.equal(ctx.userData.avatar,'kun-avatar-dawn');
  assert.equal(saves.at(-1),'kun-avatar-dawn');
  assert.equal(writes.at(-1).avatar,'kun-avatar-dawn');
});

test('legacy emoji renders; fixed images render from IDs; external URLs never become image sources',()=>{
  const {ctx,saves}=app();
  assert.equal(ctx.kunAvatarHTML('🌙'),'🌙');
  assert.match(ctx.kunAvatarHTML('kun-avatar-dunes'),/<img /);
  assert.doesNotMatch(ctx.kunAvatarHTML('https://example.test/x'),/<img /);
  assert.doesNotMatch(ctx.kunAvatarHTML('<img src=x onerror=alert(1)>'),/<img /);
  assert.equal(ctx.kunAvatarHTML('private@example.test'),'👤');
  ctx.setAvatar('https://example.test/x');
  assert.equal(ctx.userData.avatar,'🌙');
  assert.equal(saves.length,0);
});
