'use strict';
// Challenges use a reproducible layout. Only the player's moves need to be saved.
const trialNames={
  trace:'Nối nét',circuit:'Đổi ô',maze:'Tìm lối',push:'Đẩy vật',glide:'Trượt đến đích',
  tower:'Chuyển chồng',pour:'Đong nước',weigh:'Cân đúng lượng',echo:'Nhớ giai điệu',
  stealth:'Đi và dừng',aim:'Canh đích',reveal:'Khám phá',spell:'Ghép chữ',
  phrase:'Ghép lời',link:'Nối manh mối',dial:'Điều chỉnh'
};
function makeTrial(scene,key){
  const [,,type,,,icon,arg]=scene;
  let seed=37;
  for(const ch of key+scene[3])seed=(seed*31+ch.charCodeAt(0))>>>0;
  function random(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed*n/4294967296);
  }
  const range=n=>Array.from({length:n},(_,i)=>i);
  function mix(items){
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const j=random(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    if(a.length>1&&a.every((x,i)=>x===items[i]))a.push(a.shift());
    return a;
  }
  // Breadth-first search supplies a hint from the current position, including
  // after detours. Unsolvable pushes can be undone and never corrupt a save.
  function guide(start){
    const queue=[[start,[]]],seen=new Set([JSON.stringify(start)]);
    for(let i=0;i<queue.length;i++){
      const [s,path]=queue[i];
      if(rule.won(s))return path;
      for(const a of rule.actions){
        const next=rule.move(s,a),code=JSON.stringify(next);
        if(next==null||seen.has(code))continue;
        seen.add(code);queue.push([next,path.concat(a)]);
      }
    }
    return null;
  }
  const rule={type,icon,arg,guide};
  const configure=(initial,actions,move,won,help,extra={})=>
    Object.assign(rule,{initial,actions,move,won,help},extra);
  if(['maze','glide','push'].includes(type)){
    const dirs=[-5,-1,1,5],push=type==='push',slide=type==='glide';
    const can=(p,d)=>p+d>=0&&p+d<20&&Math.abs((p+d)%5-p%5)<=1&&!rule.walls.includes(p+d);
    function move([at,box],action){
      const d=dirs[action];
      if(!can(at,d))return;
      if(at+d===box){
        if(!can(box,d))return;
        box+=d;
      }
      do at+=d;while(slide&&can(at,d));
      return [at,box];
    }
    const help=push?'Đẩy vật đến vòng vàng. Chỉ có thể đẩy từ phía sau.':
      slide?'Mỗi lượt trượt thẳng tới khi chạm đá hoặc mép sân. Dừng đúng ô đích.':
      'Đi từng ô đến vòng vàng. Đá chắn lối, hãy đi vòng.';
    for(let i=0;i<200;i++){
      const [start,end,box,...rest]=mix(range(20));
      rule.walls=rest.slice(0,push?3:slide?5:6);
      rule.end=end;
      configure([start,push?box:-1],range(4),move,s=>s[push?1:0]===end,help);
      const solution=guide(rule.initial);
      if(solution&&solution.length>=(i<130?(push?5:slide?4:6):2))return rule;
    }
    throw Error('No path for '+key);
  }
  if(type==='circuit'){
    const flip=(s,i)=>{
      for(const j of [i,i-1,i+1,i-3,i+3])
        if(j>=0&&j<9&&Math.abs(i%3-j%3)<=1)s^=1<<j;
      return s;
    };
    return configure(mix(range(9)).slice(0,3+random(3)).reduce(flip,511),range(9),flip,
      s=>s===511,'Thắp sáng cả 9 ô. Mỗi lần chạm đổi ô đó và các ô kề ngang, dọc.');
  }
  if(type==='tower'){
    const left=random(3),right=(left+1+random(2))%3;
    const top=(s,k)=>s.findIndex(x=>x===k);
    return configure([left,left,left],range(9),(s,a)=>{
      const from=Math.floor(a/3),to=a%3,x=top(s,from),y=top(s,to);
      if(x<0||from===to||y!==-1&&x>y)return;
      const next=s.slice();next[x]=to;return next;
    },s=>s.every(x=>x===right),'Chuyển cả chồng sang cột có sao. Chọn cột đi rồi cột đến. Đĩa lớn phải nằm dưới đĩa nhỏ.',{right});
  }
  if(type==='pour'){
    const [small,big,amount]=[[3,5,4],[3,7,5],[4,7,6],[2,5,3],[3,5,1]][random(5)];
    return configure([0,0],range(6),([x,y],a)=>{
      const l=Math.min(x,big-y),r=Math.min(y,small-x);
      return [[small,y],[x,big],[0,y],[x,0],[x-l,y+l],[x+r,y-r]][a];
    },s=>s.includes(amount),'Để đúng '+amount+' phần nước trong một bình. Khi rót, nước chảy đến khi bình nhận đầy hoặc bình kia cạn.',{small,big,amount});
  }
  if(type==='dial'){
    const amount=Number(arg),step=Math.max(2,Math.ceil(amount/4)),other=step-1;
    return configure(0,[0,1],(s,a)=>{
      const n=s+(a?-other:step);
      if(n>=0&&n<=amount+step)return n;
    },s=>s===amount,'Đưa kim đến '+amount+' bằng hai nút tăng và giảm. Có lúc cần vượt đích rồi lùi lại.',{amount,step,other});
  }
  if(type==='weigh'){
    const amount=Number(arg),a=1+random(Math.floor((amount-1)/2));
    const weights=mix([a,amount-a,...range(4).map(()=>1+random(amount-1))]);
    const sum=s=>weights.reduce((n,w,i)=>n+((s>>i&1)?w:0),0);
    return configure(0,range(6),(s,a)=>s^(1<<a),s=>sum(s)===amount,
      'Chọn các phần có tổng đúng bằng '+amount+'. Chạm lại để bỏ một phần khỏi cân.',{sum,amount,weights});
  }
  if(type==='link'){
    const pairs=arg.split('/').map(p=>p.split('='));
    const right=mix(range(pairs.length));
    return configure([],range(pairs.length**2),(s,a)=>{
      const i=Math.floor(a/pairs.length);
      if(right[a%pairs.length]===i&&!s.includes(i))return s.concat(i);
    },s=>s.length===pairs.length,'Chọn một thẻ bên trái rồi nối với ý đúng bên phải.',
      {pairs,right,guide:s=>right.filter(i=>!s.includes(i)).map(i=>i*pairs.length+right.indexOf(i))});
  }
  if(type==='reveal'){
    const tiles=mix(range(16));
    return configure([],range(16),(s,a)=>s.includes(a)?null:s.concat(a),s=>s.length>=12,
      'Miết ngón tay hoặc chạm vào những mảnh che để lộ vật bên dưới.',
      {guide:s=>tiles.filter(i=>!s.includes(i)).slice(0,12-s.length)});
  }
  if(type==='stealth'||type==='aim'){
    const aim=type==='aim',goal=aim?3:5;
    return configure(0,[0],s=>s+1,s=>s===goal,aim?
      'Canh lúc mũi tên ở trong vòng đích rồi bấm. Đích sẽ đổi chỗ sau mỗi lần trúng.':
      'Đi khi mắt nhắm, dừng khi mắt mở. Nếu bị phát hiện, bạn có thể thử lại ngay.',
      {goal,offsets:mix([24,50,76]),guide:s=>Array(goal-s).fill(0)});
  }
  const inputs={
    trace:()=>[range(9),Array.from(arg.replaceAll('0',''),c=>Number(c)-1),'Đi nét theo mẫu bằng cách chạm từng chấm hoặc kéo. Nhấc tay giữa hai nét.'],
    echo:()=>[range(4),range(4+random(3)).map(()=>random(4)),'Xem các phím sáng rồi chơi lại đúng thứ tự. Có thể nghe mẫu nhiều lần.'],
    spell:()=>{const t=Array.from(arg.toUpperCase().replaceAll(' ',''));return [mix(t),t,'Chọn từng chữ để ghép từ theo tình tiết. Chú ý cả dấu tiếng Việt.'];},
    phrase:()=>{const t=arg.split('/');return [mix(t),t,'Ghép các mảnh lời kể theo đúng trình tự.'];}
  };
  const [buttons,sequence,help]=inputs[type](),consume=type==='spell'||type==='phrase';
  return configure([],range(buttons.length),(s,a)=>{
    if((!consume||!s.includes(a))&&buttons[a]===sequence[s.length])return s.concat(a);
  },s=>s.length===sequence.length,help,{buttons,sequence,consume,guide:s=>{
    const path=[];
    for(const v of sequence.slice(s.length))path.push(buttons.findIndex((x,i)=>x===v&&(!consume||!s.includes(i)&&!path.includes(i))));
    return path;
  }});
}

