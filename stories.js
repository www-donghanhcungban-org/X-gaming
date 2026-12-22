'use strict';
// The island and story maps share one player, one input loop and the same
// pronunciation service. Each story keeps its own chapter checkpoints.
function createStories({map,hero,motion,reduced,open,close,clean,node,button,picture,info,
  V,setObjects,render,approach,reward}){
  const $=el, card=$('card'), stage=$('things'), avatar=$('avatar'), escort=$('escort');
  const cast=storyVoiceControls({node,button,info,open});
  adventures.push(...Object.values(extraBooks));
  const kinds={vn:'Việt Nam',fb:'Ngụ ngôn',ft:'Cổ tích',my:'Thần thoại',ch:'Thiếu nhi',hm:'Truyện cười'};
  const playNames={...trialNames,find:'Tìm đồ',pairs:'Lật cặp',race:'Vượt chặng',carry:'Chuyển đồ',
    order:'Xếp thứ tự',beat:'Bắt nhịp',ally:'Kết bạn',talk:'Đối thoại',listen:'Nghe và tìm'};
  const file=read('stories.v1',{});
  const records=file&&typeof file==='object'&&!Array.isArray(file)?file:{};
  const persist=()=>save('stories.v1',records);
  const chapter=b=>excerpts[b.id];
  const orderOf=b=>adventures.indexOf(b);
  function record(b){
    const d=records[b.id];
    if(!d||!Number.isInteger(d.won)||d.won<0||d.won>b.scenes.length||
       !d.runs||typeof d.runs!=='object'||Array.isArray(d.runs))records[b.id]={won:0,runs:{}};
    return records[b.id];
  }
  const completed=b=>record(b).won===b.scenes.length;
  let book=null,current=0,run,tiles=[],items,labels,kind,goal,finished=false,filter='all';
  let flipped=-1,wait=false,hidePair,toastTimer,raceTimer,started=null,earned=0,raceTime=0;
  function resetTransient(){
    stopClock();
    clearTimeout(hidePair);clearTimeout(toastTimer);flipped=-1;wait=false;
    $('toast').textContent='';started=null;raceTime=0;
    $('trail').replaceChildren();
  }
  function stopClock(){
    clearInterval(raceTimer);$('raceClock').hidden=true;
  }
  function beginRace(){
    if(reduced||started!==null||progress())return;
    started=performance.now();
    const clock=$('raceClock');
    clock.hidden=false;
    const tick=()=>clock.textContent=((performance.now()-started)/1000).toFixed(1)+' giây';
    tick();raceTimer=setInterval(tick,100);
  }
  function paint(parent,sprite){
    parent.replaceChildren();if(sprite)picture(parent,sprite);
  }
  function showMessage(text){
    const box=$('toast');box.textContent=text;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.textContent='',2100);
  }
  function cover(parent,b,icon=b.cover,zone=b.scenes[0][1]){
    const scene=node(parent,'span','','land jacket');scene.dataset.zone=zone;
    picture(scene,icon);
    return scene;
  }
  let query='',offset=0,view='all';
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d');
  function library(){
    open('Kho truyện DHCB','',true);
    card.classList.add('shelf');
    const prizes=adventures.filter(completed).length;
    const stages=adventures.reduce((n,b)=>n+record(b).won,0);
    node(info,'p',stages+' / '+adventures.reduce((sum,b)=>sum+b.scenes.length,0)+' màn  ·  '+prizes+' / '+adventures.length+' báu vật','totals');
    const last=adventures.find(b=>b.id===records.last);
    if(last&&!completed(last)){
      button('▶ Tiếp tục · '+chapter(last).title,()=>enter(last,record(last).won),'resume','big',info);
    }
    const tools=node(info,'div','','finder');
    const search=node(tools,'input');
    search.type='search';search.placeholder='Tìm truyện hoặc vai…';search.value=query;
    search.setAttribute('aria-label','Tìm truyện');
    const scope=node(tools,'select');scope.setAttribute('aria-label','Tiến độ');
    for(const [value,label] of Object.entries({all:'Mọi truyện',new:'Chưa chơi',run:'Đang chơi',done:'Đã xong'})){
      scope.add(new Option(label,value));
    }
    scope.value=view;
    const tabs=node(info,'div','','genres'),books=node(info,'div','','bookGrid');
    const footer=node(info,'div','','flipShelf');
    const cats={all:'Tất cả',...kinds,awards:'Báu vật'};
    function list(){
      books.replaceChildren();footer.replaceChildren();
      for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.genre===filter));
      const prize=filter==='awards',term=normalize(query.trim());
      const matches=adventures.filter(b=>{
        const saved=record(b),done=completed(b),started=saved.won||saved.runs[0];
        if(!prize&&filter!=='all'&&!b.id.startsWith(filter+'-'))return false;
        if(view==='done'&&!done||view==='run'&&(!started||done)||view==='new'&&started)return false;
        if(!term)return true;
        return normalize([chapter(b).title,chapter(b).en,b.role,b.prize,chapter(b).country,
          ...[...b.scenes,branches[b.id][1]].map(s=>s[3]+' '+playNames[s[2]])].join(' ')).includes(term);
      });
      const size=12,limit=Math.max(0,Math.floor((matches.length-1)/size));
      offset=Math.min(limit,offset);
      for(const b of matches.slice(size*offset,size*(offset+1))){
        const won=record(b).won;
        const tile=button('',()=>details(b),'','bookTile',books);
        tile.dataset.book=b.id;
        const scene=cover(tile,b,prize?b.relic:b.cover);
        if(prize&&!completed(b))scene.classList.add('unearned');
        node(scene,'span',completed(b)?'✓':won+' / '+b.scenes.length,'bookCount');
        node(tile,'b',prize?b.prize:chapter(b).title);
        node(tile,'small',prize?chapter(b).title:b.role+' · '+chapter(b).level);
      }
      if(!matches.length){
        node(books,'p','Không có truyện phù hợp.','noMatch');
        button('Xóa bộ lọc',()=>{filter=view='all';query='';offset=0;library();},'clearSearch','',footer);
      }else{
        button('‹',()=>{offset--;list();},'prevShelf','',footer).disabled=offset<=0;
        node(footer,'b',matches.length+' truyện · Trang '+(offset+1)+'/'+(limit+1));
        button('›',()=>{offset++;list();},'nextShelf','',footer).disabled=offset>=limit;
      }
      books.scrollTop=0;
    }
    search.oninput=()=>{query=search.value;offset=0;list();};
    scope.onchange=()=>{view=scope.value;offset=0;list();};
    for(const [key,label] of Object.entries(cats)){
      const tab=button(label,()=>{filter=key;offset=0;list();},'','',tabs);
      tab.dataset.genre=key;
    }
    list();
    if(book)button('Về đảo',leave,'backIsland','muted');
  }
  function details(b){
    const saved=record(b), next=completed(b)?0:saved.won;
    open(chapter(b).title,'',true);
    node(info,'small',chapter(b).en+' · '+chapter(b).country+' · '+chapter(b).level);
    cover(info,b,b.cover,b.scenes[next][1]).classList.add('banner');
    node(info,'b','Vào vai '+b.role,'roleTag');
    node(info,'p',b.scenes[next][4]);
    const [fork,other]=branches[b.id];
    node(info,'small','Màn '+(fork+1)+' có hai lối chơi · '+playNames[b.scenes[fork][2]]+' hoặc '+playNames[other[2]],'forkNote');
    const track=node(info,'div','','stageList');
    b.scenes.forEach((scene,i)=>{
      const btn=button('',()=>enter(b,i),'','',track);
      btn.dataset.step=i;btn.disabled=i>saved.won;
      node(btn,'b',(i<saved.won?'✓ ':i+1+'. ')+scene[3]);
      node(btn,'small',(fork===i?'⑂ ':'')+playNames[scene[2]]);
    });
    button(completed(b)?'Chơi lại từ đầu':saved.won||saved.runs[0]?'Tiếp tục ➜':'Vào truyện ➜',()=>enter(b,next),'startStory');
    if(saved.won)button('Đọc lại',()=>reader(b),'readAgain','alt');
    cast.badge(b,()=>details(b));
    button('Kho truyện',library,'allBooks','muted');
    readingButtons(b,'muted');
  }
  function excerpt(parent,b,i){
    const [vi,en]=chapter(b).lines[i];
    const text=node(parent,'div','','passage');
    node(text,'b',en);node(text,'p',vi);
    const word=b.words[i];
    button('▶ '+word+' · '+V.row(word)[1],()=>{
      for(const status of info.querySelectorAll('.pronounced'))status.textContent='';
      V.say(word,'word',status);
    },'','storyWord',text);
    cast.line(text,b,b.scenes[i][0],[vi,en]);
    const status=node(text,'small','','pronounced');status.setAttribute('aria-live','polite');
  }
  function reader(b){
    open(chapter(b).title,'',true);
    const count=Math.max(record(b).won,book===b?current+1:0);
    for(let i=0;i<count;i++){
      node(info,'h3',(i+1)+'. '+chosenScene(b,i)[3]);excerpt(info,b,i);
    }
    if(record(b).path!=null){
      const [fork,alt]=branches[b.id];
      const choice=record(b).path?alt:b.scenes[fork];
      node(info,'p','Lối đã chọn · '+choice[3],'routeLog');
    }
    if(completed(b)&&chapter(b).moral)node(info,'p',chapter(b).moral);
    readingButtons(b,'alt');
    cast.badge(b,()=>reader(b));
    const source=chapter(b).source;
    node(info,'small','Trích kho truyện DHCB · '+[source.vi,source.en].filter(Boolean).join(' · '),'credits');
    button(book===b?'Trở lại màn chơi':'Chọn màn',()=>book===b?close():details(b),'backPage');
  }
  function readingButtons(b,style){
    const page=read('bookmark.'+b.id,0);
    const resume=Number.isSafeInteger(page)&&page>0&&page<1000;
    if(resume)button('Đọc tiếp · Trang '+(page+1),()=>fullReader(b,page),'resumeBook','alt');
    button(resume?'Đọc từ đầu':'Đọc nguyên tác',()=>fullReader(b),'fullBook',style);
  }
  let loadingBook;
  function fullReader(b,page=0){
    open(chapter(b).title,'',true);
    const guard=node(info,'small','Đang mở truyện…');
    const goBack=()=>book===b?reader(b):details(b);
    button('Quay lại',goBack,'backOriginal','muted');
    function display(){
      if(!guard.isConnected||!card.open)return;
      const rows=dhcbReader[b.id],size=8,pages=Math.ceil(rows.length/size);
      if(page>=pages)page=0;
      save('bookmark.'+b.id,page);
      guard.textContent='Bản đầy đủ DHCB · Trang '+(page+1)+'/'+pages+' · '+rows.length+' dòng';
      const nav=node(info,'div','','flipShelf');
      button('‹ Trước',()=>fullReader(b,page-1),'readPrev','',nav).disabled=page===0;
      button('Tiếp ›',()=>fullReader(b,page+1),'readNext','',nav).disabled=page===pages-1;
      if(!page)node(info,'small','Nguyên tác có thể có đoạn buồn hoặc đáng sợ. Bé có thể đọc cùng người lớn.','credits');
      cast.badge(b,()=>fullReader(b,page));
      let index=page*size;
      for(const [vi,en] of rows.slice(page*size,page*size+size)){
        const text=node(info,'div','','passage originalText');
        node(text,'b',en);node(text,'p',vi);
        cast.line(text,b,index++,[vi,en]);
      }
      node(info,'small',[chapter(b).source.vi,chapter(b).source.en].filter(Boolean).join(' · '),'credits');
      if(page+1<pages)button('Trang tiếp',()=>fullReader(b,page+1),'turnPage');
    }
    if(typeof dhcbReader!=='undefined'){display();return;}
    loadingBook??=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='library-text.js?v=1';
      script.onload=resolve;script.onerror=reject;document.head.append(script);
    });
    loadingBook.then(display).catch(()=>{loadingBook=null;guard.textContent='Không tải được nguyên tác. Hãy thử lại khi có mạng.';});
  }
  function toggle(playing){
    $('island').classList.toggle('playing',playing);
    for(const id of ['task','tools'])$(id).hidden=playing;
    for(const id of ['storyMission','narrator','taleNav'])$(id).hidden=!playing;
    $('compass').hidden=playing;
  }
  function leave(){
    motion.stop();close();resetTransient();book=null;tiles=[];
    toggle(false);delete map.dataset.action;delete map.dataset.weather;
    delete hero.dataset.actor;delete hero.dataset.travel;hero.classList.remove('animal');
    paint(avatar,'hero');hero.setAttribute('aria-label','Nhà thám hiểm');
    render();motion.reset();
  }
  function sync(){
    record(book).runs[current]=run;records.last=book.id;persist();
  }
  const chosenScene=(b,i)=>branches[b.id][0]===i&&record(b).path===1?branches[b.id][1]:b.scenes[i];
  const scene=()=>chosenScene(book,current);
  function choosePath(b,i,canCancel=false){
    const stats=record(b),main=b.scenes[i],alt=branches[b.id][1];
    open('Bạn chọn cách nào?','',true);
    node(info,'b',b.role+' · '+chapter(b).title,'roleTag');
    node(info,'p',main[4]);
    const roads=node(info,'div','','roads');
    [main,alt].forEach((s,j)=>{
      const btn=button('',()=>{
        if(stats.path!==j)delete stats.runs[i];
        stats.path=j;enter(b,i,true);
      },'','road',roads);
      btn.dataset.path=j;
      picture(btn,s[5].split(' ')[0]);
      node(btn,'b',s[3]);node(btn,'small',playNames[s[2]]);
      node(btn,'span',j===0?'La bàn · Chỉ bước đầu':'Đồng hồ · Thêm thời gian');
    });
    node(info,'small','Bạn mang theo trợ giúp đã chọn đến hết truyện. Đổi lối sẽ bắt đầu lại màn này.','credits');
    if(canCancel)button('Giữ lối đang chơi',close,'keepPath','muted');
  }
  // Discard only a stale or incompatible in-progress chapter, preserving rewards.
  function validRun(saved,basis,fixed){
    if(!saved||!Array.isArray(saved.layout)||!Array.isArray(saved.picked))return false;
    const {layout,picked}=saved;
    if(layout.length!==basis.length||picked.length>=goal)return false;
    const slots=fixed?layout:layout.slice().sort((a,b)=>a-b);
    if(!slots.every((item,i)=>basis[i]===item))return false;
    if(kind!=='beat'&&new Set(picked).size!==picked.length)return false;
    return picked.every((id,n)=>Number.isInteger(id)&&id>=0&&(
      kind==='pairs'?id<goal:kind==='beat'?id===0:kind==='race'?id===n:
      kind==='find'?layout[id]===0:layout[id]===n));
  }
  function enter(b,i,chosen=false){
    if(i<0||i>=b.scenes.length||i>record(b).won)return;
    const stats=record(b),fork=branches[b.id][0];
    if(fork===i&&!chosen&&!stats.runs[i]){choosePath(b,i);return;}
    close();resetTransient();book=b;current=i;finished=false;earned=0;
    $('storyRoute').hidden=fork!==i;
    $('storyRoute').textContent='⑂ Đổi lối chơi';
    $('storyRoute').onclick=()=>choosePath(b,i,true);
    toggle(true);
    const [,zone,action,title,text,parts,names]=scene();
    kind=action;items=parts.split(' ');labels=typeof names==='string'?names.split('|'):[];
    goal=({find:3,pairs:3,race:5,beat:3,ally:1,talk:1})[kind]||items.length;
    const saved=record(b).runs[i];
    const basis=({find:[0,0,0,1,2],pairs:[0,0,1,1,2,2],race:[0,0,0,0,0]})[kind]||items.map((_,j)=>j);
    const fixed=['ally','beat','talk','race'].includes(kind);
    run=validRun(saved,basis,fixed)&&(!saved.kind||saved.kind===kind)?saved:{picked:[],layout:fixed?basis:shuffle(basis)};
    run.kind=kind;sync();
    map.dataset.zone=zone;map.dataset.action=kind;
    map.setAttribute('aria-label',chapter(b).title+' · '+title);
    const storm=b.id==='vn-coc-kien-troi'&&i===3||b.id==='vn-son-tinh-thuy-tinh'&&i>=2;
    map.dataset.weather=storm?'rain':'';
    const fly=kind==='race'&&(zone===6||zone===5);
    const actor=b.id==='vn-cay-khe'&&fly?'eagle':b.actor||'hero';
    hero.classList.toggle('animal',actor!=='hero');
    hero.dataset.actor=actor;
    hero.dataset.travel=fly?'fly':zone===7?'swim':'walk';
    hero.setAttribute('aria-label',b.role);
    paint(avatar,actor);paint(escort,record(b).ally);
    motion.reset(kind==='race'?9:kind==='talk'||kind==='beat'||trialNames[kind]?25:48,kind==='race'?59:65);
    if(!reduced)map.animate([{opacity:.6},{opacity:1}],{duration:290});
    $('chapter').textContent=chapter(b).title;
    $('stageNo').textContent='Màn '+(i+1)+'/'+b.scenes.length;
    $('missionTitle').textContent=title;
    $('steps').replaceChildren();
    b.scenes.forEach((_,j)=>node($('steps'),'i','',j===i?'now':j<record(b).won?'won':''));
    $('role').replaceChildren();picture($('role'),b.actor||b.cover);
    node($('role'),'b',b.role);
    $('speech').textContent=text;
    $('role').onclick=meeting;
    node($('role'),'small','▶ Nghe truyện');
    const prize=$('storyPrize');prize.replaceChildren();
    picture(prize,b.relic);
    const caption=node(prize,'div');
    node(caption,'small',completed(b)?'Đã nhận báu vật':'Báu vật cuối truyện');
    node(caption,'b',b.prize);
    if(boon()!=null)node(caption,'small',boon()?'◷ Thêm thời gian':'✦ La bàn chỉ lối');
    $('soundLabel').textContent='';$('listenAgain').hidden=kind!=='listen';
    $('storyHint').lastChild.textContent='Gợi ý';
    buildTiles();update();
    if(kind==='listen')speak();
  }
  function boon(){
    return current>=branches[book.id][0]?record(book).path:null;
  }
  function speak(){
    if(!finished&&kind==='listen')V.say(items[run.picked.length],'word',$('soundLabel'));
  }
  function meeting(){
    const [index,lines]=chapter(book).meetings[current];
    const speaker=storyActors[book.id][0][StoryVoice.actor(book.id,index)][0];
    open(speaker,book.actor||book.cover,true);
    node(info,'b',scene()[3],'roleTag');
    const text=node(info,'div','','passage');
    node(text,'b',lines[1]);node(text,'p',lines[0]);
    cast.line(text,book,index,lines);
    button('Trở lại màn chơi',close,'endMeeting');
    cast.badge(book,meeting);
  }
  function buildTiles(){
    const narrow=scene()[1]===3||scene()[1]===0;
    const layouts={
      1:[[48,44]],2:[[24,51],[74,51]],3:[[19,47],[75,47],[50,84]],
      4:[[21,43],[74,43],[72,83],[20,83]],
      5:[[15,41],[47,40],[83,44],[27,83],[71,83]],
      6:[[16,43],[50,39],[84,43],[16,83],[50,83],[84,83]]
    };
    let places=layouts[run.layout.length];
    if(kind==='race'){
      places=orderOf(book)%2?[[18,40],[35,77],[50,43],[67,81],[87,47]]:
        [[16,79],[32,41],[50,77],[67,39],[87,75]];
      const svg='<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="'+
        places.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#fff7ce" stroke-width="4" vector-effect="non-scaling-stroke" stroke-dasharray="5 10" stroke-linecap="round"/></svg>';
      $('trail').innerHTML=svg;
    }
    stage.replaceChildren();
    tiles=run.layout.map((item,i)=>{
      const [a,b]=places[i];
      const o={a:narrow?a*.76+3:a,b,item,i,id:'story-'+i,fn:()=>interact(i)};
      const btn=button('',e=>{e.stopPropagation();if(!wait)approach(o);},'','thing storyThing',stage);
      btn.dataset.slot=i;btn.style.left=o.a+'%';btn.style.top=o.b+'%';
      btn.style.setProperty('--delay',(-i*.47)+'s');
      o.btn=btn;return o;
    });
    if(trialNames[kind]){
      const [index]=chapter(book).meetings[current];
      const who=StoryVoice.actor(book.id,index);
      const name=storyActors[book.id][0][who][0];
      const visit={a:78,b:67,fn:meeting,id:'visit'};
      const btn=button('',e=>{e.stopPropagation();approach(visit);},'visit','thing guestRole',stage);
      btn.style.left=visit.a+'%';btn.style.top=visit.b+'%';
      picture(btn,'tome');node(btn,'b','▶ '+name);
      btn.setAttribute('aria-label','Nghe lời '+name);visit.btn=btn;
      setObjects([...tiles,visit]);
    }else setObjects(tiles);
  }
  const progress=()=>run.picked.length;
  function doneTile(o){
    return kind==='pairs'?run.picked.includes(o.item):
      ['beat','talk','ally'].includes(kind)?false:run.picked.includes(o.i);
  }
  function target(o){
    if(o.disabled)return false;
    if(kind==='find')return o.item===0;
    if(kind==='race')return o.i===progress();
    if(kind==='pairs')return flipped<0||tiles[flipped].item===o.item&&o.i!==flipped;
    if(kind==='ally')return true;
    return o.item===progress()||kind==='beat';
  }
  function update(){
    const n=progress();
    const prompts={
      find:'Tìm 3 '+({starfruit:'quả khế',apple:'quả táo',coins:'đồng vàng'}[items[0]]||(labels[0]||'').toLowerCase()),pairs:'Lật hai hình giống nhau',
      order:'Chọn theo đúng thứ tự',carry:n===0?'Nhặt '+labels[0]:'Đến '+labels[n],
      beat:'Đến gần và thử bắt nhịp',listen:'Nghe rồi chọn hình',ally:'Chọn bạn đồng hành',
      talk:'Đến gần để trò chuyện',race:'Đi qua mốc '+(n+1)+' theo thứ tự'
    };
    $('directive').textContent=trialNames[kind]?trialNames[kind]+' · Chạm vào dấu !':prompts[kind]+'  ·  '+n+'/'+goal;
    const steps=$('milestones');steps.replaceChildren();
    for(let i=0;i<goal;i++){
      const token=node(steps,'i',i<n?'✓':'','token'+(i<n?' hit':''));
      if(i>=n)node(token,'span',String(i+1));
    }
    if(kind==='carry')paint(escort,n?items[n-1]:record(book).ally);
    for(const o of tiles){
      const {btn,i,item}=o;
      o.disabled=doneTile(o);
      btn.disabled=o.disabled;
      btn.classList.toggle('cleared',o.disabled);
      btn.classList.remove('cue');
      const hidden=kind==='pairs'&&!o.disabled&&i!==flipped;
      const icon=hidden?'tome':items[item];
      const label=trialNames[kind]|| (kind==='race'?String(i+1):kind==='pairs'?hidden?'?':'•':
        kind==='ally'||kind==='order'||kind==='carry'?labels[item]:
        kind==='talk'?'Trò chuyện':kind==='beat'?labels[0]:kind==='find'?(item?'?':labels[0]):'Chọn');
      btn.replaceChildren();picture(btn,icon);
      node(btn,'b',o.disabled?'✓':label);
      btn.setAttribute('aria-label',hidden?'Thẻ '+(i+1):
        kind==='listen'?V.row(icon)[1]:label+' '+(i+1));
      btn.classList.toggle('focus',!o.disabled&&(trialNames[kind]||['beat','talk'].includes(kind)||kind==='race'&&target(o)));
    }
    if((record(book).guide||boon()===0&&!n)&&['order','carry','find','pairs'].includes(kind))markHints();
  }
  function markHints(){
    if(kind==='pairs'&&flipped<0){
      const first=tiles.find(t=>!t.disabled);
      for(const o of tiles)o.btn.classList.toggle('cue',first.item===o.item);
    }else for(const o of tiles)o.btn.classList.toggle('cue',target(o));
  }
  function hint(){
    if(finished){result();return;}
    markHints();
    if(trialNames[kind])showMessage('Chạm vào dấu ! rồi chọn Gợi ý trong thử thách.');
    else if(kind==='listen'){
      const w=items[progress()];showMessage(w+' · '+V.row(w)[1]);speak();
    }else if(kind==='order'||kind==='carry')showMessage(labels.slice(progress()).join(' → '));
    else showMessage(({pairs:'Hai thẻ có vòng sáng là một đôi.',beat:'Chọn vật có dấu ! để bắt đầu.',
      ally:'Cả hai đều có thể giúp bạn.',race:'Theo các mốc số từ nhỏ đến lớn.',
      talk:'Chọn nhân vật có dấu !',find:'Đi tới những vật có vòng sáng.'})[kind]);
  }
  function accept(i){
    if(!reduced&&kind!=='beat'){
      const o=tiles[kind==='pairs'?tiles.findIndex(t=>t.item===i):i];
      const spark=node($('trail'),'span','✦','spark');
      spark.style.left=o.a+'%';spark.style.top=o.b+'%';
      spark.onanimationend=()=>spark.remove();
    }
    run.picked.push(i);bells([523,659]);
    if(progress()>=goal){finish();return;}
    sync();update();
    if(kind==='listen')speak();
  }
  function interact(i){
    if(!book||finished||wait||card.open||tiles[i].disabled)return;
    const o=tiles[i];
    if(trialNames[kind]){
      playTrial({book,scene:scene(),run,open,close,info,node,button,picture,reduced,sync,finish,boon:boon()});
      return;
    }
    if(kind==='beat'){meter();return;}
    if(kind==='talk'){
      open(scene()[3],items[0]);node(info,'p',scene()[4]);
      const reply=node(info,'p');reply.setAttribute('aria-live','polite');
      labels.forEach((text,j)=>{
        const b=button(text,()=>{
          if(j===scene()[7]){close();accept(i);}
          else{reply.textContent=scene()[8];b.disabled=true;bells([294]);}
        });
        b.dataset.answer=j;
      });
      return;
    }
    if(kind==='ally'){
      const guide=i===0;
      open(labels[i],items[i]);
      node(info,'p',guide?'Bạn này chỉ chỗ tìm đồ, lật cặp và nhắc thứ tự. Khi bắt nhịp, vùng xanh sẽ rộng hơn.':
        'Bạn này giúp nhặt đồ từ xa hơn, giữ thẻ mở lâu hơn và làm chậm nhịp.');
      button('Cùng đi',()=>{record(book).ally=items[i];record(book).guide=guide;close();accept(i);},'recruit');
      button('Chọn lại',close,'rethink','muted');return;
    }
    if(kind==='pairs'){
      if(flipped===i)return;
      if(flipped<0){flipped=i;update();return;}
      if(tiles[flipped].item===o.item){flipped=-1;accept(o.item);return;}
      wait=true;paint(o.btn,items[o.item]);node(o.btn,'b','•');
      showMessage('Khác nhau rồi. Nhớ vị trí nhé!');
      hidePair=setTimeout(()=>{flipped=-1;wait=false;update();},boon()===1||record(book).ally&&!record(book).guide?1700:850);return;
    }
    if(!target(o)){
      bells([294]);
      const tip={listen:'Nghe lại rồi thử hình khác nhé!',find:'Thử tìm '+labels[0]+' nhé!',
        order:'Thử lại từ bước '+(progress()+1),carry:'Cần đến '+labels[progress()]+' trước.',
        race:'Hãy qua mốc '+(progress()+1)+' trước.'};
      showMessage(tip[kind]);if(kind==='listen')speak();return;
    }
    if(kind==='race')beginRace();
    accept(i);
  }
  function meter(){
    open(scene()[3],items[0]);
    node(info,'p','Bấm khi vạch trắng ở vùng xanh. Trượt nhịp thì thử lại, bạn vẫn giữ các nhịp đúng.');
    const rail=node(info,'div','','meter'),marker=node(rail,'i');
    const margin=record(book).guide ? .20 : .30;
    rail.style.setProperty('--margin',margin*100+'%');
    if(boon()===1||record(book).ally&&!record(book).guide)rail.classList.add('steady');
    const report=node(info,'b');report.setAttribute('aria-live','polite');
    const explain=()=>report.textContent=progress()+' / 3 nhịp đúng';
    explain();
    const hit=button(labels[0],()=>{
      const r=rail.getBoundingClientRect(),pos=(marker.getBoundingClientRect().left-r.left)/r.width;
      if(pos<margin||pos>1-margin){report.textContent='Chờ vạch vào giữa rồi bấm lại nhé!';return;}
      if(progress()===goal-1){close();accept(0);return;}
      accept(0);explain();
      if(!reduced)marker.getAnimations().forEach(anim=>anim.currentTime=0);
    },'beat');
    button('Chơi chậm',()=>{rail.classList.add('easy');hit.focus();},'easy','muted');
    hit.focus();
  }
  function finish(){
    const stats=record(book);
    finished=true;stopClock();clean();motion.stop();
    earned=current===stats.won?3:0;
    if(earned){stats.won++;reward(earned);}
    if(kind==='race'&&started!==null){
      raceTime=Math.max(.1,(performance.now()-started)/1000);
      stats.best=Math.min(stats.best||Infinity,raceTime);
    }
    delete stats.runs[current];persist();
    bells([659,784,1047]);
    $('storyRoute').hidden=true;
    $('directive').textContent='Đã hoàn thành!';$('storyHint').lastChild.textContent='Kết quả';
    $('listenAgain').hidden=true;$('soundLabel').textContent='';
    $('milestones').replaceChildren();$('trail').replaceChildren();tiles=[];setObjects(tiles);
    stage.replaceChildren();button('Xem kết quả ➜',result,'showResult','big',stage);
    result();
  }
  function result(){
    const last=current===book.scenes.length-1;
    open(last?'Đã hoàn thành truyện!':'Qua màn '+(current+1)+'!',last?book.relic:book.cover,true);
    node(info,'b',(earned?'★ +3  ·  ':'')+(last?book.prize:scene()[3]),'roleTag');
    if(last&&book.ending)node(info,'p',book.ending);
    if(last&&!book.ending&&chapter(book).moral)node(info,'p',chapter(book).moral);
    if(current===branches[book.id][0])node(info,'p','Lối đã đi · '+scene()[3],'routeLog');
    if(raceTime)node(info,'p',raceTime.toFixed(1)+' giây · Kỷ lục '+record(book).best.toFixed(1)+' giây');
    excerpt(info,book,current);
    if(!last)button('Màn tiếp ➜',()=>enter(book,current+1),'nextStory');
    else{
      button('Chọn truyện mới',library,'chooseStory');
      button('Đọc trọn truyện',()=>fullReader(book),'fullBook','alt');
    }
    cast.badge(book,result);
    button('Chơi lại màn',()=>enter(book,current),'againStory','muted');
    button('Về đảo',leave,'returnIsland','muted');
  }
  $('leave').onclick=leave;$('libraryBtn').onclick=library;$('listenAgain').onclick=speak;
  $('pages').onclick=()=>reader(book);$('storyHint').onclick=hint;
  function touch(x,y){
    if(!book||finished||!['find','race','carry'].includes(kind))return false;
    const radius=record(book).ally&&!record(book).guide?10:6;
    const o=tiles.find(t=>target(t)&&Math.hypot(t.a-x,t.b-y)<radius);
    if(o){interact(o.i);return finished;}
    return false;
  }
  function launch(hash){
    if(hash==='#truyen')library();
    const b=adventures.find(item=>hash==='#truyen/'+item.id);
    if(b)details(b);
  }
  return {library,launch,active:()=>Boolean(book),touch};
}
