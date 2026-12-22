// Headless logic and data checks for the RPG, including old saves and all sound packs.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const readFile=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
class Node {
  children=[];style={setProperty(){}};dataset={};textContent='';className='';isConnected=true;
  classList={contains:name=>this.className.split(' ').includes(name),add:name=>this.className+=" "+name,toggle(){},remove(){}};
  getContext(){return null;}
  querySelector(){return new Node();}
  addEventListener(){}
  get firstChild(){return this.children[0];}
  set id(value){this._id=value;nodes[value]=this;}
  get id(){return this._id;}
  append(...items){this.children.push(...items);}
  add(n){this.append(n);}
  replaceChildren(...items){this.children=items;}
  setAttribute(k,v){this[k]=v;}
  showModal(){this.open=true;}
  close(){this.open=false;}
  focus(){} remove(){} animate(){}
}
const nodes=Object.fromEntries(Array.from(readFile('index.html').matchAll(/ id="([^"]+)"/g),m=>[m[1],new Node()]));
for(const [id,node] of Object.entries(nodes))node.id=id;
let storage={},later;
const ctx=vm.createContext({document:{createElement:()=>new Node(),getElementById:key=>nodes[key],
  querySelectorAll:()=>[],addEventListener(){}},Option:class{},window:{addEventListener(){}},location:{protocol:'file:',search:'?view=2d'},
  localStorage:{getItem:key=>storage[key],setItem:(key,value)=>storage[key]=value},setTimeout:f=>later=f,clearTimeout:()=>{},
  read:(k,def)=>storage[k]??def,save:(k,v)=>storage[k]=v,el:k=>nodes[k],bells(){},
  shuffle:arr=>[...arr],wildlife:new Map(),matchMedia:()=>({matches:true,addEventListener(){}}),URLSearchParams,ResizeObserver:class{observe(){}},
  requestAnimationFrame:fn=>fn(0),cancelAnimationFrame(){}});
const run=src=>vm.runInContext(src,ctx);
for(const f of ['words.js','lexicon.js','sounds.js','family.js'])run(readFile(f));
const voices=run('DHCBVoice');
const originalSay=voices.say;
voices.say=()=>{};
for(const f of ["landscape.js","camera.js","wildlife.js","world3d.js","creatures.js","motion.js","story-data.js","excerpts.js","trials.js","actors.js","cast.js","stories.js"])run(readFile(f));
const start=()=>{
  const entry=readFile('island.js').replace('render();place();\n})();','render();place();\nreturn {crops,regional,recipes,produce,s,change,animal,plant,render,water,pick,care:animal,lesson,home,goals};\n})();');
  return run(entry);
};
const {crops,regional,recipes,produce,s,change,plant,water,render,goals}=start();
for(const w of [...new Set([...regional.flat(),...crops,...recipes.flatMap(([meal,items])=>[meal,...items.split(' ')]),
  ...Object.values(produce).flatMap(([menu,result])=>[...menu.split(' '),result])])]){
  assert(voices.row(w),'Missing island word '+w);
}
assert.equal(crops.length,new Set(crops).size);
function tap(id){nodes[id].onclick({stopPropagation(){}});}
const choose=(field,value)=>nodes.info.children.flatMap(e=>[e,...e.children]).find(b=>b.dataset[field]===value).onclick();
const go=()=>tap('go'),ok=()=>tap('continue');
go();ok();
go();choose('word','carrot');ok();
go();ok();go();ok();go();ok();
assert.equal(s.bag.carrot,2);
go();later();tap('pull');ok();
go();choose('word','fish');ok();go();tap('groom');ok();
go();tap('catch');ok();go();ok();go();
for(let i=0;i<3;i++){
  const box=nodes.info.children.find(n=>n.className==='tileSet');
  if(i===0)box.children[1].onclick();
  box.children[0].onclick();
  if(i<2)tap('back');else ok();
}
go();choose('meal','juice');ok();
assert.equal(s.done.length,goals.length);assert.equal(s.stars.length,1);
go();tap('tomorrow');
assert.equal(s.day,2);assert(!s.done.length);assert.equal(s.bag.juice,1);
for(const w of crops){
 plant(1);choose('word',w);ok();water();ok();plant(1);ok();plant(1);ok();assert(s.bag[w]);
}
change(1);
for(const [w,[menu]] of Object.entries(produce)){
  const food=menu.split(' ')[0];s.bag[food]=1;
  const action=()=>nodes.things.children.find(b=>b.dataset.id===w).onclick({stopPropagation(){}});
  action();choose('word',food);ok();action();tap('groom');ok();
}
assert.equal(s.groomed.length,10);
storage.farm2={day:2,stage:1,done:['pick','plot','water'],xp:15,food:1,book:['apple']};
const old=start().s;
assert.equal(old.plots[0].word,'corn');assert(old.watering);assert(old.done.includes('plant'));assert.equal(old.xp,15);
console.log('Passed full day, saved inventory, '+crops.length+' crops, 10 pets, legacy progress');
(async()=>{
  await voices.family();
  assert.equal(voices.rows.length,12301);
  assert.equal(new Set(voices.rows.map(r=>r[0].toLowerCase())).size,voices.rows.length);
  for(const f of fs.readdirSync('voice').filter(f=>f.endsWith('.js')))run(readFile('voice/'+f));
  for(const [prefix,n,k] of [['w',voices.rows.length,144],['s',voices.core,48]]){
    for(let i=0;i<n;i++){
      const b=Buffer.from(voices.packs[prefix+Math.floor(i/k)][i%k],'base64');
      assert(b.length>300 && (b[0]===255||b.toString('ascii',0,3)==='ID3'));
    }
  }
  const aliases={Kore:'female',Aoede:'female2',Puck:'male',Charon:'male2'};
  assert.deepEqual(Object.keys(voices.voices),Object.keys(aliases));
  assert.equal(voices.urls('water','invalid').length,0);
  for(const [voice,alias] of Object.entries(aliases)){
    const urls=voices.urls(' Water ',voice);
    assert.deepEqual(Array.from(urls,u=>u.split('/').pop()),
      ['water-'+alias+'.mp3','water-'+voice+'.mp3','water-'+voice+'-en-US.mp3']);
  }
  assert(voices.urls('Ice cream','Kore')[0].endsWith('/ice%2520cream-female.mp3'));
  assert(voices.urls('Ice cream','Aoede')[0].endsWith('/ice%2520cream-Aoede.mp3'));
  assert(voices.urls('zucchini','Charon')[0].endsWith('/zucchini-Charon.mp3'));
  assert(voices.urls('Ice cream','Kore').some(u=>u.endsWith('/ice%20cream-Kore.mp3')));
  console.log('Checked 12,301 word clips and 1,558 example clips.');
  // The player must distinguish a real stream from its local fallback in the UI.
  ctx.navigator={onLine:true};
  const requests=[];
  let blocked=()=>false;
  ctx.Audio=class {
    pause(){} removeAttribute(){} load(){}
    play(){
      requests.push(this.src.slice(0,120));
      if(this.src.startsWith('https:')&&blocked(this.src))return Promise.reject(new Error('403'));
      this.onplaying();
      this.onended();
      return Promise.resolve();
    }
  };
  const msg={};
  voices.online(true);
  for(const voice of Object.keys(voices.voices)){
    voices.choose(voice);
    await originalSay('water','word',msg);
    assert.equal(msg.textContent,'DHCB · '+voice);
    assert(requests.at(-1).endsWith('/water-'+aliases[voice]+'.mp3'));
  }
  assert.equal(requests.length,4);
  voices.choose('Kore');
  blocked=url=>!url.endsWith('/cat-Kore.mp3');
  await originalSay('cat','word',msg);
  assert.equal(msg.textContent,'DHCB · Kore');
  assert.equal(requests.length,6);
  assert(requests.at(-1).endsWith('/cat-Kore.mp3'));
  voices.online(true);
  await originalSay('cat','word',msg);
  assert.equal(requests.length,7);
  voices.choose('Puck');
  blocked=url=>!url.endsWith('/cat-Puck-en-US.mp3');
  await originalSay('cat','word',msg);
  assert.equal(msg.textContent,'DHCB · Puck');
  assert.equal(requests.length,10);
  blocked=()=>true;
  await originalSay('apple','word',msg);
  assert.equal(msg.textContent,'Giọng dự phòng · CMU');
  assert(requests.at(-1).startsWith('data:audio/'));
  const afterError=requests.length;
  await originalSay('apple','word',msg);
  assert.equal(requests.length,afterError+1);
  assert(requests.at(-1).startsWith('data:audio/'));
  voices.online(true);
  blocked=()=>false;
  await originalSay('apple','word',msg);
  assert.equal(msg.textContent,'DHCB · Puck');
  voices.online(false);
  const before=requests.length;
  await originalSay('apple','both',msg);
  assert.equal(requests.length,before+2);
  assert(requests.slice(before).every(url=>url.startsWith('data:audio/')));
  console.log('Passed simulated playback, network failures and offline mode.');
  // Pages serves the actual island and expedition recordings even if the CDN
  // rejects every request. Validate the entire index, not just the preview.
  const {web,index}=vm.runInNewContext(
    ['words.js','lexicon.js','pronunciations/index.js','sounds.js'].map(readFile).join('\n')+
      '\n({web:DHCBVoice,index:dhcbFiles})',
    {location:{protocol:'https:'},navigator:ctx.navigator,Audio:ctx.Audio,window:{},
      localStorage:ctx.localStorage,setTimeout,clearTimeout});
  blocked=()=>true;
  const arcade=run("['animals','fruits-veggies','nature'].flatMap(k=>courses[k][1].map(r=>r[0]))");
  const gameWords=new Set([...regional.flat(),...arcade,...recipes.map(([w])=>w),'honey','lighthouse','food']);
  const files=new Set();
  for(const word of gameWords)assert(index[word],word);
  for(const [word,entry] of Object.entries(index)){
    assert(voices.row(word),word);
    const copies=new Set();
    for(const [voice,alias] of Object.entries(aliases)){
      const file=entry[voice];
      assert([alias,voice,voice+'-en-US'].some(s=>file===word+'-'+s+'.mp3'),file);
      const bytes=fs.readFileSync('pronunciations/'+file);
      assert(bytes.length>300 && (bytes[0]===255||bytes.toString('ascii',0,3)==='ID3'),file);
      copies.add(bytes.toString('base64'));
      files.add(file);
      assert.equal(web.urls(word,voice)[0],'pronunciations/'+file);
    }
    assert.equal(copies.size,4,word);
  }
  assert.equal(files.size,fs.readdirSync('pronunciations').filter(f=>f.endsWith('.mp3')).length);
  for(const voice of Object.keys(aliases)){
    web.choose(voice);
    const start=requests.length;
    await web.say('water','word',msg);
    assert.equal(requests.length,start+1);
    assert.equal(requests.at(-1),'pronunciations/'+index.water[voice]);
    assert.equal(msg.textContent,'DHCB · '+voice);
  }
  console.log('Checked '+files.size+' DHCB recordings and same-origin playback.');
})()
