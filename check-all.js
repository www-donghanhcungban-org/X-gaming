// Run inside the actual page using Playwright. Choose both paths at each fork.
// Interact only through controls. Never edit progress or invoke the game logic.
(n)=>{
  const b=adventures[n], key=b.id, [fork,alt]=branches[key];
  const one=q=>document.querySelector(q);
  const must=(x,msg)=>{if(!x)throw Error(key+': '+msg);};
  const click=q=>{
    const e=one(q);
    must(e&&!e.disabled&&e.getClientRects().length,q+' unavailable. '+one('#cardTitle').textContent);
    e.click();
  };
  const stats=()=>JSON.parse(localStorage.getItem('dhcb.stories.v1'))[key];
  const points=()=>Number(one('#score').textContent.split(' ').at(-1));
  const initial=points();
  function solve(k,s){
    const type=s[2],layout=stats().runs[k].layout;
    must(one('#map').dataset.action===type,s[3]);
    must(document.documentElement.scrollWidth<=innerWidth,'overflow at '+s[3]);
    const bounds=one('#map').getBoundingClientRect();
    for(const tile of document.querySelectorAll('[data-slot]')){
      const r=tile.getBoundingClientRect();
      must(r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1,'cut off '+tile.textContent+' at '+s[3]);
      must(tile.querySelector('.sprite').textContent!=='📖','missing artwork '+s[5]);
    }
    const tile=i=>click('[data-slot="'+i+'"]');
    if(type==='find')layout.forEach((v,i)=>{if(!v)tile(i);});
    else if(type==='pairs'){
      for(const v of [0,1,2])layout.forEach((value,i)=>{if(v===value)tile(i);});
    }else if(['order','carry','listen'].includes(type)){
      tile(layout.indexOf(1));
      must(!one('.cleared'),'out of order accepted');
      layout.forEach((_,i)=>tile(layout.indexOf(i)));
    }else if(type==='race'){
      tile(2);must(!one('.cleared'),'missed checkpoint');
      for(let i=0;i<5;i++)tile(i);
    }else if(type==='talk'){
      tile(0);click('[data-answer="'+(1-s[7])+'"]');
      must(one('[data-answer]:disabled'),'accepted bad answer');
      click('[data-answer="'+s[7]+'"]');
    }else if(type==='ally'){tile(n%2);click('#recruit');}
    else if(type==='beat'){tile(0);for(let i=0;i<3;i++)click('#beat');}
    else{
      tile(0);
      must(one('.trial')?.dataset.trial===type,s[3]+' encounter');
      must(one('#card').scrollWidth<=one('#card').clientWidth+2,'panel overflow '+s[3]);
      let i=0;
      while(one('#trialHint')&&i++<50){
        click('#trialHint');
        click('.board .suggest');
      }
      must(i<50,'stuck '+s[3]);
    }
    must(one('.storyWord')?.textContent.includes(b.words[k]),'missing word '+s[3]);
    must(one('.passage p').textContent===excerpts[key].lines[k][0],'wrong excerpt');
    must(points()===initial+(k+1)*3,'reward '+s[3]);
  }
  const select='[data-book="'+key+'"]';
  if(!one(select))click('#nextShelf');
  click(select);
  must(one('[data-step="1"]').disabled,'lock missing');
  click('#startStory');
  b.scenes.forEach((s,k)=>{
    if(k)click('#nextStory');
    if(k===fork)click('[data-path="0"]');
    solve(k,s);
    if(k===fork){
      click('#againStory');click('[data-path="1"]');solve(k,alt);
    }
  });
  must(stats().won===b.scenes.length,'incomplete');
  click('#chooseStory');
  return b.scenes.length;
}
