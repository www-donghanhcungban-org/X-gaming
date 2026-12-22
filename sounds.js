'use strict';
// Public DHCB word recordings only. Never call the metered endpoints from Pages.
const DHCBVoice = (() => {
  const base = 'https://pub-8fa372ee9e1a4e31b3ec9f943c116c6e.r2.dev/pronunciations/';
  const voices = {Kore:'Kore · Nữ', Aoede:'Aoede · Nữ', Puck:'Puck · Nam', Charon:'Charon · Nam'};
  // DHCB scripts/seed-all.ts, OLD_VOICE_ALIAS. Renaming the DB entry kept
  // its original MP3 URL. New seed and API files use the canonical voice.
  const legacy = {Kore:'female', Aoede:'female2', Puck:'male', Charon:'male2'};
  let voice = 'Kore', turn=0, cancelMedia, speaker, offline=location.protocol==='file:';
  try {
    const choice=localStorage.getItem('dhcb.islandVoice');
    if(Object.hasOwn(voices, choice)) voice=choice;
  } catch {}
  const rows = Object.values(courses).flatMap(([,list])=>list.map(row=>row.slice()));
  rows.forEach((r,i)=>r.push(...phonetics[i]));
  rows.push(...bonusWords);
  const core=rows.length, ids = new Map();
  const packs = Object.create(null), loading=new Map(), unavailable=new Map(), resolved=new Map();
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
    if(typeof StoryVoice!=="undefined")StoryVoice.stop();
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
    if(!Object.hasOwn(voices,name))return [];
    const normalized=word.trim().toLowerCase();
    const key=encodeURIComponent(normalized);
    // R2 stores the percent escapes literally when the seed script encodes
    // the word before upload. Also support older keys containing raw spaces.
    const keys=[...new Set([encodeURIComponent(key),key])];
    // Extended dictionary entries and phrases often acquired the second
    // pair of voices after the rename. The first pair kept the old keys.
    const newer=(name==='Aoede'||name==='Charon') &&
      (ids.get(normalized)>=core || normalized.includes(' '));
    const suffixes=newer?[name,legacy[name]]:[legacy[name],name];
    suffixes.push(name+'-en-US');
    const remote=keys.flatMap(k=>suffixes.map(v=>base+k+'-'+v+'.mp3'));
    // Keep game audio on Pages. Only the optional online mode of a downloaded
    // copy and unmirrored dictionary words need to go straight to DHCB's CDN.
    const file=typeof dhcbFiles!=='undefined' && dhcbFiles[normalized]?.[name];
    if(!file)return remote;
    const local=location.protocol==='file:'?[]:['pronunciations/'+file];
    return [...new Set([...local,base+file,...remote])];
  }
  function play(url,rate,onStart,wait=3200){
    return new Promise(resolve=>{
      speaker??=new Audio();
      const audio=speaker;
      let ended=false,started=false;
      const done=ok=>{
        if(ended)return;
        ended=true;clearTimeout(timeout);
        audio.onplaying=audio.onerror=audio.onended=cancelMedia=null;
        if(!ok)audio.pause();
        resolve(ok);
      };
      const timeout=setTimeout(()=>done(false),wait);
      cancelMedia=()=>done(false);
      audio.onplaying=()=>{started=true;clearTimeout(timeout);onStart();};
      audio.onended=()=>done(started);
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
    const serial=turn, id=ids.get(word.trim().toLowerCase()), item=rows[id];
    if(!item)return;
    const active=()=>serial===turn;
    const announce=text=>{if(active()&&target)target.textContent=text;};
    const name=voice;
    let source='';
    if(kind!=='sentence'){
      announce('Đang tải giọng đọc…');
      if(!offline&&navigator.onLine!==false){
        const key=id+':'+name, preferred=resolved.get(key);
        const candidates=urls(item[0],name);
        const deadline=Date.now()+4500;
        for(const url of new Set(preferred?[preferred,...candidates]:candidates)){
          if((unavailable.get(url)||0)>Date.now())continue;
          const left=deadline-Date.now();
          if(left<=0)break;
          const label='DHCB · '+name;
          const played=await play(url,rate,()=>announce(label),Math.min(3200,left));
          if(!active())return;
          if(played){
            resolved.set(key,url);
            unavailable.delete(url);
            source=label;
            break;
          }
          if(url===preferred)resolved.delete(key);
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
