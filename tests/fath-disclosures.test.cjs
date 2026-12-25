const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('js/modules/fath-wheel.js','utf8');
test('wheel shows odds through a closed, accessible native disclosure before the spin action',()=>{
 assert.match(ui,/<details[^>]*class="fath-odds-fold"/);
 assert.doesNotMatch(ui,/<details[^>]*class="fath-odds-fold"[^>]*\bopen\b/);
 assert.match(ui,/<summary[^>]*>[\s\S]*?Шансы выпадения/);
 assert.ok(ui.indexOf('class="fath-odds-fold"')<ui.indexOf('id="fathActions"'));
});
test('history only appears after opening a separate control and can return to wheel',()=>{
 const nodes={fathMainPanel:{hidden:false},fathHistoryPanel:{hidden:true},fathHistoryList:{innerHTML:''},fathHistoryControl:{aria:{},setAttribute(k,v){this.aria[k]=v;},textContent:''}};
 const window={renderRewardsHistoryHTML(filter){assert.equal(filter,'wheel');return '<p>Тестовая история</p>';}};
 const c=vm.createContext({window,document:{getElementById:id=>nodes[id]||null},console:{log(){}},setTimeout(){}});
 vm.runInContext(ui,c);window.switchFathHistory(true);
 assert.equal(nodes.fathMainPanel.hidden,true);assert.equal(nodes.fathHistoryPanel.hidden,false);assert.match(nodes.fathHistoryList.innerHTML,/Тестовая история/);assert.equal(nodes.fathHistoryControl.aria['aria-expanded'],'true');
 window.switchFathHistory(false);assert.equal(nodes.fathMainPanel.hidden,false);assert.equal(nodes.fathHistoryPanel.hidden,true);
});
