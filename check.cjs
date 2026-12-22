// Run the actual game with a minimal DOM shim. Browser layout is covered by test.py.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
class Element {
  children = [];
  dataset = {};
  style = {};
  selectedIndex = 0;
  get firstChild(){ return this.children[0]; }
  replaceChildren(...items){ this.children = items; }
  append(...items){ this.children.push(...items); }
  add(item){ this.children.push(item); }
  focus(){}
  setAttribute(){}
  getPointAtLength(){ return {x:0,y:0}; }
  getTotalLength(){ return 100; }
}
const nodes = Object.fromEntries(Array.from(fs.readFileSync('index.html','utf8')
  .matchAll(/ id="([^"]+)"/g), m => [m[1],new Element()]));
nodes.lanes.children = [new Element(),new Element(),new Element()];
let tick, reduced = false;
const store = new Map();
const ctx = vm.createContext({document:{getElementById:id=>nodes[id],createElement:()=>new Element(),
  addEventListener(){},removeEventListener(){}},matchMedia:()=>({matches:reduced}),requestAnimationFrame:f=>{tick=f},cancelAnimationFrame(){tick=null},Option:class {},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
const run = code => vm.runInContext(code,ctx);
for (const file of ['words.js','game.js']) run(fs.readFileSync(file,'utf8'));
function choose(correct) {
  const buttons = nodes.answers.children;
  assert.equal(buttons.length,3);
  assert.equal(new Set(buttons.map(b=>b.children[1])).size,3);
  assert.equal(buttons.filter(b=>b.dataset.correct==='true').length,1);
  const b = buttons.find(b=>b.dataset.correct===String(correct));
  b.onclick();
  const score = nodes.score.textContent;
  b.onclick();
  assert.equal(nodes.score.textContent,score);
  if(!correct) {
    assert(!run('locked'));
    buttons.find(b=>b.dataset.correct==='true').onclick();
  }
  nodes.next.onclick();
}
for (const row of run('[...wildlife.keys()]')) assert(run('wildlife').get(row).icon);
for (let j=0;j<20;j++) {
  reduced = !!(j%2);
  nodes.again.onclick();
  for (let i=0;i<5;i++) {
    assert(!nodes.field.hidden);
    nodes.spots.children[j%3].onclick();
    assert(!nodes.arena.hidden);
    if(j%3===0) nodes.lanes.children.find(b=>nodes.target.textContent.endsWith(b.dataset.token)).onclick();
    if(j%3===2) for(const token of '①②③') nodes.lanes.children.find(b=>b.dataset.token===token).onclick();
    if(j%3===1 && reduced) nodes.lanes.children[['18%','50%','82%'].indexOf(nodes.target.style.left)].onclick();
    for(let t=1;tick && t<7000;t+=50){
      if(t>2700 || reduced) nodes.lanes.children[['18%','50%','82%'].indexOf(nodes.target.style.left)].onclick();
      tick(t);
    }
    assert(nodes.field.hidden);
    choose(i!==2);
  }
  assert.match(nodes.total.textContent,/5 sao · 1 từ/);
  nodes.retry.onclick();
  choose(true);
  assert.match(nodes.total.textContent,/1 sao · 0 từ/);
}
assert.equal(JSON.parse(store.get('dhcb.album')).length,56);
for (const id of run('Object.keys(courses)')) {
  for (let d=0;d<2;d++){
    nodes.topic.value=id;
    nodes.mode.selectedIndex=d;
    nodes.topic.onchange();
    for (let i=0;i<5;i++) choose(true);
    assert.match(nodes.total.textContent,/5 sao · 0 từ/);
  }
}
console.log('OK: 20 expeditions, 56 collectibles, 88 topics in both directions');
assert.equal(store.get('dhcb.journeys'),'20');
assert.equal(run('companion()'),'🐲');
run("stamps = new Set(Object.keys(places)); mission()");
assert.match(nodes.quest.textContent,/Đủ ba dấu/);
run("due.clear(); missed=[courses.animals[1][1]]; practice(missed[0]); missed=[]");
assert(run("pending(courses.animals[1][1])"));
for (const days of [1,3,7]) {
  run('practice(courses.animals[1][1])');
  const [time] = run("due.get('dog')");
  assert(Math.abs(time-Date.now()-days*86400000)<1000);
  assert(!run("pending(courses.animals[1][1])"));
}
run('practice(courses.animals[1][1])');
assert.equal(run('due.size'),0);
console.log('OK: companion progression, mission and review schedule');
