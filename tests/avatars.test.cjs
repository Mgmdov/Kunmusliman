const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const mod=name=>fs.readFileSync(path.join(__dirname,'../js/modules',name+'.js'),'utf8');
function app(){
  const nodes={},buttons=[],writes=[],saves=[];
  const dom={
    getElementById:id=>nodes[id]||null,
    createElement:()=>({style:{},setAttribute(){},addEventListener(){},remove(){},querySelector:id=>id==='#avGrid'?{appendChild:b=>buttons.push(b)}:{}}),
    body:{appendChild:el=>{nodes[el.id]=el;}}
  };
  const ctx=vm.createContext({document:dom,console:{log(){}},setTimeout(){},clearTimeout(){},
    localStorage:{getItem:k=>k==='mt_avatar'?'🕌':null,setItem(){}},
    userData:{avatar:'🌙'},_currentUser:{uid:'test'},saveData(){saves.push(ctx.userData.avatar);},
    _db:{collection:()=>({doc:()=>({set:data=>{writes.push(data);return Promise.resolve()}})})},
  });
  ctx.window=ctx;
  vm.runInContext(mod('nickname'),ctx);
  return {ctx,buttons,writes,saves};
}

test('avatar picker offers only the four illustrated choices and saves an ID',()=>{
  const {ctx,buttons,writes,saves}=app();
  ctx.openAvatarPicker();
  assert.equal(buttons.length,4);
  assert.match(buttons[0].innerHTML,/Двор мечети/);
  assert.match(buttons[1].innerHTML,/data:image\/svg\+xml;base64/);
  buttons[1].onclick();
  assert.equal(ctx.userData.avatar,'kun-avatar-moon');
  assert.equal(saves.at(-1),'kun-avatar-moon');
  assert.equal(writes.at(-1).avatar,'kun-avatar-moon');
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
