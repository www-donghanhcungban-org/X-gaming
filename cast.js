'use strict';
// Assign once per story and eligible pool. Local voices are never labelled DHCB.
function distributeVoices(actors,voices,gender,previous=[],random=Math.random){
  const used=new Set(),result=[];
  for(const [i,[,sex]] of actors.entries()){
    const compatible=voices.filter(v=>sex==='n'||gender[v]===sex);
    const pool=compatible.length?compatible:voices;
    const fresh=pool.filter(v=>!used.has(v));
    const options=fresh.length?fresh:pool;
    const voice=voices.includes(previous?.[i])?previous[i]:options[Math.floor(random()*options.length)];
    result.push(voice);
    used.add(voice);
  }
  return result;
}
const StoryVoice=(()=>{
  const dhcb='https://www.donghanhcungban.org';
  window.speechSynthesis?.getVoices();
  let port,allowed=[],pending,serial=0,opening=false,check,connect;
  const changed=()=>window.dispatchEvent(new Event('storyvoices'));
  const local=lang=>(window.speechSynthesis?.getVoices()||[])
    .filter(v=>v.localService&&v.lang.slice(0,2).toLowerCase()===lang.slice(0,2))
    .sort((a,b)=>a.voiceURI.localeCompare(b.voiceURI));
  const actor=(book,index)=>{
    const [actors,roles]=storyActors[book];
    const selected=read('line.'+book+'.'+index,null);
    return Number.isInteger(selected)&&actors[selected]?selected:roles[index]||0;
  };
  function slots(book,pool,kind,gender){
    const key='cast.v1.'+book+'.'+kind;
    const old=read(key,[]);
    const picks=distributeVoices(storyActors[book][0],pool,gender,old);
    if(JSON.stringify(picks)!==JSON.stringify(old))save(key,picks);
    return picks;
  }
  function device(book,lang){
    const pool=local(lang);
    const picks=pool.length?slots(book,pool.map(v=>v.voiceURI),lang,{}):[];
    return {pool,picks,key:'cast.v1.'+book+'.'+lang};
  }
  function remote(book){
    // Remember a separate assignment for each set of permissions. Switching
    // accounts cannot re-enable an unavailable voice using a saved choice.
    const key='dhcb.'+allowed.join('.');
    return {key:'cast.v1.'+book+'.'+key,picks:slots(book,allowed,key,voiceRoster)};
  }
  function voiceFor(book,role,lang){
    const voice=remote(book).picks[role];
    if(lang!=='vi-VN'||!voice?.startsWith('Studio-'))return voice;
    return voice==='Studio-O'?'Kore':'Puck';
  }
  function finish(text=''){
    if(!pending)return;
    const last=pending;
    pending=null;
    clearTimeout(last.timer);
    last.report(text,false);
  }
  function stop(){
    if(!pending)return;
    if(pending.remote)port?.postMessage({type:'stop'});
    finish();
    window.speechSynthesis?.cancel();
  }
  function disconnect(){
    stop();
    clearInterval(check);
    if(connect)window.removeEventListener('message',connect);
    port?.postMessage({type:'disconnect'});
    port?.close();port=null;allowed=[];opening=false;
    changed();
  }
  function receive({data}){
    if(data?.type==='closed'){disconnect();return;}
    if(!pending?.remote||pending.id!==data?.request)return;
    if(data.type==='playing'&&allowed.includes(data.voice)){
      pending.report('DHCB · '+data.voice,true);
      clearTimeout(pending.timer);
      pending.timer=setTimeout(()=>stop(),180000);
    }else if(data.type==='ended')finish('Đã nghe · DHCB');
    else if(data.type==='error')finish(data.reason==='busy'?'Đang tải câu trước, hãy thử lại sau.':
      'DHCB chưa đọc được. Kiểm tra mạng, quyền và lượt còn lại trong thẻ DHCB.');
  }
  if(location.origin==='https://www-donghanhcungban-org.github.io'&&window.opener&&
    new URLSearchParams(location.search).get('dhcb')==='1'){
    opening=true;
    connect=e=>{
      if(e.origin!==dhcb||e.source!==window.opener||e.data?.type!=='ready'||e.data.v!==1||
        !Array.isArray(e.data.voices)||!e.ports[0])return;
      const ids=Object.keys(voiceRoster).filter(v=>e.data.voices.includes(v));
      if(!ids.length)return;
      window.removeEventListener('message',connect);
      port=e.ports[0];port.onmessage=receive;
      allowed=ids;opening=false;changed();
    };
    window.addEventListener('message',connect);
    window.opener.postMessage({type:'xgame:hello',v:1},dhcb);
    setTimeout(()=>{if(opening){opening=false;changed();}},6000);
    window.addEventListener('pagehide',()=>{
      // Keep the host available for a fresh handshake on reload.
      stop();
      port?.close();
      port=null;allowed=[];opening=false;
      clearInterval(check);
      window.removeEventListener('message',connect);
    });
    window.addEventListener('pageshow',e=>{if(e.persisted)changed();});
    check=setInterval(()=>{
      if(!window.opener||window.opener.closed){clearInterval(check);disconnect();}
    },2000);
  }
  function play(book,index,lang,text,report){
    DHCBVoice.stop();
    const role=actor(book,index);
    const id=++serial;
    pending={id,report,remote:Boolean(port)};
    if(port){
      const voice=voiceFor(book,role,lang);
      report('Đang tải · '+voice,true);
      port.postMessage({type:'play',request:id,book,index,lang,voice});
      pending.timer=setTimeout(()=>{
        port?.postMessage({type:'stop'});
        finish('Chưa nhận được âm thanh. Hãy kiểm tra thẻ DHCB.');
      },35000);
      return;
    }
    const {pool,picks}=device(book,lang);
    if(!pool.length){
      finish('Máy chưa có giọng '+(lang==='vi-VN'?'Việt':'Anh')+'. Mở Phân vai để kết nối DHCB.');
      return;
    }
    const picked=picks[role];
    const u=new SpeechSynthesisUtterance(text);
    u.lang=lang;u.voice=pool.find(v=>v.voiceURI===picked);
    // Vary delivery even on devices with only one installed local voice.
    u.pitch=[1,1.1,.9,1.18,.84,1.04][role%6];u.rate=role ? .96 : .92;
    const name='Máy · '+u.voice.name;
    report(name,true);
    u.onend=()=>{if(pending?.id===id)finish(name);};
    u.onerror=()=>{if(pending?.id===id)finish('Máy không phát được câu này.');};
    window.speechSynthesis.speak(u);
  }
  return {actor,play,stop,device,remote,voiceFor,dhcb,disconnect,get allowed(){return allowed;},get opening(){return opening;}};
})();

