'use strict';
const el = id => document.getElementById(id);
const topic = el('topic'), mode = el('mode'), route = el('route');
let deck, pool, index, points, streak, missed, locked, direction, record, key;

// Each habitat earns a stamp. Review cards are local to this device.
const places = {
  animals: ['🌲','Rừng xanh','Bắt thú'],
  'fruits-veggies': ['🍒','Vườn nắng','Hái quả'],
  nature: ['🌙','Đồi trăng','Khám phá']
};
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('dhcb.'+key)) ?? fallback; }
  catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem('dhcb.'+key,JSON.stringify(value)); } catch {}
};
let due = new Map(read('practice',[]));
let stamps = new Set(), journeys = read('journeys',0);
const friends = ['🐣','🐿️','🦊','🐼','🦉','🐲'];
function companion() { return friends[Math.min(journeys,friends.length-1)]; }
function mission() {
  const complete = stamps.size === 3;
  el('friend').textContent = companion();
  el('quest').textContent = complete ? 'Đủ ba dấu rồi! Cùng tìm kho báu nhé!' :
    'Ghé cả ba vùng để nhận huy hiệu cầu vồng!';
  el('regions').replaceChildren(...Object.entries(places).map(([id,[icon,name]])=>{
    const region = document.createElement('span');
    region.textContent = (stamps.has(id) ? '✓ ' : icon+' ') + name;
    region.className = stamps.has(id) ? 'earned' : '';
    return region;
  }));
}
function practice(row) {
  const word = row[0];
  if (missed.includes(row)) due.set(word,[0,0]);
  else if (due.has(word)) {
    const level = due.get(word)[1]+1;
    if (level>=4) due.delete(word);
    else due.set(word,[Date.now()+[0,1,3,7][level]*86400000,level]);
  }
  save('practice',[...due]);
}
function pending(row) {
  return due.has(row[0]) && due.get(row[0])[0]<=Date.now();
}
let audio, sound = read('sound',false);
function soundLabel() {
  el('sound').textContent = sound ? '🔊' : '🔇';
  el('sound').setAttribute('aria-label',sound?'Tắt hiệu ứng':'Bật hiệu ứng');
}
function bells(notes) {
  if (!sound || typeof AudioContext==='undefined') return;
  try {
    audio ??= new AudioContext();
    if(audio.state==='suspended') audio.resume();
    notes.forEach((frequency,i)=>{
      const osc=audio.createOscillator(), gain=audio.createGain();
      const t=audio.currentTime+i*.11;
      osc.frequency.value=frequency;
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(.07,t+.015);
      gain.gain.exponentialRampToValueAtTime(.001,t+.36);
      osc.connect(gain).connect(audio.destination);
      osc.start(t); osc.stop(t+.38);
    });
  } catch {}
}
el('sound').onclick = () => {
  sound=!sound; save('sound',sound); soundLabel(); bells([523,659,784]);
};
soundLabel();

