'use strict';
(() => {
  const map=el('map'), hero=el('hero'), card=el('card'), info=el('info'), actions=el('actions');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rows=new Map([...Object.values(courses).flatMap(c=>c[1])].map(r=>[r[0],r]));
  const icons=new Map([...wildlife].map(([r,v])=>[r[0],v.icon]));
  icons.set('fish','🐟'); icons.set('water','💧');
  for(const [i,r] of courses['animals-extended'][1].entries())icons.set(r[0],Array.from('🦁🐻🐺🦊🦌🦆🐐🐑🐸🐢🐝🦋🕷🦈🐋🐬')[i]);
  icons.set('sea','🏝️');icons.set('sand','🏖️');
  const state=Object.assign({beds:Array(6).fill(null),hearts:{},buddy:'',harvest:{},shells:0,day:1,stage:0,fish:0,feed:0,food:0,xp:0,done:[],book:[],auto:true},read('farm2',{}));
  const saveFarm=()=>save('farm2',state);
  const cycle=items=>items[(state.day-1)%items.length];
  const tasks=[
    ['pick','Hái một món trái cây'],['wild','Tìm và bắt bạn thú'],['plot','Gieo hạt trong vườn'],
    ['water','Múc nước ở suối'],['grow','Tưới cây non'],['crop','Thu hoạch rau củ'],
    ['fish','Câu cá bên cầu'],['pet','Cho thú cưng ăn'],['flower','Tìm món quà trong rừng']
  ];
  const complete=id=>state.done.includes(id);
  const nextTask=()=>tasks.find(([id])=>!complete(id));
  let objects=[], x=46,y=52, walking=0, actionTimer;
  const garden=()=>cycle(['carrot','corn','pumpkin','tomato']);
  const pet=()=>cycle(['cat','dog']);
  const stopVoice=speechBook.stop;
  const speak=word=>speechBook.say(word,true);
  function append(box,tag,text,cls=''){
    const node=document.createElement(tag);
    node.textContent=text; node.className=cls; box.append(node);
    return node;
  }
  function button(label,fn,id=''){
    const b=append(actions,'button',label);
    if(id)b.id=id;
    b.onclick=fn;
    return b;
  }
  function open(){
    clearTimeout(actionTimer);
    stopVoice(); info.replaceChildren(); actions.replaceChildren();
    if(!card.open) card.showModal();
    card.scrollTop=0;
  }
  function close(){
    clearTimeout(actionTimer); stopVoice(); card.close();
  }
  el('dismiss').onclick=close;
  card.oncancel=()=>{ clearTimeout(actionTimer); stopVoice(); };
  function wordCard(word,tip,award){
    open();
    if(!state.book.includes(word)){state.book.push(word);saveFarm();}
    const row=rows.get(word);
    append(info,'div',icons.get(word)||'📗','specimen');
    append(info,'h2',word);
    append(info,'div',row[1],'translation');
    append(info,'p',row[2]);
    append(info,'small',row[3]);
    if(tip) append(info,'p',tip);
    button('🔊 Nghe lại',()=>speak(word),'hear');
    button(award?'Tiếp tục →':'Về đảo',close,'continue');
    if(state.auto)speak(word);
  }
  function reward(id,word,tip){
    const first=!complete(id);
    if(first){state.done.push(id); state.xp+=5;}
    saveFarm(); render();
    wordCard(word,(first?'★ +5 · ':'')+tip,first);
  }
  function journal(){
    open();
    append(info,'h2','Sổ tay của bé');
    append(info,'p',state.book.length+' / '+rows.size+' khám phá · '+state.xp+' sao');
    append(info,'small','Chạm vào một từ để xem nghĩa và nghe lại.');
    button((state.auto?'🔊 Tắt':'🔇 Bật')+' tự đọc',()=>{state.auto=!state.auto;saveFarm();journal();},'autoRead');
    for(const w of state.book.slice().reverse()){
      const b=button((icons.get(w)||'📗')+' '+w,()=>{wordCard(w);button('Sổ tay',journal);});
      b.className='pageWord';
    }
  }

  let zone='village', herdPage=0, coastal=[], wanted='', shelf='fruits-veggies';
  const crops=courses['fruits-veggies'][1].map(r=>r[0]);
  const pets=['cow','horse','chicken','goat','sheep','duck','pig','rabbit','cat','dog','bird','turtle'];
  const shore=['shark','whale','dolphin','turtle','frog','fish','duck','bird','wave','sand','rock','sea'];

  function bonus(points=2){state.xp+=points;saveFarm();render();bells([523,784]);}
  function patch(n){
    const pot=state.beds[n];
    if(!pot){
      open();
      append(info,'h2','Luống '+(n+1));
      append(info,'small','Chọn một giống để trồng. Mỗi luống lớn lên riêng.');
      crops.forEach(word=>{
        const b=button(icons.get(word)+' '+word,()=>{
          state.beds[n]={word,step:1};saveFarm();render();
          wordCard(word,'Đã gieo giống. Quay lại luống này để tưới nước.');
        });
        b.dataset.seed=word;b.className='pageWord';
      });
      return;
    }
    const w=pot.word;
    if(pot.step<3){
      pot.step++;saveFarm();render();
      wordCard(w,pot.step===2?'Đã tưới nước! Bón phân để cây lớn.':'Cây đã lớn. Chạm vào luống để thu hoạch.');
      return;
    }
    state.food++;state.harvest[w]=(state.harvest[w]||0)+1;state.beds[n]=null;
    bonus(4);wordCard(w,'Thu hoạch +4 ★ · Đã cất vào giỏ. Bé có thể trồng giống mới!');
  }
  function care(word){
    const level=state.hearts[word]||0;
    open();
    append(info,'div',icons.get(word)||'📗','specimen');
    append(info,'h2',word);
    append(info,'p',rows.get(word)[1]+' · '+'❤️'.repeat(level)+'🤍'.repeat(3-level));
    append(info,'small',level===3?'Bạn đã thân với bé! Chọn bạn để cùng đi khắp đảo.':'Hãy chăm bạn ba lần để cùng đi khám phá.');
    button('🔊 Nghe',()=>speechBook.say(word),'sayPet');
    if(level===3){
      button(state.buddy===word?'Nghỉ ở trại':'Đi cùng bé',()=>{
        state.buddy=state.buddy===word?'':word;saveFarm();render();close();
      },'adopt');
    }else{
      const activity=level===0?'Cho uống nước':level===1?'Chơi cùng':'Cho ăn';
      button(activity,()=>{
        if(level===2 && !state.food){
          append(info,'small','Giỏ hết đồ ăn. Hái quả ở làng hoặc thu hoạch trong vườn nhé!');
          return;
        }
        if(level===2)state.food--;
        state.hearts[word]=level+1;bonus();
        wordCard(word,level===2?'Đã đủ 3 tim! Chọn lại bạn để đi cùng.':'Bạn rất vui! +1 tim');
      },'care');
    }
    if(state.auto)speechBook.say(word);
  }
  function waveRound(){
    coastal=shuffle(shore).slice(0,6);wanted=coastal[0];coastal=shuffle(coastal);
    speechBook.load(wanted).catch(()=>{});
  }
  function treasure(w){
    if(w!==wanted){
      el('goalText').textContent='Chưa đúng rồi. Nghe lại và thử tiếp nhé!';
      speechBook.say(wanted);return;
    }
    state.shells++;waveRound();bonus(3);
    wordCard(w,'Đúng rồi! +1 vỏ sò · +3 ★');
    button('🔊 Nghe từ tiếp',()=>{close();speechBook.say(wanted);},'againCoast');
  }
  function dictionary(){
    open();
    append(info,'h2','Kho từ DHCB');
    append(info,'small','Chọn chủ đề hoặc tìm bằng tiếng Anh, tiếng Việt.');
    const list=append(info,'select','');list.id='shelf';list.setAttribute('aria-label','Chủ đề từ điển');
    for(const [k,[title]] of Object.entries(courses)) list.add(new Option(title,k));
    list.value=shelf;
    const input=append(info,'input','');input.placeholder='Tìm từ…';input.id='lookup';input.type='search';
    const all=[...rows.values()];
    const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
    function draw(){
      actions.replaceChildren();
      const term=normalize(input.value.trim());
      const results=term?all.filter(r=>normalize(r[0]+' '+r[1]).includes(term)).sort((a,b)=>Number(b[0]===term)-Number(a[0]===term)):courses[shelf][1];
      if(!results.length)append(actions,'small','Chưa có từ này. Bé thử từ khác nhé.');
      if(results.length>60)append(actions,'small','Đang hiện 60 kết quả đầu. Gõ thêm để tìm chính xác hơn.');
      for(const [w,v] of results.slice(0,60)){
        const b=button('🔊 '+w+' · '+v,()=>{
          wordCard(w);if(!state.auto)speechBook.say(w);
          button('Trở lại kho từ',dictionary);
        });
        b.className='entry';b.dataset.word=w;
      }
    }
    list.onchange=()=>{shelf=list.value;input.value='';draw();};input.oninput=draw;draw();
  }
  function expansion(){
    const field=zone==='garden',ranch=zone==='ranch';
    el('story').textContent=field?'Vườn bốn mùa':ranch?'Đồng cỏ · '+(herdPage+1)+'/2':'Vịnh San Hô · 🐚 '+state.shells;
    el('goalText').textContent=field?'Gieo hạt → Tưới → Bón phân → Thu hoạch':ranch?'Chăm đủ 3 tim để có bạn đi cùng.':'Nghe tiếng Anh rồi chạm vào hình tương ứng.';
    return Array.from({length:6},(_,i)=>{
      let icon,label,fn;
      if(field){
        const pot=state.beds[i],step=pot?.step||0;
        icon=step?icons.get(pot.word):'🌱';
        label=['Gieo hạt','💧 Tưới','🌿 Bón','Thu hoạch'][step];fn=()=>patch(i);
      }else if(ranch){
        const w=pets[herdPage*6+i];icon=icons.get(w);label=w+' ♥'+(state.hearts[w]||0);fn=()=>care(w);
      }else{
        const w=coastal[i];icon=icons.get(w);label='✦ '+(i+1);fn=()=>treasure(w);
      }
      return [zone+i,17+(i%3)*33,(i<3?43:80),icon,label,fn];
    });
  }
  function enter(next){
    cancelWalk();stopVoice();zone=next;x=50;y=58;place();
    if(zone==='coast'&&!wanted)waveRound();
    map.dataset.zone=zone;
    el('otherScene').innerHTML=zone==='village'?'':landscape(zone);
    for(const b of el('zones').children)b.setAttribute('aria-pressed',String(b.dataset.zone===zone));
    el('herd').hidden=zone!=='ranch';el('coastVoice').hidden=zone!=='coast';
    render();
    if(zone==='coast')speechBook.say(wanted);
  }
  el('lexicon').onclick=()=>{cancelWalk();dictionary();};
  for(const b of el('zones').children)b.onclick=()=>enter(b.dataset.zone);
  el('herd').onclick=()=>{cancelWalk();herdPage=1-herdPage;render();};
  el('coastVoice').onclick=()=>speechBook.say(wanted);

  function endDay(){
    open();
    append(info,'div','🎁','specimen');
    append(info,'h2','Xong ngày '+state.day+'!');
    append(info,'p','Bé đã làm đủ 9 nhiệm vụ. Ngày mới có cây trồng, bạn thú và món quà khác.');
    button('Đón ngày mới ☀️',()=>{
      state.day++;state.done=[];state.stage=0;state.fish=0;state.feed=0;
      saveFarm();close();render();bells([523,659,784,1047]);
    },'tomorrow');
  }
  function capture(word){
    if(complete('wild'))return wordCard(word,'Đã kết bạn rồi!');
    open();
    append(info,'h2','Tung lưới');
    append(info,'p','Chạm đúng bạn '+icons.get(word)+' đang chạy qua bãi cỏ.');
    const line=append(info,'div','','meadowRun');
    const prey=append(line,'button',icons.get(word));prey.id='catch';
    prey.setAttribute('aria-label','Bắt bạn thú');
    prey.onclick=()=>reward('wild',word,'Bé đã kết bạn và thả bạn ấy về rừng!');
    button('Dừng cho dễ bắt',()=>{prey.style.animationPlayState='paused';prey.focus();});
  }
  function fishing(){
    if(complete('fish')) return wordCard('fish','Đã câu cá hôm nay.');
    open();append(info,'h2','Câu cá');
    const bob=append(info,'div','🎣','specimen');
    const line=append(info,'p','Chờ cá cắn câu nhé…');
    const pull=button('Chờ một chút',()=>{
      state.fish=1;reward('fish','fish','Bé có cá để cho thú cưng ăn!');
    },'pull');
    pull.disabled=true;
    actionTimer=setTimeout(()=>{
      bob.textContent='🐟';line.textContent='Cá cắn câu rồi!';
      pull.disabled=false;pull.textContent='Kéo cần!';bells([660,880]);
    },1100);
  }
  function plant(){
    if(state.stage===0){state.stage=1;reward('plot',garden(),'Đã gieo hạt. Múc nước ở suối để tưới cây.');}
    else if(state.stage===1){
      if(!complete('water'))return wordCard('water','Cây cần nước. Hãy đến suối!');
      state.stage=2;reward('grow',garden(),'Cây lớn rồi! Chạm vào luống rau để thu hoạch.');
    } else if(state.stage===2){
      state.stage=3;state.food++;reward('crop',garden(),'Đã cất rau củ vào giỏ!');
    } else wordCard(garden(),'Ngày mai mình trồng cây mới nhé!');
  }
  function feed(){
    if(!state.fish&&!state.feed)return wordCard(pet(),'Bạn đang đói. Đến chỗ cần câu để bắt cá nhé!');
    if(state.feed)return wordCard(pet(),'Bạn rất vui khi được bé vuốt ve!');
    state.feed=1;state.fish=0;reward('pet',pet(),'Bạn đã ăn no và rất vui! ❤️');
  }
  function render(){
    const goal=nextTask(), fruit=cycle(['apple','mango','banana','strawberry','grape','lemon']);
    const beast=cycle(['rabbit','bird','monkey','elephant','horse','cow','chicken','pig']);
    const gift=cycle(['flower','leaf','mushroom','tree']);
    el('score').textContent='★ '+state.xp;
    el('rank').textContent='Ngày '+state.day+' · '+state.done.length+'/9';
    el('stock').textContent='🧺 '+state.food+'  🐟 '+state.fish;
    el('story').textContent=goal?'Nhiệm vụ '+(state.done.length+1)+'/9':'🌈 Mở quà ở nhà!';
    el('goalText').textContent=goal?goal[1]:'Đón ngày mới để khám phá thêm.';
    const plotId=['plot','grow','crop','garden'][state.stage];
    objects=[
      ['pick',18,33,icons.get(fruit),complete('pick')?'Xem quả':'Hái quả',()=>{
        if(!complete('pick'))state.food++;
        reward('pick',fruit,'Một món ngon trong giỏ!');
      }],
      ['wild',86,35,icons.get(beast),complete('wild')?'Bạn thú':'Bắt thú',()=>capture(beast)],
      [plotId,19,83,['🌱','🌿',icons.get(garden()),'🪴'][state.stage],['Gieo hạt','Tưới cây','Thu hoạch','Vườn rau'][state.stage],plant],
      ['water',68,28,'🪣','Múc nước',()=>reward('water','water','Đã có nước để tưới cây!')],
      ['fish',68,80,'🎣','Câu cá',fishing],
      ['pet',87,88,icons.get(pet()),state.feed?'Vuốt ve':'Cho ăn',feed],
      ['flower',42,83,icons.get(gift),'Nhặt quà',()=>reward('flower',gift,'Món quà của khu rừng!')],
      ['home',45,28,goal?'🏡':'🎁',goal?'Nhà':'Mở quà',()=>goal?journal():endDay()]
    ];
    if(zone!=='village')objects=expansion();
    el('buddy').textContent=icons.get(state.buddy)||'';
    el('things').replaceChildren(...objects.map(o=>{
      const [id,a,b,icon,name]=o;
      const node=document.createElement('button');
      node.className='thing'+(id===(goal?.[0]||'home')?' focus':'');
      node.dataset.id=id;node.style.left=a+'%';node.style.top=b+'%';
      append(node,'i',icon);append(node,'b',name);
      node.onclick=e=>{e.stopPropagation();walk(a,b>65?b-13:b+12,o);};
      return node;
    }));
  }
  function place(){
    hero.style.left=x+'%';hero.style.top=y+'%';
  }
  function walk(a,b,o){
    cancelAnimationFrame(walking);
    a=Math.max(6,Math.min(94,a));b=Math.max(18,Math.min(95,b));
    const route=[];
    if(zone==='village'&&(x<=72)!==(a<=72))route.push([x<=72?61:83,52],[a<=72?61:83,52]);
    if(zone==='village'&&a>61&&a<80&&(b<46||b>57)){a=a<73?59:81;}
    route.push([a,b]);
    hero.className='walk';
    let t0;
    function step(now){
      const [dx,dy]=route[0];
      const d=Math.hypot(dx-x,dy-y);
      const speed=Math.min(60,now-(t0??now))*0.105;
      t0=now;
      if(reduced||d<1||speed>=d){x=dx;y=dy;route.shift();}
      else {x+=(dx-x)*speed/d;y+=(dy-y)*speed/d;}
      place();
      if(route.length){walking=requestAnimationFrame(step);return;}
      hero.className='';
      if(o)o[5]();
    }
    walking=requestAnimationFrame(step);
  }
  map.onclick=e=>{
    const rect=map.getBoundingClientRect();
    walk(100*(e.clientX-rect.left)/rect.width,100*(e.clientY-rect.top)/rect.height);
  };
  function nearby(){
    const o=objects.slice().sort((a,b)=>Math.hypot(a[1]-x,a[2]-y)-Math.hypot(b[1]-x,b[2]-y))[0];
    walk(o[1],o[2]>65?o[2]-13:o[2]+12,o);
  }
  el('near').onclick=nearby;
  document.addEventListener('keydown',e=>{
    if(el('island').hidden||card.open||e.altKey||e.ctrlKey||e.metaKey)return;
    const dir={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,-6],ArrowDown:[0,6]}[e.key];
    if(dir){e.preventDefault();walk(x+dir[0],y+dir[1]);}
    if(e.key.toLowerCase()==='e')nearby();
  });
  function cancelWalk(){cancelAnimationFrame(walking);hero.className='';}
  el('journal').onclick=()=>{cancelWalk();journal();};
  el('quests').onclick=()=>{
    cancelWalk();el('island').hidden=true;el('arcade').hidden=false;el('best').hidden=false;
    voyage();window.scrollTo(0,0);
  };
  el('home').onclick=()=>{
    stopHunt();stopVoice();
    if(window.speechSynthesis)speechSynthesis.cancel();
    el('arcade').hidden=true;el('island').hidden=false;el('best').hidden=true;render();
  };
  const trees=[];
  for(let j=0;j<2;j++)for(let i=0;i<16;i++){
    const a=i*61+(j?0:-20);
    if((a>547&&a<720)||(j&&a>300&&a<540))continue;
    trees.push('<use href="#oak" transform="translate('+a+' '+(j?660+i%3*8:58+i%3*11)+') scale('+(0.7+i%3*.09)+')"/>');
  }
  el('grove').innerHTML=trees.join('');
  el('best').hidden=true;
  enter('village');
})();
