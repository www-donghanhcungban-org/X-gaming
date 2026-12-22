// Load only the requested 100-word clip pack. All files are served with the game.
const voiceBank=Object.create(null);
const speechBook=(()=>{
  const packs=new Map(), pendingPacks=new Map();
  Object.values(courses).flatMap(c=>c[1]).forEach(([word],i)=>packs.set(word,Math.floor(i/100)));
  let serial=0;
  const player=document.getElementById('reader');
  function load(word) {
    if (voiceBank[word]) return Promise.resolve();
    const n=packs.get(word);
    if(n===undefined) return Promise.reject(new Error('Unknown word'));
    if(!pendingPacks.has(n)){
      const script=document.createElement('script');
      script.src='audio/'+n+'.js';
      pendingPacks.set(n,new Promise((resolve,reject)=>{
        script.onload=()=>resolve();
        script.onerror=()=>{pendingPacks.delete(n); reject(new Error('Audio unavailable'));};
        document.head.append(script);
      }));
    }
    return pendingPacks.get(n);
  }
  function stop(){
    serial++;player.pause();
    if(window.speechSynthesis)speechSynthesis.cancel();
  }
  async function say(word,extended=false){
    stop();
    const key=serial;
    const tip=document.getElementById('voiceTip');
    tip.hidden=true;
    try{
      const example=extended && islandVoices[word];
      if(!example&&!voiceBank[word]) await load(word);
      if(key!==serial)return;
      const audio=example||voiceBank[word];
      if(!audio)throw Error('Missing clip');
      player.src='data:audio/mpeg;base64,'+audio;
      await player.play();
    }catch(e){
      if(key!==serial)return;
      const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en[-_]/i.test(v.lang));
      if(voice){
        const msg=new SpeechSynthesisUtterance(word);msg.voice=voice;msg.rate=.84;
        speechSynthesis.speak(msg);
      }else{
        tip.textContent='Chạm nút loa để thử nghe lại.';tip.hidden=false;
      }
    }
  }
  return {say,stop,load};
})();
