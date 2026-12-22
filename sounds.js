'use strict';
// Public DHCB word recordings only. Never call the metered endpoints from Pages.
const DHCBVoice = (() => {
  const base = 'https://pub-8fa372ee9e1a4e31b3ec9f943c116c6e.r2.dev/pronunciations/';
  const voices = {Kore:'Kore · Nữ', Aoede:'Aoede · Nữ', Puck:'Puck · Nam', Charon:'Charon · Nam'};
  let voice = 'Kore', turn=0, cancelMedia, speaker, offline=location.protocol==='file:';
  try {
    const choice=localStorage.getItem('dhcb.islandVoice');
    if(Object.hasOwn(voices, choice)) voice=choice;
  } catch {}
  const rows = Object.values(courses).flatMap(([,list])=>list.map(row=>row.slice()));
  rows.forEach((r,i)=>r.push(...phonetics[i]));
  rows.push(...bonusWords);
  const core=rows.length, ids = new Map();
  const packs = Object.create(null), loading=new Map(), unavailable=new Map();
  function indexRows(from) {
    for(let i=from;i<rows.length;i++) ids.set(rows[i][0].toLowerCase(),i);
  }
  indexRows(0);
  const row = word=>rows[ids.get(word.toLowerCase())];
  function load(path) {
    if(!loading.has(path)){
      const promise=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=path;
        script.onload=()=>{script.remove();resolve();};
        script.onerror=()=>{script.remove();reject(new Error(path));};
        document.head.append(script);
      });
      loading.set(path,promise);
      promise.catch(()=>loading.delete(path));
    }
    return loading.get(path);
  }
  async function family(){
    if(typeof familyWords==='undefined') await load('family.js');
    if(rows.length===core){ rows.push(...familyWords);indexRows(core); }
    return rows;
  }
  function stop(){
    turn++;
    if(cancelMedia)cancelMedia();
    if(speaker) { speaker.pause(); speaker.removeAttribute('src'); speaker.load(); }
    window.speechSynthesis?.cancel();
  }
  function online(value){
    stop();
    offline=!value;
    unavailable.clear();
  }
  function choose(name){
    if(!Object.hasOwn(voices,name))return;
    stop(); voice=name;
    try{localStorage.setItem('dhcb.islandVoice',name);}catch{}
  }
  function urls(word, name){
    const file=base+encodeURIComponent(word.trim().toLowerCase())+'-'+name;
    // seed-pronunciations.ts uses the first form; pronunciation.ts includes lang.
    return [file+'.mp3',file+'-en-US.mp3'];
  }
  function play(url,rate,onStart){
    return new Promise(resolve=>{
      speaker??=new Audio();
      const audio=speaker;
      let ended=false;
      const done=ok=>{
        if(ended)return;
        ended=true;clearTimeout(timeout);
        audio.onplaying=audio.onerror=audio.onended=cancelMedia=null;
        if(!ok)audio.pause();
        resolve(ok);
      };
      const timeout=setTimeout(()=>done(false),3200);
      cancelMedia=()=>done(false);
      audio.onplaying=()=>{clearTimeout(timeout);onStart();};
      audio.onended=()=>done(true);
      audio.onerror=()=>done(false);
      audio.src=url;
      audio.playbackRate=rate;
      audio.play().catch(()=>done(false));
    });
  }
  async function bundled(id,sentence){
    if(id==null || (sentence&&id>=core))return;
    const n=sentence?48:144;
    const key=(sentence?'s':'w')+Math.floor(id/n);
    if(!packs[key])await load('voice/'+key+'.js');
    const clip=packs[key]?.[id%n];
    if(clip)return 'data:audio/mpeg;base64,'+clip;
  }
  function device(text,rate,onStart){
    const local=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en[-_]/i.test(v.lang));
    if(!local)return false;
    const u=new SpeechSynthesisUtterance(text);
    u.voice=local;u.lang=local.lang;u.rate=rate*.9;
    u.onstart=onStart;
    window.speechSynthesis.speak(u);
    return true;
  }
  async function say(word,kind='word',target=null,rate=1){
    stop();
    const serial=turn, id=ids.get(word.toLowerCase()), item=rows[id];
    if(!item)return;
    const active=()=>serial===turn;
    const announce=text=>{if(active()&&target)target.textContent=text;};
    const name=voice;
    let source='';
    if(kind!=='sentence'){
      announce('Đang tải giọng đọc…');
      if(!offline&&navigator.onLine!==false){
        for(const url of urls(word,name)){
          if((unavailable.get(url)||0)>Date.now())continue;
          const label='DHCB · '+name;
          if(await play(url,rate,()=>announce(label))){source=label;break;}
          if(!active())return;
          unavailable.set(url,Date.now()+60000);
        }
      }
      if(!active())return;
      if(!source){
        const url=await bundled(id,false).catch(()=>null);
        if(!active())return;
        source='Giọng dự phòng · CMU';
        if(!url || !await play(url,rate,()=>announce(source))){
          if(active()&&!device(item[0],rate,()=>announce('Giọng trên máy')))announce('Chạm để nghe lại');
          return;
        }
      }
      if(kind==='word'||!active())return;
    }
    if(!active())return;
    const prefix=source?source+' · ':'';
    announce(prefix+'Đang tải câu…');
    const url=await bundled(id,true).catch(()=>null);
    if(!active())return;
    if(url && await play(url,rate,()=>announce(prefix+'Câu mẫu CMU')))return;
    if(!active())return;
    if(!device(item[2],rate,()=>announce(prefix+'Câu mẫu trên máy')))
      announce(prefix+'Máy chưa có giọng Anh để đọc câu này.');
  }
  return {say,stop,choose,online,get connected(){return !offline;},voices,get voice(){return voice;},urls,row,rows,core,family,packs};
})();