function storyVoiceControls({node,button,info,open}){
  const voice=StoryVoice;
  function choose(parent,title,items,value,update){
    const select=node(parent,'select');
    select.setAttribute('aria-label',title);
    for(const [id,label] of items){
      const option=node(select,'option',label);
      option.value=id;
      option.selected=id===value;
    }
    select.onchange=()=>{voice.stop();update(select.value);};
    return select;
  }
  function line(parent,b,index,text){
    const actors=storyActors[b.id][0],row=node(parent,'div','','speakLine');
    const status=node(parent,'small','','castStatus');
    status.setAttribute('aria-live','polite');
    choose(row,'Người đọc dòng '+(index+1),actors.map(([name],n)=>[n,name]),voice.actor(b.id,index),
      value=>{save('line.'+b.id+'.'+index,Number(value));status.textContent='';});
    const langs=['vi-VN','en-US'];
    for(const [n,label] of ['Việt','Anh'].entries()){
      const btn=button('▶ '+label,()=>{
        if(btn.dataset.active==='yes'){voice.stop();return;}
        voice.play(b.id,index,langs[n],text[n],(message,playing)=>{
          btn.dataset.active=playing?'yes':'';
          btn.textContent=(playing?'■ ':'▶ ')+label;
          status.textContent=message;
        });
      },'','castPlay',row);
      btn.dataset.lang=langs[n];
    }
  }
  let render,refreshDevice;
  window.speechSynthesis?.addEventListener('voiceschanged',()=>refreshDevice?.());
  function badge(b,back,parent){
    const btn=button('',()=>panel(b,back),'storyCast','alt',parent);
    const refresh=()=>{btn.textContent=voice.allowed.length?'Phân vai · '+voice.allowed.length+' giọng DHCB':
      voice.opening?'Đang kết nối…':'Phân vai · Kết nối DHCB';};
    refresh();
    render={anchor:btn,refresh};
  }
  window.addEventListener('storyvoices',()=>{if(render?.anchor.isConnected)render.refresh();});
  function panel(b,back){
    refreshDevice=null;
    open('Phân vai',b.cover,true);
    const actors=storyActors[b.id][0];
    const label=node(info,'b',excerpts[b.id].title,'roleTag');
    render={anchor:label,refresh:()=>panel(b,back)};
    node(info,'p','Mỗi vai được bốc giọng một lần và lưu trên máy. Trong bản đọc, bạn có thể đổi người đọc từng dòng.');
    if(voice.allowed.length){
      const {picks,key}=voice.remote(b.id);
      node(info,'small','Đã kết nối '+voice.allowed.length+' giọng DHCB. Mỗi lần bấm nghe có thể dùng lượt của tài khoản. Giữ thẻ DHCB mở.');
      const rows=node(info,'div','','roles');
      for(const [i,[name]] of actors.entries()){
        const row=node(rows,'label');
        node(row,'b',name);
        choose(row,'Giọng của '+name,voice.allowed.map(v=>[v,v]),picks[i],v=>{
          picks[i]=v;save(key,picks);
        });
      }
      if(voice.allowed.includes('Studio-O'))node(info,'small','Studio chỉ đọc tiếng Anh. Tiếng Việt dùng Kore cho Studio-O và Puck cho Studio-Q.');
      button('Bốc lại giọng truyện này',()=>{save(key,[]);panel(b,back);},'recast','alt');
      button('Dùng giọng máy',()=>{voice.disconnect();},'disconnectVoice','muted');
    }else{
      node(info,'small','Đang dùng giọng có sẵn trên máy. Kết nối để nghe giọng DHCB theo gói và hạn mức. Câu mới có thể dùng lượt.');
      const settings=node(info,'div','','deviceVoices');
      function listVoices(){
        settings.replaceChildren();
        for(const [lang,title] of [['vi-VN','Việt'],['en-US','Anh']]){
          const {pool,picks,key}=voice.device(b.id,lang);
          const rows=node(settings,'div','','roles');
          node(rows,'b','Tiếng '+title);
          if(!pool.length){
            node(rows,'small','Máy chưa có giọng tiếng '+title+'.');
            continue;
          }
          for(const [i,[name]] of actors.entries()){
            const row=node(rows,'label');
            node(row,'b',name);
            choose(row,'Giọng tiếng '+title+' của '+name,pool.map(v=>[v.voiceURI,v.name]),picks[i],v=>{
              picks[i]=v;save(key,picks);
            });
          }
        }
      }
      listVoices();
      refreshDevice=()=>{if(settings.isConnected)listVoices();};
      const link=node(info,'a','Kết nối với DHCB ↗','connectVoice');
      link.href=voice.dhcb+'/goc-hoc-tap/english/truyen?xgame=voice&story='+encodeURIComponent(b.id);
      link.target='_blank';link.rel='noopener noreferrer';
      node(info,'small','Trong thẻ DHCB, bấm mở game. Tiếp tục chơi ở thẻ game mới và giữ thẻ DHCB mở.');
    }
    button('Quay lại',back,'backCast');
  }
  return {line,badge};
}