// Three lanes, no timer or lost lives. Only the current animation can finish a catch.
let frame, stopHunt = () => {};
function chase(row, finish) {
  stopHunt();
  const area = el('arena'), critter = el('target'), tool = el('tool');
  const {id,icon} = wildlife.get(row);
  el('field').className=id;
  const decor = id==='nature' ? ['✨','⭐','✨'] : id==='animals' ? ['🌿','🍄','🌼'] : ['🌸','🌻','🍃'];
  el('scenery').replaceChildren(...Array.from({length:14},(_,i)=>{
    const part=document.createElement('span');
    part.textContent=decor[i%3];
    part.style.cssText='left:'+((i*37)%97)+'%;top:'+(i%2?22+i%4:83+i%9)+'%;font-size:'+(12+i%5*3)+'px;animation-delay:-'+i/5+'s';
    return part;
  }));
  bells([392,523]);
  const animal = id === 'animals';
  const fruit = id === 'fruits-veggies';
  let active = true, lane = -1, elapsed = 0, previous = 0;
  let goal = Math.floor(Math.random()*3);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = n => (18 + n*32) + '%';

  el('spots').hidden = true;
  area.hidden = false;


  critter.textContent = icon;
  tool.textContent = fruit ? '🧺' : '';
  tool.style.left = '50%';
  critter.style.left = place(goal);
  critter.style.top = '16%';
  const lanes = [...el('lanes').children];
  const order = shuffle([0,1,2]);
  let step = 0;
  const animals = shuffle(courses.animals[1].filter(r => r!==row)).slice(0,2);
  animals.splice(goal,0,row);
  const tokens = animal ? animals.map(r => wildlife.get(r).icon) :
    fruit ? ['','',''] : order.map(n => ['①','②','③'][n]);
  function complete() {
    if (!active) return;
    stopHunt();
    bells([659,988]);
    finish();
  }
  function move(i) {
    if (!active) return;
    if (animal) {
      if (i===goal) return complete();
      lanes[i].dataset.token='🌱';
      lanes[i].querySelector?.('canvas')?.remove();
      el('guide').textContent='Bạn ấy trốn ở bụi khác. Tìm hình '+icon+' nhé!';
      return;
    }
    if (!fruit) {
      if (order[i]!==step) {
        el('guide').textContent='Tìm ngôi sao số '+(step+1)+' nhé!';
        return;
      }
      lanes[i].className='chosen';
      lanes[i].dataset.token='⭐';
      bells([523+step*132]);
      if (++step===3) return complete();
      el('guide').textContent='Tuyệt! Tiếp theo là số '+(step+1)+'.';
      return;
    }
    lane=i;
    tool.style.left=place(i);
    lanes.forEach((b,n)=>b.className=n===i?'chosen':'');
    if(reduced) {
      if(lane===goal) complete();
      else el('guide').textContent='Đặt giỏ ngay dưới '+icon+' nhé!';
    }
  }
  function keydown(e) {
    if (e.target.tagName==='SELECT'||e.repeat) return;
    if (/^[123]$/.test(e.key)) move(+e.key-1);
    if (fruit && (e.key==='ArrowLeft'||e.key==='ArrowRight'))
      move(Math.max(0,Math.min(2,(lane<0?1:lane)+(e.key==='ArrowLeft'?-1:1))));
  }
  lanes.forEach((b,i)=>{
    b.className='';
    b.dataset.token=tokens[i];
    b.querySelector?.('canvas')?.remove();
    if(animal&&typeof IslandCast!=='undefined'){
      const art=IslandCast.portrait(animals[i][0]);
      if(art)b.append(art);
    }
    b.style.cssText='--altitude:'+[24,43,18][i]+'%';
    b.setAttribute('aria-label',['Trái','Giữa','Phải'][i]+' '+tokens[i]);
    b.onclick=()=>move(i);
  });
  if (!fruit) {
    critter.style.left='50%';
    critter.style.top='13%';
    critter.textContent=animal?'🔎 '+icon:'✨ '+icon;
    if(animal&&typeof IslandCast!=='undefined'){
      const art=IslandCast.portrait(row[0]);
      if(art){critter.textContent='🔎';critter.append(art);}
    }
    el('huntTitle').textContent=animal?'Tìm bạn thú giống hình trên!':'Thắp sáng đồi trăng!';
    el('guide').textContent=animal?'Chạm đúng bạn thú đang trốn trong bụi cây.':'Chạm các vòng sáng theo thứ tự ① → ② → ③.';
  } else {
    el('huntTitle').textContent='Hứng '+icon+' vào giỏ!';
    el('guide').textContent='Chạm bên dưới món đang rơi hoặc dùng phím ← →.';
    tool.style.left=place(1);
    if (!reduced && goal===1) { goal = Math.random()<.5?0:2; critter.style.left=place(goal); }
  }
  document.addEventListener('keydown',keydown);
  stopHunt = () => {
    active = false;
    cancelAnimationFrame(frame);
    document.removeEventListener('keydown',keydown);
    area.hidden = true;
    el('spots').hidden = false;
  };
  if (!fruit || reduced) return;
  function tick(t) {
    if (!active) return;
    elapsed+=previous?Math.min(60,t-previous):0;
    previous=t;
    const progress=Math.min(1,elapsed/2200);
    critter.style.top=(12+62*progress*progress)+'%';
    if (lane===goal && progress>=.92) return complete();
    if (progress===1) {
      elapsed=0;
      lane=-1;
      goal=(goal+1+Math.floor(Math.random()*2))%3;
      critter.style.left=place(goal);
      el('guide').textContent='Sắp được rồi! Chạm vào làn có '+icon+' nhé!';
      lanes.forEach(b=>b.className='');
    }
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}

const habitats = [
  ['animals', 'Bắt thú', '🐾🐕🐈🐦🐓🐖🐄🐎🐇🐁🐘🐅🐒🐍🐞🪽'],
  ['fruits-veggies', 'Hái quả', '🍎🍌🥭🍇🍓🍉🍍🍅🥔🥕🧅🧄🥒🥬🌽🎃🍄🥑🍋🍈'],
  ['nature', 'Khám phá', '🏞🌳🌼⛰🌊🐚🌲🌤🌙⭐🪨🏖🌱🍃🪴💨🔥🧊🌊🌎']
];
const wildlife = new Map();
for (const [id, action, symbols] of habitats) {
  courses[id][1].forEach((row, i) => wildlife.set(row, {action, icon:Array.from(symbols)[i], id}));
}
let found = new Set(), exploring, excursion, collected, optionsPool;
try {
  const saved = JSON.parse(localStorage.getItem('dhcb.album'));
  if (Array.isArray(saved)) found = new Set(saved.filter(w => [...wildlife.keys()].some(r => r[0] === w)));
} catch {}

function album() {
  el('collection').textContent = 'Sổ tay khám phá · ' + found.size + '/' + wildlife.size;
  el('detail').textContent = '';
  el('items').replaceChildren(...Array.from(wildlife, ([row, info]) => {
    const b = document.createElement('button');
    b.disabled = !found.has(row[0]);
    b.textContent = b.disabled ? '?' : info.icon;
    if(!b.disabled&&info.id==='animals'&&typeof IslandCast!=='undefined'){
      const art=IslandCast.portrait(row[0]);
      if(art)b.replaceChildren(art);
    }
    b.setAttribute('aria-label', b.disabled ? 'Chưa tìm thấy' : row[0]);
    b.onclick = () => { el('detail').textContent = row.join(' · '); DHCBVoice.say(row[0],'both'); };
    return b;
  }));
}

function explore() {
  locked = true;
  el('hunt').hidden = el('field').hidden = false;
  el('ocean').style.display = 'none'; el('play').hidden = true;
  el('field').className='';
  el('scenery').replaceChildren();
  el('album').open = false;
  mission();
  el('step').textContent = 'Lượt ' + (index+1) + '/5';
  el('travel').value = index;
  el('bag').textContent = 'Túi ' + collected + '/5';
  el('huntTitle').textContent = 'Mình đi đâu hôm nay?';
  el('guide').textContent = 'Chọn một bạn thú, một món ngon hoặc một điều kỳ thú!';
  album();
  el('spots').replaceChildren(...habitats.map(([id]) => {
    const candidates = shuffle(courses[id][1].filter(row => !deck.includes(row)));
    const row = candidates.find(pending) || candidates.find(r => !found.has(r[0])) || candidates[0];
    const {action, icon} = wildlife.get(row);
    const button = document.createElement('button');
    const symbol = document.createElement('i'), label = document.createElement('b');
    if(pending(row)) button.className='practice';
    symbol.textContent = icon;
    label.textContent = action;
    button.append(symbol,label);
    button.onclick = () => chase(row, () => {
      deck[index] = row;
      el('hunt').hidden = el('field').hidden = true;
      el('ocean').style.display = ''; el('play').hidden = false;
      question();
    });
    return button;
  }));
  if (index) el('huntTitle').setAttribute('aria-live','polite');
}

function quiet() {
  if (typeof DHCBVoice !== 'undefined') DHCBVoice.stop();
  el('arcadeVoice').textContent = '';
}
el('listen').hidden = false;
el('listen').onclick = () => {
  if (deck[index]) DHCBVoice.say(deck[index][0],'both',el('arcadeVoice'));
};

function advance() {
  quiet();
  if (exploring) explore();
  else question();
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function voyage(review) {
  stopHunt();
  excursion = topic.value === 'island';
  exploring = excursion && !review;
  stamps.clear();
  collected = 0;
  el('hunt').hidden = el('field').hidden = true;
  el('ocean').style.display = '';
  pool = excursion ? [...wildlife.keys()] : courses[topic.value][1];
  direction = mode.selectedIndex;
  deck = exploring ? Array(5).fill(null) : shuffle(review || pool).slice(0, 5);
  if (!excursion && !review) {
    const revisit = shuffle(pool.filter(pending)).slice(0,2);
    deck = shuffle([...revisit,...shuffle(pool.filter(r=>!revisit.includes(r))).slice(0,5-revisit.length)]);
  }
  missed = [];
  index = points = streak = record = 0;
  key = 'dhcb.island.' + topic.value + '.' + direction;
  try { record = Number(localStorage.getItem(key)) || 0; } catch {}
  el('end').hidden = true;
  el('play').hidden = false;
  el('bar').max = deck.length;
  display(0);
  advance();
}

function display(done) {
  const p = route.getPointAtLength(route.getTotalLength() * done / deck.length);
  el('boat').setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
  el('score').textContent = '★ ' + points;
  el('best').textContent = 'Kỷ lục ' + record;
  el('combo').textContent = '★'.repeat(streak);
  el('bar').value = done;
}

function question() {
  locked = false;
  el('hint').textContent = '';
  el('feedback').hidden = true;
  el('count').textContent = 'Câu ' + (index + 1) + ' / ' + deck.length;
  const current = deck[index];
  const info = wildlife.get(current);
  optionsPool = excursion ? courses[info.id][1] : pool;
  const gap = excursion && index % 2 === 1
    ? current[2].replace(new RegExp('\\b' + current[0] + 's?\\b', 'gi'),
        match => '____' + match.slice(current[0].length)) : current[2];
  const sentence = gap !== current[2];
  const side = sentence ? 1 : direction;
  el('prompt').className = sentence ? 'sentence' : '';
  el('prompt').textContent = (excursion ? info.icon + ' ' : '') + (sentence ? gap : current[side]);
  el('clue').textContent = sentence ? 'Điền từ · ' + current[3] : '';
  const correct = current[1 - side];
  const others = new Set(optionsPool.filter(w => w[side] !== current[side])
    .map(w => w[1 - side]));
  others.delete(correct);
  const choices = shuffle([correct, ...shuffle(others).slice(0, 2)]);
  el('answers').replaceChildren(...choices.map((value, i) => {
    const button = document.createElement('button');
    const hint = document.createElement('kbd');
    hint.textContent = i + 1;
    button.append(hint, value);
    button.dataset.correct = String(value === correct);
    button.onclick = () => answer(button);
    return button;
  }));

}

function answer(button) {
  if (locked) return;
  if (button.disabled) return;
  const current = deck[index];
  const good = button.dataset.correct === 'true';
  if (!good) {
    if (!missed.includes(current)) missed.push(current);
    button.disabled = true;
    button.className = 'wrong';
    const left = [...el('answers').children].filter(b=>!b.disabled);
    el('hint').textContent = left.length===2 ?
      'Còn hai lựa chọn. Thử lại nhé!' : 'Cùng nhớ nào! ' + current[0] + ' · ' + current[1];
    return;
  }
  locked = true;
  for (const option of el('answers').children) {
    option.disabled = true;
    if (option.dataset.correct === 'true') option.className = 'right';
  }
  el('hint').textContent = '';
  streak++;
  const gain = 1;
  points += gain;
  practice(current);
  bells([523,659,784]);
  if (excursion) {
    stamps.add(wildlife.get(current).id);
    collected++;
    found.add(current[0]);
    try { localStorage.setItem('dhcb.album', JSON.stringify([...found])); } catch {}
  }
  display(index + 1);
  el('result').textContent = (excursion ? wildlife.get(current).icon + ' ' : '') + 'Giỏi lắm! +1 ★' +
    ' · ' + current[0] + ' — ' + current[1];
  el('example').textContent = current[2];
  el('translation').textContent = current[3];
  el('feedback').hidden = false;
  el('next').textContent = index + 1 === deck.length ? 'Xem kết quả' : 'Tiếp tục →';
  el('next').focus();
}

el('next').onclick = () => {
  if (!locked || index >= deck.length) return;
  quiet();
  if (++index < deck.length) return advance();
  record = Math.max(points, record);
  try { localStorage.setItem(key, String(record)); } catch {}
  display(index);
  el('play').hidden = true;
  el('end').hidden = false;
  el('reward').textContent = '';
  if (exploring) {
    const oldFriend = companion();
    journeys++;
    save('journeys',journeys);
    const badge = stamps.size===3 ? '🌈 Huy hiệu cầu vồng' : '🏅 Huy hiệu thám hiểm';
    el('reward').textContent = badge + (oldFriend!==companion() ? ' · Bạn mới '+companion() : ' · '+companion());
    bells([523,659,784,1047]);
  }
  el('summary').textContent = '🏆 Bé đã mở kho báu!';
  el('total').textContent = 'Nhận được ' + points + ' sao · ' + missed.length + ' từ cần ôn';
  el('retry').hidden = !missed.length;
  el('review').replaceChildren(...missed.map(([word, meaning, en, vi]) => {
    const p = document.createElement('p'), note = document.createElement('small');
    note.textContent = en + ' — ' + vi;
    p.append(word + ' · ' + meaning, note);
    return p;
  }));
  el('again').focus();
};
topic.add(new Option('🏝 Thám hiểm đảo', 'island'));
const library = el('library');
library.add(new Option('Chọn chủ đề', ''));
for (const [id,[title]] of Object.entries(courses)) {
  library.add(new Option(title,id));
  if (['animals','numbers','colors','family','fruits-veggies','school'].includes(id))
    topic.add(new Option(title,id));
}
library.onchange = () => {
  const id = library.value;
  if (!id) return;
  topic.value = id;
  if (!topic.value) {
    topic.add(new Option(courses[id][0],id));
    topic.value = id;
  }
  library.value = '';
  el('grown').open = false;
  voyage();
};
topic.value = 'island';
topic.onchange = mode.onchange = el('again').onclick = () => voyage();
el('retry').onclick = () => voyage(missed);
document.addEventListener('keydown', event => {
  if (el('arcade').hidden || event.repeat || event.target.tagName === 'SELECT' || event.altKey ||
      event.ctrlKey || event.metaKey || el('play').hidden || locked) return;
  if (/^[1-3]$/.test(event.key)) el('answers').children[Number(event.key) - 1].click();
});
voyage();
