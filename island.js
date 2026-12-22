'use strict';
(() => {
  const $=el, V=DHCBVoice, map=$('map'), hero=$('hero'), card=$('card'), info=$('info'), actions=$('actions');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zones=['Vườn nhà','Đồng cỏ','Rừng tiên','Bờ biển'];
  const sprites=['hero','cat','dog','rabbit','duck','sheep','cow','horse','goat','chicken','pig','bird',
    'fox','deer','bear','frog','turtle','dolphin','basket','seed','water','fishing','treasure','butterfly'];
  // Actual cell edges in the hand-aligned 1536 × 1024 sprite sheet.
  const edges=[[1,259,509,764,1020,1270,1535],[1,275,517,766,1014,1276,1535],
    [1,265,501,757,1003,1265,1535],[1,259,510,759,1001,1270,1535]];
  const heights=[1,285,521,774,1023];
  const icons=Object.fromEntries([...wildlife].map(([r,v])=>[r[0],v.icon]));
  Object.assign(icons,{apple:'🍎',water:'💧',fish:'🐟',egg:'🥚',milk:'🥛',cheese:'🧀',wool:'🧶',chick:'🐤',honey:'🍯',bee:'🐝',
    feather:'🪶',hay:'🌾',wheat:'🌾',rice:'🌾',bean:'🫘',pea:'🫛',eggplant:'🍆',chili:'🌶️',spinach:'🥬',cabbage:'🥬',
    peanut:'🥜',ginger:'🫚',radish:'🌱',broccoli:'🥦',sunflower:'🌻',peach:'🍑',cherry:'🍒',pear:'🍐',coconut:'🥥',
    soup:'🍲',juice:'🧃',salad:'🥗',cake:'🍰',bread:'🍞',pie:'🥧',sandwich:'🥪',food:'🥣',grass:'🌾',lime:'🍋‍🟩',
    shell:'🐚',starfish:'⭐',coral:'🪸',pearl:'🦪',crab:'🦀',shrimp:'🦐',octopus:'🐙',seal:'🦭',whale:'🐋',shark:'🦈',
    owl:'🦉',squirrel:'🐿️',panda:'🐼',hedgehog:'🦔',parrot:'🦜',swan:'🦢',wolf:'🐺',goose:'🪿',rooster:'🐓',
    lighthouse:'🗼',boat:'⛵',island:'🏝️',net:'🥅',barn:'🏠',home:'🏡',farm:'🏡',gift:'🎁',flower:'🌸',garden:'🪴',
    rain:'🌧️',rainbow:'🌈',feed:'🥣',brush:'🪮','water plants':'🚿',clean:'🫧',listen:'🎧',book:'📖',seedling:'🌿',bucket:'🪣'});
  const relics='starfruit sack bamboo drum watermelon cakeleaf sword boat drop coins scroll feather sage king eagle wolf swan fish rice bean house leaf star tome'.split(' ');
  Object.assign(icons,{rock:'🪨',brick:'🧱',tree:'🌳',sky:'🌤️',moon:'🌙',elephant:'🐘',crab:'🦀'});
  const props='pot donkey hat bow mirror bread carpet crown yarn harp statue fire plow shoe needle key hammer rose apple tree cage flower hourglass moon'.split(' ');
  Object.assign(icons,{camel:'🐪',kangaroo:'🦘',blanket:'🧣',necklace:'📿',insect:'🦟',mountain:'⛰️',
    mouse:'🐭',tiger:'🐅',monkey:'🐒',snake:'🐍',grape:'🍇',onion:'🧅',lettuce:'🥬',pumpkin:'🎃'});
  const paths={
    tales:'M12 2l2.6 6.4 7 .6-5.3 4.6 1.6 7-5.9-3.8-5.9 3.8 1.6-7L2.4 9l7-.6Z',
    hint:'M9 18h6m-5 4h4m-5-7C2 9 7 2 12 2s10 7 3 13',
    book:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1z M12 5v15',
    phones:'M3 17v-5a9 9 0 1 1 18 0v5 M3 13h4v7H5q-2 0-2-2z M21 13h-4v7h2q2 0 2-2z',
    bag:'M5 9h14q1 0 2 11H3Q4 9 5 9z M8 11V7a4 4 0 0 1 8 0v4 M9 15h6',
    trophy:'M7 3h10v6a5 5 0 0 1-10 0z M7 5H2q0 7 6 7 M17 5h5q0 7-6 7 M12 14v6 M8 21h8',
    map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17 M15 5v17'
  };
  const crops=('carrot corn tomato pumpkin potato cucumber lettuce watermelon strawberry pineapple '+
    'onion garlic mushroom eggplant broccoli cabbage pea chili wheat rice bean spinach peanut ginger radish sunflower '+
    'apple mango banana grape lemon lime avocado peach cherry pear coconut').split(' ');
  const fruit='apple mango banana strawberry grape lemon pear peach cherry coconut pineapple watermelon avocado lime'.split(' ');
  const forest='fox deer rabbit butterfly frog bird bear squirrel owl hedgehog panda monkey elephant bee parrot wolf'.split(' ');
  const shore='turtle dolphin seal starfish whale octopus crab shrimp shark'.split(' ');
  const produce={
    cat:['fish food','heart'], dog:['food','heart'], rabbit:['carrot lettuce cabbage grass','heart'],
    duck:['corn rice food','egg'], sheep:['grass hay','wool'], cow:['grass hay','milk'],
    horse:['apple carrot hay grass','heart'], goat:['grass hay','milk'], chicken:['corn rice food','egg'],pig:['apple pumpkin carrot food','heart']
  };
  const pets=Object.keys(produce);
  const recipes=[['juice','apple'],['soup','carrot'],['salad','lettuce tomato'],['bread','wheat'],['cheese','milk'],
    ['pie','pumpkin egg'],['cake','milk egg strawberry'],['sandwich','bread cheese']];
  const goals=[
    ['pick',0,'Hái quả ở vườn nhà'],['plant',0,'Chọn hạt và trồng cây'],['water',0,'Múc nước bên suối'],
    ['grow',0,'Tưới cho cây lớn'],['crop',0,'Thu hoạch nông sản'],['fish',3,'Câu cá trên cầu gỗ'],
    ['pet',1,'Cho một bạn thú ăn'],['care',1,'Chải lông cho bạn vừa ăn'],['wild',2,'Bắt và thả một bạn rừng'],
    ['flower',2,'Nhặt quà giữa rừng'],['beach',3,'Mở rương bằng tai thính'],['cook',0,'Làm món ngon ở nhà']
  ];
  const state=Object.assign({day:1,xp:0,done:[],book:[],zone:0,auto:true,watering:0,plots:[null,null,null],bag:{},
    fed:[],groomed:[],love:{},friend:'',picked:0,met:[],finds:0,sea:0,lessons:0,stars:[],recipes:[]},read('farm2',{}));
  const s=state;
  const saveIt=()=>save('farm2',s);
  const has=id=>s.done.includes(id);
  function next(){
    const goal=goals.find(([id])=>!has(id));
    // Plants can stay in the soil overnight. Help clear space before sowing.
    if(goal?.[0]==='plant'&&s.plots.every(Boolean)){
      if(s.plots.some(p=>p.ready))return ['crop',0,'Thu hoạch để trống một luống'];
      return s.watering?['grow',0,'Tưới cây từ hôm qua']:['water',0,'Múc nước bên suối'];
    }
    return goal;
  }
  const stock=w=>s.bag[w]||0;
  const add=(w,n=1)=>{s.bag[w]=stock(w)+n;};
  const cycle=(list,ix=0)=>list[(s.day-1+ix)%list.length];
  if(!s.version){
    if(s.stage===1||s.stage===2)s.plots[0]={word:cycle(['carrot','corn','pumpkin','tomato']),ready:s.stage===2};
    if(has('water'))s.watering=3;
    s.done=s.done.map(k=>k==='plot'?'plant':k);
    if(s.feed)s.fed.push(cycle(['cat','dog']));
    if(s.food)add('apple',s.food);
    if(s.fish)add('fish',s.fish);
    s.version=4;saveIt();
  }
  let objects=[],actionTimer;
  const clean=()=>{clearTimeout(actionTimer); V.stop();};
  function node(parent,tag,text='',cls=''){
    const n=document.createElement(tag); n.className=cls;n.textContent=text;parent.append(n);return n;
  }
  function symbol(n,name){
    n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
  }
  document.querySelectorAll('[data-symbol]').forEach(n=>symbol(n,n.dataset.symbol));
  function picture(parent,key,cls=''){
    const id=sprites.indexOf(key), item=node(parent,'i','', 'sprite '+cls);
    item.setAttribute('aria-hidden','true');
    if(IslandCast.attach(item,key,parent))return item;
    if(parent.classList.contains('thing')&&World3D.hasProp(key)){
      item.classList.add('meshProp');item.dataset.mesh=key;
    }
    const prop=props.includes(key)?props.indexOf(key):relics.indexOf(key);
    if(props.includes(key))item.classList.add('newProp');
    if(prop!==-1){
      item.classList.add('relic');
      item.style.setProperty('--pos',(prop%6)*20+'% '+Math.floor(prop/6)*100/3+'%');
      return item;
    }
    if(id<0){item.classList.add('emoji');item.textContent=icons[key]||'📖';return item;}
    const a=id%6,b=Math.floor(id/6),left=edges[b][a],top=heights[b];
    const w=edges[b][a+1]-left,h=heights[b+1]-top,d=Math.max(w,h);
    const pct=v=>v*100+'%';
    item.style.setProperty('--inset',pct((1-h/d)/2)+' '+pct((1-w/d)/2));
    item.style.setProperty('--size',pct(1536/w)+' '+pct(1024/h));
    item.style.setProperty('--pos',pct(left/(1536-w))+' '+pct(top/(1024-h)));
    return item;
  }
  card.addEventListener('close',IslandCast.schedule);
  picture($('avatar'),'hero');
  function button(label,fn,id='',cls='',parent=actions){
    const b=node(parent,'button',label,cls);
    if(id)b.id=id;
    b.onclick=fn;return b;
  }
  const grid=()=>node(info,'div','','tileSet');
  function tile(box,w,label,fn){
    const b=button('',fn,'','',box);picture(b,w);node(b,'span',label);b.dataset.word=w;return b;
  }
  const motion=islandMotion({map,hero,reduced,nearby,change,
    blocked:()=>card.open||$('island').hidden,
    onTravel:(x,y)=>storyMode.touch(x,y)
  });
  const stopWalk=motion.stop,place=motion.place;
  function close(){clean();card.close();}
  $('dismiss').onclick=close;card.oncancel=clean;
  function open(title,image,wide=false){
    stopWalk();clean();info.replaceChildren();actions.replaceChildren();
    card.className=wide?'wide':'';
    if(image)picture(info,image,'specimen');
    node(info,'h2',title).id='cardTitle';
    if(!card.open)card.showModal();
    card.scrollTop=0;
  }
  const note=(str,cls='')=>node(info,'p',str,cls);
  const status=()=>{const n=node(info,'small');n.id='voiceStatus';n.setAttribute('aria-live','polite');return n;};
  function remember(w){
    if(!s.book.includes(w)){s.book.push(w);saveIt();}
  }
  function showWord(w,tip='',back,backText='Quay lại'){
    const [word,vi,en,tr,ipa,level]=V.row(w);
    open(word,w);remember(word);
    if(ipa)node(info,'small',ipa+(level?'  ·  '+level:''));
    node(info,'div',vi,'translation');note(en,'example');node(info,'small',tr);
    if(tip)note(tip,'prize');
    const msg=status();
    button('▶ Nghe từ',()=>V.say(word,'word',msg),'hear');
    button('Nghe chậm',()=>V.say(word,'word',msg,.75),'slow','muted');
    button('Nghe câu',()=>V.say(word,'sentence',msg),'sentence','muted');
    if(back)button(backText,back,'back','muted');
    button('Tiếp tục ➜',close,'continue');
    if(s.auto)V.say(word,'both',msg);
  }
  function reward(id,w,tip,back,backText){
    const first=id&&!has(id);
    if(first){s.done.push(id);s.xp+=5;bells([523,659,784]);}
    saveIt();render();showWord(w,(first?'★ +5  ·  ':'')+tip,back,backText);
  }
  function pick(){
    const w=cycle(fruit,s.picked++);add(w);
    reward('pick',w,'Đã cất vào giỏ. Chạm giỏ để xem món có thể nấu.');
  }
  function water(){
    s.watering=3;
    reward('water','water','Đã đầy bình! Tưới được 3 luống.',()=>change(0),'Về vườn');
  }
  function plant(i){
    const plot=s.plots[i];
    if(!plot){
      open('Chọn giống cây','',true);
      note('Luống '+(i+1)+' · '+crops.length+' loại. Trồng rồi múc nước để tưới nhé.');
      const box=grid();
      for(const w of crops)tile(box,w,V.row(w)[1],()=>{
        s.plots[i]={word:w,ready:false};
        reward('plant',w,'Đã trồng ở luống '+(i+1)+(s.watering?'. Chạm vào cây để tưới.':'. Đến suối múc nước nhé!'));
      });
    }else if(plot.ready){
      s.plots[i]=null;add(plot.word,2);
      reward('crop',plot.word,'Thu được 2 phần. Luống đất đã sẵn sàng để trồng tiếp!',()=>plant(i),'Trồng tiếp');
    }else if(!s.watering){
      showWord('water','Cây cần nước để lớn.',water,'Múc nước');
    }else{
      plot.ready=true;s.watering--;
      reward('grow',plot.word,'Cây đã lớn! Chạm lại để thu hoạch.',()=>plant(i),'Thu hoạch');
    }
  }
  function animal(w){
    const label=V.row(w)[1], [menu,product]=produce[w];
    const feed=menu.split(' '), fed=s.fed.includes(w), happy=s.groomed.includes(w);
    open(label,w);note('Thân thiết  ♥ '+(s.love[w]||0));
    const msg=status();button('▶ '+w,()=>V.say(w,'word',msg),'hear','alt');
    if(s.auto)V.say(w,'word',msg);
    if(!fed){
      note('Bạn ấy đói rồi! Chọn món ăn cho bạn nhé.');
      const box=grid();
      for(const food of feed){
        const free=['grass','hay','food'].includes(food);
        const b=tile(box,food,V.row(food)[1]+(free?' · Có sẵn':' ×'+stock(food)),()=>{
          if(!free)add(food,-1);
          s.fed.push(w); remember(food);
          reward('pet',w,'Bạn đã ăn no. Giờ thì chải lông nhé!',()=>animal(w),'Chăm sóc');
        });
        b.disabled=!free&&!stock(food);
      }
    }else if(!happy){
      note('Bạn vừa ăn xong. Giúp bạn sạch sẽ nào!');
      button('Chải lông',()=>{
        s.groomed.push(w);s.love[w]=(s.love[w]||0)+1;
        if(!s.friend)s.friend=w;
        if(product!=='heart')add(product);
        reward('care',product==='heart'?w:product,'Thêm 1 tim thân thiết! '+(product==='heart'?'Bạn có thể đi theo bé.':'Bạn tặng bé '+V.row(product)[1]+'.'),()=>animal(w),'Rủ đi cùng');
      },'groom');
    }else{
      note('Bạn rất vui. Hẹn bé ngày mai nhé!');
      button(s.friend===w?'Cho bạn nghỉ':'Rủ đi cùng',()=>{s.friend=s.friend===w?'':w;saveIt();close();render();},'buddy');
    }
    button('Thẻ từ',()=>showWord(w,'',()=>animal(w)),'','muted');
  }
  function cook(){
    open('Bếp của bé','',true);
    note('Đã làm '+s.recipes.length+' / '+recipes.length+' món. Mỗi món dùng 1 phần mỗi nguyên liệu.');
    for(const [meal,needs] of recipes){
      const foods=needs.split(' '), ok=foods.every(w=>stock(w)>0);
      const b=button('',()=>{
        if(!ok){
          const missing=foods.find(w=>!stock(w));
          const ranch=['egg','milk'].includes(missing);
          showWord(missing,ranch?'Chăm sóc '+(missing==='milk'?'bò hoặc dê':'gà hoặc vịt')+' để được tặng nguyên liệu.':
            crops.includes(missing)?'Trồng hoặc hái ở vườn nhà để lấy nguyên liệu.':'Làm món này trước trong bếp nhé.',cook,'Về bếp');
          return;
        }
        foods.forEach(w=>add(w,-1));add(meal);
        if(!s.recipes.includes(meal)){s.recipes.push(meal);s.xp+=2;}
        reward('cook',meal,'Món ngon đã vào giỏ của bé!',cook,'Về bếp');
      },'','indexRow',info);
      b.dataset.meal=meal;picture(b,meal);
      const name=node(b,'span',V.row(meal)[1]);node(name,'small',foods.map(w=>V.row(w)[1]+' ×'+stock(w)).join('  ·  '));
      node(b,'b',ok?'Nấu ➜':'Tìm');
    }
    button('Về vườn',()=>change(0),'','muted');
  }
  function inventory(){
    open('Giỏ đồ','',true);
    note('Nước tưới '+s.watering+'/3   ·   '+s.groomed.length+'/'+pets.length+' bạn được chăm sóc hôm nay');
    const box=grid();
    for(const [w,n] of Object.entries(s.bag))if(n>0)tile(box,w,w+' ×'+n,()=>showWord(w,'',inventory,'Giỏ đồ'));
    if(!box.children.length)note('Hái một quả ở vườn để bỏ vào giỏ nhé!');
    button('Vào bếp',cook,'kitchen');button('Đến đồng cỏ',()=>change(1),'','alt');
  }
  function home(){
    if(next())return cook();
    open('Xong ngày '+s.day+'!','treasure');
    note('Đã hoàn tất '+goals.length+' nhiệm vụ. Bé nhận thêm 10 sao khi đón ngày mới. Cây đang trồng và đồ trong giỏ sẽ vẫn ở đây.');
    button('Đón ngày mới',()=>{
      Object.assign(s,{day:s.day+1,xp:s.xp+10,done:[],fed:[],groomed:[],picked:0,finds:0,met:[],sea:0,lessons:0});
      change(0);bells([523,659,784,1047]);
    },'tomorrow');
    button('Vào bếp',cook,'','muted');
  }
  function capture(w){
    open('Tung lưới');
    note('Chạm vào '+V.row(w)[1]+' đang chạy qua bãi cỏ!');
    const run=node(info,'div','','meadowRun land');run.dataset.zone=2;
    const prey=button('',()=>{
      s.met.push(w);reward('wild',w,'Đã kết bạn và thả bạn về rừng! Bạn khác đến rồi.');
    },'catch','',run);
    picture(prey,w);prey.setAttribute('aria-label','Bắt bạn thú');
    const msg=status();if(s.auto)V.say(w,'word',msg);
    button('Dừng cho dễ bắt',()=>{prey.style.animationPlayState='paused';prey.focus();});
  }
  function fishing(){
    open('Câu cá','fishing');
    const n=note('Chờ phao nhúc nhích nhé…');
    const pull=button('Đợi một chút',()=>{
      add('fish');reward('fish','fish','Đã cất cá vào giỏ! Mèo thích món này lắm.',()=>change(1),'Đến đồng cỏ');
    },'pull');
    pull.disabled=true;
    actionTimer=setTimeout(()=>{
      n.textContent='Cá cắn câu rồi!';pull.disabled=false;pull.textContent='Kéo cần!';bells([660,880]);
    },850+Math.random()*850);
  }
  const regional=[
    [...crops,'water','tree','garden','seed','flower','juice','milk','egg','cake','bread','cheese','pie','soup'],
    [...pets,'bird','grass','milk','egg','wool','hay','chick','feather','rooster','goose'],
    [...forest,'leaf','tree','flower','mushroom','grass','rainbow','nest'],
    [...shore,'fish','shell','boat','sea','sand','island','wave','coral','pearl']
  ];
  function lesson(list,treasure=false){
    const missed=new Set(), count=Math.min(3,list.length);
    const review=new Set(s.stars),seen=new Set(s.book);
    const priority=w=>review.has(w)?2:!seen.has(w)?1:0;
    const questions=shuffle(list).sort((a,b)=>priority(b)-priority(a)).slice(0,count);
    let round=0;
    function challenge(){
      const w=questions[round], [word,vi]=V.row(w);
      open((treasure?'Mở rương':'Tai thính')+'  ·  '+(round+1)+'/'+count);
      note('Nghe rồi chọn hình hoặc nghĩa đúng.');
      const msg=status(), box=grid();
      const options=shuffle([w,...shuffle(list.filter(v=>v!==w&&V.row(v)[1]!==vi)).slice(0,2)]);
      const hint=note('','hintText');
      for(const choice of options){
        const b=tile(box,choice,V.row(choice)[1],()=>{
          if(choice!==w){
            b.disabled=true;b.classList.add('bad');missed.add(w);
            if(!s.stars.includes(w))s.stars.push(w);
            saveIt();hint.textContent='Thử lại nhé! '+word+' là '+vi+'.';
            V.say(w,'word',msg,.8);return;
          }
          if(!missed.has(w))s.stars=s.stars.filter(item=>item!==w);
          remember(w);saveIt();bells([587,784]);round++;
          const finish=round===count;
          if(finish){
            s.lessons++;
            if(s.lessons<=5)s.xp+=3;
            if(treasure&&!has('beach')){s.done.push('beach');s.xp+=5;add('pearl');}
            saveIt();render();
          }
          showWord(w,finish?'Đủ '+count+' từ! '+(s.lessons<=5?'★ +3  ':'')+(treasure?'Mở được rương rồi! ':'')+
            (missed.size?'Sổ tay đã đánh dấu '+missed.size+' từ cần ôn.':'Bé nghe giỏi quá!'):'Đúng rồi! '+round+' / '+count,
            finish?()=>lesson(list):challenge,finish?'Nghe tiếp':'Câu tiếp ➜');
          if(!finish)$('continue').remove();
        });
      }
      button('▶ Nghe lại',()=>V.say(w,'word',msg),'hear');
      button('Gợi ý',()=>{hint.textContent=word+'  ·  '+V.row(w)[2];},'hintWord','muted');
      V.say(w,'word',msg);
    }
    challenge();
  }
  function listening(){
    open('Tai thính','listen');
    note('Chọn vùng và tìm đúng 3 từ được đọc. Nếu chưa nghe rõ, bé có thể nghe lại.');
    const box=grid();
    zones.forEach((z,i)=>tile(box,['seed','cow','fox','turtle'][i],z,()=>lesson(regional[i])));
    if(s.stars.length)button('Ôn lại '+s.stars.length+' từ',practiceStars);
    button('Giọng đọc · '+V.voice,settings,'','muted');
  }
  async function practiceStars(){
    if(s.stars.some(w=>!V.row(w))){
      const panel=$('cardTitle');
      try{await V.family();}catch{note('Chưa tải được từ điển. Thử lại nhé!');return;}
      if(!card.open||panel!==$('cardTitle'))return;
    }
    const pool=[...new Set([...s.stars,...regional[s.zone]])].filter(w=>V.row(w));
    lesson(pool);
  }
  function settings(){
    open('Giọng đọc','listen');
    note('Chọn một giọng để nghe thử từ “water”.');
    const net=button('',()=>{
      V.online(!V.connected);
      net.textContent=V.connected?'Tắt kho DHCB':'Bật kho DHCB';
      V.say('water','word',msg);
    },'onlineVoice','muted',node(info,'div','','toolLine'));
    net.textContent=V.connected?'Tắt kho DHCB':'Bật kho DHCB';
    const set=grid(),msg=status();
    for(const [key,title] of Object.entries(V.voices)){
      const b=button(title,()=>{
        V.choose(key);
        for(const opt of set.children)opt.classList.toggle('picked',opt===b);
        V.say('water','word',msg);
      },'','',set);
      if(key===V.voice)b.className='picked';
    }
    node(info,'small','Bật kho để nghe giọng DHCB đọc từ. Nếu thiếu bản thu hoặc mất mạng, game dùng giọng dự phòng. Câu mẫu dùng giọng tổng hợp.');
    const toggle=button('',()=>{s.auto=!s.auto;saveIt();update();},'autoRead','alt');
    const update=()=>toggle.textContent=(s.auto?'Tắt':'Bật')+' tự đọc thẻ';
    update();button('Sổ tay',()=>journal());
  }
  const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
  let view='seen',query='',offset=0;
  function journal(reset=false){
    if(reset){view='seen';query='';offset=0;}
    open('Sổ tay khám phá','',true);
    note(s.book.length+' từ đã gặp  ·  '+s.stars.length+' cần ôn  ·  '+s.xp+' sao');
    const line=node(info,'div','','toolLine');
    const input=node(line,'input');input.type='search';input.placeholder='Tìm từ tiếng Anh hoặc Việt';input.value=query;
    input.setAttribute('aria-label',input.placeholder);
    const filter=node(line,'select');filter.setAttribute('aria-label','Bộ từ');
    const option=(v,t)=>filter.add(new Option(t,v));
    option('seen','Đã gặp');option('isle','Trên đảo');option('review','Cần ôn');
    option('all','Cùng bố mẹ · Tất cả');
    for(const [key,[title]] of Object.entries(courses))option(key,title);
    filter.value=view;
    const box=node(info,'div');box.id='listing';
    const pages=node(info,'div','','toolLine');
    button('Giọng đọc · '+V.voice,settings,'chooseVoice','alt');
    button('Luyện nghe',listening,'','muted');
    let active=[];
    function display(){
      const q=norm(query.trim());
      const rows=q?active.filter(r=>norm(r[0]+' '+r[1]).includes(q)).sort((a,b)=>
        Number(norm(b[0])===q)-Number(norm(a[0])===q)||Number(norm(b[0]).startsWith(q))-Number(norm(a[0]).startsWith(q))):active;
      box.replaceChildren();pages.replaceChildren();box.scrollTop=0;
      const size=20;
      for(const [word,meaning,,,ipa] of rows.slice(offset,offset+size)){
        const b=button('',()=>showWord(word,'',()=>journal(),'Sổ tay'),'','indexRow',box);
        picture(b,word);
        const title=node(b,'span',word+(ipa?'  '+ipa:''));
        node(title,'small',meaning);node(b,'b','▶');
      }
      if(!rows.length)node(box,'p',view==='seen'&&!q?'Hãy khám phá trên bản đồ hoặc chọn bộ “Trên đảo”.':'Chưa có từ phù hợp.');
      if(offset)button('‹',()=>{offset-=size;display();},'','',pages);
      node(pages,'small',(rows.length?(offset+1)+'–'+Math.min(offset+size,rows.length)+' / ':'')+rows.length+' từ');
      if(offset+size<rows.length)button('›',()=>{offset+=size;display();},'','',pages);
      if(rows.length>=3)button('Nghe đố',()=>lesson(rows.map(r=>r[0])),'','',pages);
    }
    let familyOpen=view==='all'&&V.rows.length>V.core;
    async function select(allow=false){
      const key=view;
      if(key==='all'&&!familyOpen&&!allow){
        active=[];pages.replaceChildren();box.replaceChildren();
        node(box,'p','Từ điển mở rộng có cả chủ đề dành cho người lớn. Hãy cùng bố mẹ chọn từ để học.');
        button('Mở từ điển cùng bố mẹ',()=>select(true),'familyOpen','big',box);
        return;
      }
      const list=key==='seen'?[...s.book].reverse():key==='review'?s.stars:key==='isle'?[...new Set(regional.flat())]:null;
      if(key==='all'||list?.some(w=>!V.row(w))){
        box.textContent='Đang mở từ điển…';
        try{await V.family();familyOpen=true;}
        catch{box.replaceChildren();node(box,'p','Chưa tải được từ điển mở rộng.');button('Thử lại',()=>select(true),'','',box);return;}
        if(key!==view||!box.isConnected)return;
      }
      active=list?list.map(V.row).filter(Boolean):key==='all'?V.rows:courses[key][1].map(r=>V.row(r[0]));
      display();
    }
    input.oninput=()=>{
      query=input.value;offset=0;
      if(view==='seen'&&query&&!s.book.length){filter.value=view='isle';select();}
      else if(view!=='all'||familyOpen)display();
    };
    filter.onchange=()=>{view=filter.value;if(view==='all')familyOpen=false;query=input.value='';offset=0;select();};
    select();
  }
  const storyMode=createStories({map,hero,motion,reduced,open,close,clean,node,button,picture,info,
    V,setObjects:list=>{objects=list;},render,approach,
    reward:n=>{s.xp+=n;saveIt();$('score').textContent='★ '+s.xp;}});
  $('tales').onclick=storyMode.library;
  if(location.hash?.startsWith('#truyen')){
    const entry=()=>storyMode.launch(location.hash);
    window.addEventListener('load',entry,{once:true});
  }
  function render(){
    const goal=next();
    $('score').textContent='★ '+s.xp;
    $('rank').textContent='Ngày '+s.day;
    $('story').textContent=s.done.length+'/'+goals.length+' nhiệm vụ';
    $('daybar').max=goals.length;$('daybar').value=s.done.length;
    $('goalText').textContent=goal?goal[2]:'Mở quà ở nhà!';
    $('go').textContent=goal?(goal[1]!==s.zone?'Đến '+zones[goal[1]]:'Đi ngay'):'Mở quà';
    $('stock').replaceChildren();symbol(node($('stock'),'i'),'bag');$('stock').firstChild.dataset.symbol='bag';
    node($('stock'),'span','Giỏ · '+Object.values(s.bag).reduce((a,b)=>a+b,0));
    $('escort').replaceChildren();if(s.friend)picture($('escort'),s.friend);
    map.dataset.zone=s.zone;map.setAttribute('aria-label',zones[s.zone]);
    $('zones').replaceChildren();
    zones.forEach((title,i)=>{
      const b=button('',()=>change(i),'',i===(goal?.[1]??0)&&i!==s.zone?'target':'',$('zones'));
      node(b,'span','','land').dataset.zone=i;node(b,'b',title);
      b.setAttribute('aria-pressed',i===s.zone?'true':'false');b.dataset.area=i;
    });
    const things=$('things');things.replaceChildren();objects=[];
    const aim=goal?.[0]||'home';
    let target;
    function put(id,a,b,icon,label,fn,match=id===aim,alive=false){
      const o={a,b,fn,id};objects.push(o);
      const focus=match&&!target;
      if(focus)target=o;
      const btn=button('',e=>{e.stopPropagation();approach(o);},'',
        'thing'+(focus?' focus':'')+(alive?' alive':'')+(!icon?' base':''),things);
      btn.dataset.id=id;btn.style.left=a+'%';btn.style.top=b+'%';
      btn.style.setProperty('--delay',-objects.length*.46+'s');
      if(icon)picture(btn,icon);
      node(btn,'b',label);
    }
    if(s.zone===0){
      put('pick',19,34,cycle(fruit,s.picked)==='apple'?'basket':cycle(fruit,s.picked),'Hái quả',pick);
      put('home',60,30,goal?null:'treasure',goal?'Vào bếp':'Mở quà',home,['home','cook'].includes(aim));
      put('water',87,36,'water','Nước '+s.watering+'/3',water);
      s.plots.forEach((p,i)=>{
        const action=!p?'plant':p.ready?'crop':'grow';
        const label=!p?'Trồng cây':p.ready?'Thu hoạch':'Tưới cây';
        put('plot'+i,16+i*23,84,!p?'seed':p.ready?p.word:'seedling',label,()=>plant(i),aim===action);
      });
      const visitor=cycle(['dog','rabbit','duck','cat']);
      if(visitor!==s.friend)put('visitor',68,56,visitor,'Bạn nhỏ',()=>animal(visitor),false,true);
      put('fishLocal',86,83,'fishing','Câu cá',fishing,false);
    }else if(s.zone===1){
      pets.forEach((pet,i)=>{
        const fed=s.fed.includes(pet),happy=s.groomed.includes(pet);
        put(pet,11+(i%5)*19.5,i<5?42:81,pet,(happy?'♥ ':'')+V.row(pet)[1].replace(/^con /,''),
          ()=>animal(pet),aim==='pet'&&!fed||aim==='care'&&fed&&!happy,true);
      });
    }else if(s.zone===2){
      for(const [i,[a,b]] of [[16,37],[42,37],[84,43],[31,81],[68,81]].entries()){
        const w=cycle(forest,i+s.met.length);
        put('wild'+i,a,b,w,'Bắt thú',()=>capture(w),aim==='wild',true);
      }
      const gift=cycle(['flower','leaf','mushroom','honey','nest','feather','tree'],s.finds);
      put('flower',64,36,gift,'Nhặt quà',()=>{
        s.finds++;add(gift);reward('flower',gift,'Món quà từ khu rừng đã vào giỏ!');
      });
      put('forestLesson',49,92,'book','Tai thính',()=>lesson(regional[2]));
    }else{
      const seaWord=cycle(shore,s.sea);
      put('fish',89,56,'fishing','Câu cá',fishing);
      put('beach',24,41,'treasure','Mở rương',()=>lesson(regional[3],true));
      put('tower',54,31,null,'Hải đăng',()=>showWord('lighthouse','Từ trên cao, bé nhìn thấy cả hòn đảo!'));
      put('shore',85,86,seaWord,'Gặp bạn',()=>{
        s.sea++;saveIt();render();showWord(seaWord,'Bạn mới ở biển đã vào sổ tay.');
      },false,true);
      const shell=cycle(['shell','starfish','coral','pearl'],s.sea);
      put('shell',56,82,shell,'Nhặt quà',()=>{s.sea++;add(shell);saveIt();render();showWord(shell,'Nhặt được một món quà bờ biển.');});
      put('beachLesson',23,81,'boat','Tai thính',()=>lesson(regional[3]));
    }
    return target;
  }
  function change(area){
    if(storyMode.active())return;
    close();s.zone=area;motion.reset();saveIt();render();place();
    if(!reduced)map.animate([{opacity:.55,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],{duration:300});
  }
  function approach(o){
    if(storyMode.active()){
      const beside=!['find','carry','race'].includes(map.dataset.action);
      const a=beside?o.a+(o.a<46?12:-12):o.a;
      const b=beside?Math.min(90,o.b+12):o.b;
      motion.walk(a,b,()=>{if(objects.includes(o))o.fn();});
      return;
    }
    let a=o.a,b=o.b>60?o.b-13:Math.max(54,o.b+21);
    if(o.id==='visitor'){a=53;b=58;}
    if(s.zone===0&&a>74){a=75;b=o.b>60?68:44;}
    if(s.zone===3&&a>72){a=71;b=o.b>65?76:55;}
    motion.walk(a,b,()=>{if(objects.includes(o))o.fn();});
  }
  function nearby(){
    const dist=o=>motion.dist(o.a,o.b);
    const closest=objects.filter(o=>!o.disabled).sort((a,b)=>dist(a)-dist(b))[0];
    if(closest)approach(closest);
  }
  $('near').onclick=nearby;
  $('go').onclick=()=>{
    stopWalk();
    const area=next()?.[1]??0;
    if(area!==s.zone)change(area);
    const target=render();if(target)approach(target);
  };
  $('journal').onclick=()=>journal(true);$('ear').onclick=listening;$('stock').onclick=inventory;
  $('quests').onclick=()=>{
    stopWalk();clean();$('island').hidden=true;$('arcade').hidden=false;$('best').hidden=false;
    voyage();window.scrollTo(0,0);
  };
  $('home').onclick=()=>{
    stopHunt();clean();$('arcade').hidden=true;$('island').hidden=false;$('best').hidden=true;render();
  };
  for(let i=0;i<18;i++){
    const dot=node($('magic'),'span');
    dot.style.cssText='left:'+((i*17+3)%100)+'%;top:'+((i*31+5)%95+5)+'%;animation-delay:-'+i*.43+'s';
  }
  $('best').hidden=true;render();place();
})();