// A separate view for the active encounter. All actions are also accessible by
// discrete taps, including tracing, scratching and timing challenges.
function playTrial({book,scene,run,open,close,info,node,button,picture,reduced,sync,finish,boon}){
  const t=makeTrial(scene,book.id),kind=t.type;
  open(scene[3],'',true);
  const panel=node(info,'div','','trial '+kind);
  panel.dataset.trial=kind;
  const subtitle=node(panel,'div','','trialTitle');
  picture(subtitle,t.icon);node(subtitle,'b',book.role+' · '+trialNames[kind]);
  node(panel,'p',t.help,'trialHelp');
  const board=node(panel,'div','','board'),status=node(panel,'div','','trialStatus');
  status.setAttribute('role','status');
  let moves=[],state=t.initial,pick=-1,showing=false,showTip=false,preview=0,slow=boon===1;
  const past=[];
  function apply(i){
    if(!t.actions.includes(i))return false;
    const next=t.move(state,i);
    if(next==null||JSON.stringify(state)===JSON.stringify(next))return false;
    past.push(state);moves.push(i);state=next;return true;
  }
  for(const i of Array.isArray(run.moves)?run.moves:[]){
    if(!apply(i)||t.won(state)){state=t.initial;past.length=moves.length=0;break;}
  }
  const save=()=>{run.moves=moves;sync();};
  const undo=button('Lùi 1 bước',()=>{
    if(!past.length)return;
    state=past.pop();moves.pop();save();resetView();
  },'undoTrial','muted');
  button('Làm lại',()=>{
    moves=[];past.length=0;state=t.initial;save();resetView();
  },'resetTrial','muted');
  const hint=button('Gợi ý',()=>{showTip=true;draw();},'trialHint','alt');
  function resetView(){
    pick=-1;showTip=false;showing=false;preview++;draw();
  }
  const range=n=>Array.from({length:n},(_,i)=>i);
  const tones=[330,392,494,587];
  function play(i){
    if(showing||!panel.isConnected)return;
    if(!apply(i)){
      bells([247]);status.textContent='Chưa khớp. Thử một cách khác nhé!';
      return;
    }
    bells([kind==='echo'?tones[i]:523]);
    pick=-1;showTip=false;
    if(t.won(state)){close();finish();return;}
    save();draw();
  }
  function cue(){
    if(!showTip)return;
    const path=t.guide(state);
    if(!path?.length){
      undo.classList.add('suggest');status.textContent='Đường cụt rồi. Hãy lùi một bước.';return;
    }
    let target=path[0],expected;
    if(kind==='tower'||kind==='link'){
      const size=kind==='tower'?3:t.pairs.length;
      expected=Math.floor(target/size);
      if(kind==='link'&&pick>=0)target=size+t.right.indexOf(pick);
      else if(pick===expected)target=target%size;
      else{target=expected;if(kind==='tower'&&pick!==-1)target=pick;}
    }
    const next=board.querySelector('[data-move="'+target+'"]');
    if(next)next.classList.add('suggest');
    if(kind!=='stealth'&&kind!=='aim')status.textContent='Thử ô viền vàng.';
  }
  function draw(){
    if(!panel.isConnected)return;
    const focused=board.contains(document.activeElement)?document.activeElement.dataset.move:null;
    board.replaceChildren();status.textContent='';
    undo.disabled=!past.length;undo.classList.remove('suggest');
    board.style.setProperty('--cols',3);
    const box=(cls='',parent=board)=>node(parent,'div','',cls);
    const cell=(i,text='',cls='',parent=board,fn=()=>play(i))=>{
      const b=button(text,fn,'',cls,parent);
      b.dataset.move=i;
      if(!text)b.setAttribute('aria-label','Ô '+(i+1));
      b.disabled=showing;
      return b;
    };
    if(['maze','glide','push'].includes(kind)){
      const land=box('gridPath land');land.dataset.zone=scene[1];
      const [at,cargo]=state;
      for(let i=0;i<20;i++){
        const wall=t.walls.includes(i);
        const spot=box('stepCell'+(wall?' wall':i===t.end?' goal':''),land);
        if(i===at)picture(spot,book.actor||'hero');
        else if(wall)picture(spot,'rock');
        else if(i===cargo||i===t.end&&cargo===-1)picture(spot,t.icon);
        else if(i===t.end)spot.textContent='★';
      }
      const pad=box('arrows');
      ['↑','←','→','↓'].forEach((arrow,i)=>cell(i,arrow,'',pad));
      pad.onkeydown=e=>{
        const i=['ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].indexOf(e.key);
        if(i>=0){e.preventDefault();play(i);}
      };
      status.textContent=moves.length+' bước';
    }else if(kind==='trace'||kind==='circuit'){
      const grid=box('rune');
      if(kind==='trace'){
        const path=node(grid,'span','','lineArt');
        const line=(count,stroke)=>t.arg.split('0').map(part=>{
          const points=Array.from(part).slice(0,Math.max(count,0)).map(c=>{
            const i=Number(c)-1;
            return [i%3*30+15,Math.floor(i/3)*30+15].join(',');
          });
          count-=part.length;
          return '<polyline points="'+points.join(' ')+'" '+stroke+' fill="none"/>';
        }).join('');
        path.innerHTML='<svg viewBox="0 0 90 90">'+line(t.sequence.length,'stroke="#9dad99" stroke-dasharray="2 2"')+
          line(state.length,'stroke="#178760" stroke-width="3"')+'</svg>';
      }
      for(let i=0;i<9;i++){
        if(kind==='trace'){
          const b=cell(i,String(i+1),state.includes(i)?'lit':'',grid);
          if(state.at(-1)===i)b.classList.add('current');
        }else picture(cell(i,'',state>>i&1?'lit':'dim',grid),t.icon);
      }
      if(kind==='trace'){
        status.textContent=t.arg.split('0').map(a=>Array.from(a).join(' → ')).join(' / ')+'  ·  '+state.length+'/'+t.sequence.length;
      }else status.textContent=state.toString(2).replaceAll('0','').length+' / 9 ô sáng';
    }else if(kind==='reveal'){
      const veil=box('veil');
      picture(veil,t.icon);
      for(let i=0;i<16;i++){
        const b=cell(i,'',state.includes(i)?'clear':'',veil);b.disabled=state.includes(i);
      }
      status.textContent=state.length+' / 12 mảnh';
    }else if(kind==='tower'){
      for(let i=0;i<3;i++){
        const b=cell(i,'','pole'+(pick===i?' selected':''),board,()=>{
          if(pick<0||pick===i){pick=pick===i?-1:i;draw();return;}
          const from=pick;pick=-1;draw();play(from*3+i);
        });
        node(b,'b',(t.right===i?'★ ':'')+String.fromCharCode(i+65));
        state.forEach((at,index)=>{
          if(at===i)node(b,'span',String(index+1),'disk disk'+index);
        });
      }
      status.textContent=pick===-1?'Chọn cột đi':'Chọn cột đến';
    }else if(kind==='pour'){
      const glasses=box('glasses');
      [t.small,t.big].forEach((n,i)=>{
        const glass=box('glass',glasses);
        glass.style.setProperty('--fill',100*state[i]/n+'%');
        node(glass,'b',(i?'B':'A')+' · '+state[i]+'/'+n);
      });
      board.style.setProperty('--cols',2);
      ['Đổ đầy A','Đổ đầy B','Đổ hết A','Đổ hết B','Rót A → B','Rót B → A'].forEach((s,i)=>cell(i,s));
    }else if(kind==='dial'||kind==='weigh'){
      const n=kind==='dial'?state:t.sum(state);
      const readout=box('readout');
      const bar=node(readout,'progress');bar.max=t.amount;bar.value=n;
      node(readout,'b',n+' / '+t.amount);
      if(kind==='dial'){
        board.style.setProperty('--cols',2);cell(0,'+ '+t.step);cell(1,'− '+t.other);
      }else{
        t.weights.forEach((w,i)=>picture(cell(i,String(w),state>>i&1?'selected':''),t.icon));
        if(n>t.amount)status.textContent='Quá '+(n-t.amount)+' phần. Bỏ bớt một phần nhé.';
      }
    }else if(kind==='link'){
      board.style.setProperty('--cols',2);
      const n=t.pairs.length;
      t.pairs.forEach(([left],i)=>{
        const j=t.right[i];
        const a=cell(i,left,state.includes(i)?'lit':pick===i?'selected':'',board,()=>{
          pick=i;draw();
        });
        a.disabled=state.includes(i);
        const b=cell(i+n,t.pairs[j][1],state.includes(j)?'lit':'',board,()=>play(pick*n+i));
        b.disabled=state.includes(j)||pick<0;
      });
      status.textContent=state.length+' / '+n+' cặp';
    }else if(kind==='echo'){
      const pads=box('pads');
      ['Mi','Sol','Si','Rê'].forEach((s,i)=>cell(i,s,'tone tone'+i,pads));
      const b=button('▶ Nghe mẫu',previewNotes,'repeatNotes','',board);b.disabled=showing;
      status.textContent=showing?'Nghe và xem phím sáng…':state.length+' / '+t.sequence.length+' nốt';
      if(reduced||showTip)status.textContent=t.sequence.map(i=>['Mi','Sol','Si','Rê'][i]).join(' · ')+' ('+state.length+')';
    }else if(kind==='aim'||kind==='stealth'){
      const aim=kind==='aim',track=box('timing');
      const pos=reduced?50:aim?t.offsets[state]:50;
      const target=box('bull',track);target.style.left=pos+'%';
      const marker=node(track,'i','', 'pointer');
      marker.style.animationDuration=(slow?3.1:aim?1.5:1.9)+'s';
      if(!aim){
        const sign=node(board,'span','','lookout');
        sign.style.animationDuration=marker.style.animationDuration;
        node(sign,'b','Dừng');node(sign,'b','Đi!');
      }
      const trigger=cell(0,aim?'Ngắm và thả':'Tiến một bước','strike',board,()=>{
        const rail=track.getBoundingClientRect();
        const x=100*(marker.getBoundingClientRect().left-rail.left)/rail.width;
        if(reduced||Math.abs(x-pos)<=(aim?12:22)){play(0);return;}
        status.textContent='Đợi khi vạch vào vùng xanh nhé.';bells([294]);
      });
      trigger.setAttribute('aria-label',trigger.textContent);
      if(!reduced&&!slow)button('Chậm lại',()=>{slow=true;draw();},'slower','',board);
      status.textContent=state+' / '+t.goal+(aim?' lần trúng':' bước an toàn');
    }else{
      const spelling=kind==='spell',answer=box('utterance');
      let cursor=0;
      answer.textContent=spelling?Array.from(t.arg.toUpperCase(),c=>c===' '?'  ':cursor++<state.length?c:'_').join(' '):
        state.map(i=>t.buttons[i]).join(' ')||'…';
      board.style.setProperty('--cols',spelling?Math.min(5,t.buttons.length):2);
      t.buttons.forEach((s,i)=>{cell(i,s).disabled=state.includes(i);});
    }
    if(showTip)cue();
    if(focused!=null)board.querySelector('[data-move="'+focused+'"]:enabled')?.focus({preventScroll:true});
  }
  function previewNotes(){
    const token=++preview;
    showing=true;draw();
    const pads=Array.from(board.querySelectorAll('.tone'));
    const rate=slow?810:610;
    function flash(index){
      if(!panel.isConnected||!el('card').open||preview!==token)return;
      if(index===t.sequence.length){showing=false;draw();return;}
      const i=t.sequence[index];
      pads[i].classList.add('pulse');bells([tones[i]]);
      setTimeout(()=>pads[i].classList.remove('pulse'),rate*.7);
      setTimeout(()=>flash(index+1),rate);
    }
    flash(0);
  }
  if(kind==='trace'||kind==='reveal'){
    let stroke=null,previous=null;
    board.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||!e.target.closest('[data-move]'))return;
      stroke=e.pointerId;board.setPointerCapture(stroke);swipe(e);
    };
    function swipe(e){
      if(stroke!==e.pointerId)return;
      const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-move]');
      if(!tile||!board.contains(tile))return;
      const i=Number(tile.dataset.move);
      if(i===previous)return;
      previous=i;
      if(kind==='reveal'||i===t.sequence[state.length])play(i);
    }
    board.onpointermove=swipe;
    board.onlostpointercapture=board.onpointercancel=board.onpointerup=()=>{stroke=previous=null;};
    board.addEventListener('click',e=>{if(e.detail)e.stopImmediatePropagation();},true);
  }
  if(boon===0&&!moves.length)showTip=true;
  draw();
  if(kind==='echo'&&!reduced)previewNotes();
}
