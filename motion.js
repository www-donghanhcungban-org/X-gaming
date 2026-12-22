'use strict';
// Positions are percentages of the map. Velocity is in map widths per second
// on both axes, so diagonal movement and portrait screens get the same speed.
function islandMotion({map,hero,reduced,blocked,nearby,change,onTravel}){
  const held=new Set(), taps=new Map(), stick=el('stick'), pin=el('waypoint'), pace=el('pace');
  const terrain=el('terrain');
  const pad=el('thumbPad'),knob=pad.querySelector('i'),use=el('touchUse');
  const keys={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0],
    w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]};
  const modes=[['Đi bộ',.36],['Chạy',.61],['Lướt',.86]];
  let mode=read('islandPace',1);
  if(!Number.isInteger(mode)||!modes[mode])mode=1;
  let x=45,y=55,width=1,height=1,vx=0,vy=0,frame=0,last=null,stride=0;
  let path=[],done=null,pointer=null,ignoreTap=false,pose='';
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const edge=()=>map.dataset.zone==0?77:map.dataset.zone==3?70:94;
  const bridge=b=>b>=49&&b<=56;
  const dist=(a,b)=>Math.hypot(a-x,(b-y)*height/width);
  function label(){
    pace.textContent=modes[mode][0];
    pace.setAttribute('aria-label','Tốc độ · '+modes[mode][0]+'. Chạm để đổi');
    hero.dataset.pace=mode;
  }
  label();
  pace.onclick=()=>{mode=(mode+1)%modes.length;save('islandPace',mode);label();};
  const escort=el('escort');
  let escortSide=null;
  function place(){
    const moving=!!frame||last!==null;
    const left=width*x/100,top=height*y/100;
    const offset=moving?'translate3d('+left+'px,'+top+'px,0)':
      'translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
    hero.style.transform=offset+' translate(-50%,-91%)';
    if(escortSide!==(x<19)){
      escortSide=x<19;escort.style.left=escortSide?'92%':'-52%';
    }
  }
  function resize(){
    width=terrain.clientWidth||1;height=terrain.clientHeight||1;place();
  }
  resize();
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(terrain);
  else window.addEventListener('resize',resize);
  function idle(){
    IslandCast.rest();
    hero.classList.remove('walk');
    pose='';stride=0;last=null;vx=vy=0;
    pin.hidden=true;place();
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;
    path=[];done=null;held.clear();taps.clear();clearPointer();idle();
  }
  function reset(a=45,b=55){
    stop();x=a;y=b;IslandCast.rest(true);place();
  }
  function request(){
    if(!frame)frame=requestAnimationFrame(step);
  }
  function animate(dx,dy,d){
    if(d<.000001)return;
    stride+=d;
    const side=Math.abs(dx)>Math.abs(dy)*.78;
    const dir=side?'side':dy<0?'back':'front';
    const face=dx<0?'left':'right';
    const next=dir+Math.floor(stride/.044)%4;
    if(next!==pose||face!==hero.dataset.facing){
      hero.classList.add('walk');
      hero.dataset.pose=next;
      hero.dataset.facing=face;
      pose=next;
    }
  }
  function step(now){
    frame=0;
    if(blocked()){stop();return;}
    const dt=last===null?1/60:clamp((now-last)/1000,.001,.05);
    last=now;
    const ratio=height/width, limit=edge();
    let ax=0,ay=0,speed=held.has('shift') ? .93 : modes[mode][1];
    const target=path[0];
    if(target){
      ax=(target[0]-x)/100;ay=(target[1]-y)*ratio/100;
    }else if(pointer?.drag){
      ax=pointer.x;ay=pointer.y;
    }else{
      // Let even a key pressed and released between two frames move the hero.
      for(const [key,remaining] of taps){
        if(remaining<=0&&!held.has(key)){taps.delete(key);continue;}
        ax+=keys[key][0];ay+=keys[key][1];
        if(remaining>0)taps.set(key,remaining-dt);
      }
    }
    if(!target)[ax,ay]=World3D.camera.direction(ax,ay);
    const length=Math.hypot(ax,ay);
    if(target&&path.length===1)speed=Math.min(speed,Math.sqrt(7*length));
    const scale=length?speed/(target?length:Math.max(1,length)):0;
    const reversing=vx*ax+vy*ay<0;
    const blend=1-Math.exp(-dt*(length&&!reversing?22:38));
    vx+=(ax*scale-vx)*blend;vy+=(ay*scale-vy)*blend;
    const oldX=x,oldY=y;
    if(target&&(length<=.002||Math.hypot(vx,vy)*dt>=length)){
      [x,y]=path.shift();
      if(!path.length){
        const arrive=done;done=null;
        idle();if(arrive)arrive();else onTravel(x,y);return;
      }
    }else{
      const nextX=clamp(x+vx*dt*100,6,94);
      let nextY=clamp(y+vy*dt*100/ratio,30,93);
      if(x>limit&&nextX>limit)nextY=clamp(nextY,49,56);
      y=nextY;x=Math.min(nextX,bridge(y)?94:limit);
    }
    const dx=(x-oldX)/100,dy=(y-oldY)*ratio/100,d=Math.hypot(dx,dy);
    if(d)place();
    if(!done&&d>.00001&&onTravel(x,y))return;
    if(!target&&((!length&&Math.hypot(vx,vy)<.01)||(!d&&length))){
      idle();return;
    }
    IslandCast.travel(dx,dy,dt);
    animate(dx,dy,d);request();
  }
  function walk(a,b,after){
    const limit=edge();
    b=clamp(b,30,93);a=clamp(a,6,bridge(b)?94:limit);
    if(reduced){stop();IslandCast.travel((a-x)/100,(b-y)*height/width/100,1);IslandCast.rest();x=a;y=b;place();if(after)after();else onTravel(x,y);return;}
    held.clear();taps.clear();path=[];done=after;
    // Route both ways through the footbridge instead of cutting across water.
    if((x>limit&&!bridge(b))||(a>limit&&!bridge(y)))path.push([limit,53]);
    path.push([a,b]);
    pin.style.left=a+'%';pin.style.top=b+'%';pin.hidden=false;
    request();
  }
  function manual(){
    path=[];done=null;pin.hidden=true;request();
  }
  document.addEventListener('keydown',e=>{
    if(blocked()||e.altKey||e.metaKey||e.ctrlKey)return;
    const key=e.key.toLowerCase();
    if(Object.hasOwn(keys,key)||key==='shift'){
      if(key!=='shift')e.preventDefault();
      if(!e.repeat){
        held.add(key);
        if(key!=='shift'){
          for(const k of taps.keys())if(!held.has(k))taps.delete(k);
          taps.set(key,.055);manual();
        }
      }
      return;
    }
    if(e.repeat)return;
    if(key==='e')nearby();
    if(/^[1-4]$/.test(key))change(Number(key)-1);
  });
  document.addEventListener('keyup',e=>{
    const key=e.key.toLowerCase();
    if(held.delete(key)&&taps.has(key)&&!blocked())request();
  });
  // A fixed origin makes it possible to steer before the first move event.
  // Capture only the steering finger. The other thumb can still interact.
  function clearPointer(){
    pointer=null;stick.hidden=true;
    pad.classList.remove('steering');
    knob.style.transform='';
  }
  function steer(e){
    if(!pointer?.pad||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.sx,dy=e.clientY-pointer.sy;
    const length=Math.hypot(dx,dy),radius=pointer.radius;
    const power=clamp((length-5)/(radius-5),0,1);
    pointer.x=length?dx/length*power:0;
    pointer.y=length?dy/length*power:0;
    knob.style.transform='translate('+pointer.x*radius+'px,'+pointer.y*radius+'px)';
    manual();
  }
  pad.addEventListener('pointerdown',e=>{
    if(e.button!==0||blocked()||pointer?.pad)return;
    e.preventDefault();
    stop();
    const box=pad.firstElementChild.getBoundingClientRect();
    pointer={pad:true,drag:true,id:e.pointerId,sx:box.left+box.width/2,
      sy:box.top+box.height/2,radius:box.width*.36};
    pad.setPointerCapture(e.pointerId);
    pad.classList.add('steering');
    steer(e);
  });
  pad.addEventListener('pointermove',steer);
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    pad.addEventListener(event,e=>{
      if(!pointer?.pad||pointer.id!==e.pointerId)return;
      clearPointer();
      if(!path.length&&!held.size)stop();
    });
  }
  pad.oncontextmenu=e=>e.preventDefault();
  // Secondary touches do not reliably generate a click on mobile browsers.
  use.onpointerdown=e=>{
    if(e.button===0&&!blocked()){
      e.preventDefault();
      nearby();
    }
  };
  use.onclick=e=>{if(!e.detail&&!blocked())nearby();};
  window.addEventListener('orientationchange',stop);
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  map.addEventListener('pointerdown',e=>{
    if(World3D.active||pointer?.pad||!e.isPrimary||e.button!==0||blocked())return;
    ignoreTap=false;
    pointer={id:e.pointerId,sx:e.clientX,sy:e.clientY,drag:false};
  });
  map.addEventListener('pointermove',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.sx,dy=e.clientY-pointer.sy;
    const length=Math.hypot(dx,dy);
    if(!pointer.drag){
      if(length<8)return;
      const box=terrain.getBoundingClientRect();
      stick.style.left=(pointer.sx-box.left)+'px';
      stick.style.top=(pointer.sy-box.top)+'px';
      stick.hidden=false;pointer.drag=true;ignoreTap=true;
      map.setPointerCapture(e.pointerId);held.clear();taps.clear();manual();
    }
    const scale=length<5?0:1/Math.max(length,38);
    pointer.x=dx*scale;pointer.y=dy*scale;request();
    stick.firstElementChild.style.transform='translate('+pointer.x*25+'px,'+pointer.y*25+'px)';
  });
  function release(e){
    if(e.type==='lostpointercapture'&&e.target!==map)return;
    if(pointer?.id===e.pointerId){pointer=null;stick.hidden=true;}
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(event,release);
  map.addEventListener('click',e=>{
    if(ignoreTap&&e.detail){e.preventDefault();e.stopImmediatePropagation();ignoreTap=false;}
  },true);
  map.onclick=e=>{
    if(blocked())return;
    const box=terrain.getBoundingClientRect();
    const [x,y]=World3D.camera.ground(e.clientX-box.left,e.clientY-box.top);
    walk(100*x/box.width,100*y/box.height);
  };
  return {stop,reset,place,walk,dist};
}
