'use strict';
// The game simulates movement on a flat, north-up map. All screen-space
// controls, DOM markers and WebGL share this orthographic camera.
function islandCamera(map,terrain,sky,redraw){
  const {sin,cos,min,max,hypot}=Math,clamp=(x,a,b)=>min(b,max(a,x));
  const reset=el('resetView'),trail=el('trail'),pin=el('waypoint');
  const fingers=new Map(),shifts=new WeakMap();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let active=false,yaw=0,pitch=sky,zoom=1.08,focus=null,frame=null;
  let gesture=false,span=0,swallow=false,stamp=0;
  function clear(){fingers.clear();gesture=false;span=0;}
  function update(){
    reset.querySelector('svg').style.transform='rotate('+(-yaw)+'rad)';
    reset.title='Đặt lại góc nhìn · '+Math.round(zoom*100)+'%';
    redraw();
  }
  reset.onclick=()=>{clear();yaw=0;pitch=sky;zoom=1.08;focus=null;update();};
  function enable(on){
    active=on;clear();focus=null;frame=null;swallow=false;
    reset.hidden=!on;
    if(!on){
      trail.style.transform='';pin.style.translate='';
      for(const node of document.querySelectorAll('#things .thing')){
        node.style.translate='';node.classList.remove('nearCamera');shifts.delete(node);
      }
    }
  }
  function down(e){
    if(!active||e.button!==0||el('card').open||fingers.size>=2)return;
    if(!fingers.size)swallow=false;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.target.closest(".thing")});
    if(fingers.size===2){
      const [a,b]=fingers.values();
      span=hypot(a.x-b.x,a.y-b.y);
      gesture=swallow=true;
      for(const id of fingers.keys())map.setPointerCapture(id);
    }
  }
  function move(e){
    const f=fingers.get(e.pointerId);
    if(!f)return;
    const dx=e.clientX-f.x,dy=e.clientY-f.y;
    if(!gesture&&hypot(dx,dy)<7)return;
    if(!gesture)map.setPointerCapture(e.pointerId);
    gesture=swallow=true;
    f.x=e.clientX;f.y=e.clientY;
    if(fingers.size===2){
      const [a,b]=fingers.values(),distance=hypot(a.x-b.x,a.y-b.y);
      if(span>12)zoom=clamp(zoom*distance/span,.75,2.5);
      span=distance;
    }else{
      yaw=(yaw+dx*3.8/map.clientWidth)%(2*Math.PI);
      pitch=clamp(pitch+dy*.62/map.clientHeight,.43,.82);
    }
    update();
  }
  function end(e){
    if(e.type==='lostpointercapture'&&e.target!==map)return;
    const f=fingers.get(e.pointerId);
    if(!f)return;
    fingers.delete(e.pointerId);
    const tap=!gesture&&e.type==='pointerup'&&e.pointerType==='touch'&&e.isPrimary;
    if(!fingers.size)clear();
    // Some touch browsers suppress the compatibility click right after a
    // gesture. Deliver the tap once and swallow any subsequent native click.
    if(tap&&!el('card').open){
      swallow=true;
      if(f.button){if(f.button.isConnected)f.button.click();}
      else map.dispatchEvent(new MouseEvent('click',{clientX:e.clientX,clientY:e.clientY,bubbles:true}));
    }
  }
  map.addEventListener('pointerdown',down);
  map.addEventListener('pointermove',move);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(event,end);
  map.addEventListener('click',e=>{
    if(active&&swallow&&e.detail){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  map.addEventListener('contextmenu',e=>{if(active)e.preventDefault();});
  map.addEventListener('wheel',e=>{
    if(!active||e.ctrlKey||el('card').open)return;
    e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0014),.75,2.5);update();
  },{passive:false});
  window.addEventListener('blur',clear);
  window.addEventListener('orientationchange',clear);
  document.addEventListener('visibilitychange',clear);
  function pan(rect,view){
    const hero=el('hero').getBoundingClientRect();
    const x=hero.x+hero.width*.5-rect.x,y=hero.y+hero.height*.91-rect.y;
    const L=rect.x-view.x,T=rect.y-view.y,w=rect.width,h=rect.height;
    const key=[map.dataset.zone,w,h,L,T].join('/');
    const now=performance.now(),dt=min(100,now-stamp);stamp=now;
    // Ease out near the borders so the player can see the playable area.
    const margin=max(0,.31/zoom-.05);
    const tx=clamp(x,w*margin,w*(1-margin)),ty=clamp(y,h*margin,h*(1-margin));
    if(!focus||key!==focus.key||reduce.matches)focus={key,x:tx,y:ty};
    const mix=hypot(tx-focus.x,ty-focus.y)<.12?1:1-Math.exp(-dt*.019);
    focus.x+=(tx-focus.x)*mix;focus.y+=(ty-focus.y)*mix;
    const c=cos(yaw),s=sin(yaw);
    const a=zoom*c,b=-zoom*pitch*s,d=zoom*s/sky,e=zoom*c*pitch/sky;
    const px=w*.45,py=max(h*.55,min(h*.77,hero.height*zoom*.92));
    // Limit camera lag in screen space even when looking along the river.
    const hx=a*(x-focus.x)+d*(y-focus.y),hy=b*(x-focus.x)+e*(y-focus.y);
    const k=max(1,Math.abs(hx)/(w*.19),Math.abs(hy)/(h*.145));
    focus.x=x-(x-focus.x)/k;focus.y=y-(y-focus.y)/k;
    const sx=px+hx/k,sy=py+hy/k;
    const u=px-a*focus.x-d*focus.y,v=py-b*focus.x-e*focus.y;
    frame={a,b,d,e,u,v};
    const matrix='matrix('+[a,b,d,e,u,v].join(',')+')';
    trail.style.transformOrigin='0 0';trail.style.transform=matrix;
    for(const n of [...map.querySelectorAll('#things .thing'),pin]){
      if(n.hidden)continue;
      const X=parseFloat(n.style.left)*w/100,Y=parseFloat(n.style.top)*h/100;
      if(!Number.isFinite(X+Y))continue;
      const dx=a*X+d*Y+u-X,dy=b*X+e*Y+v-Y;
      n.style.translate=dx+'px '+dy+'px';
      if(n!==pin){
        const distance=sy-(Y+dy);
        n.classList.toggle('nearCamera',Math.abs(X+dx-sx)<hero.width*zoom*.84
          &&distance> -3&&distance<hero.height*zoom*1.07);
      }
      shifts.set(n,[dx,dy]);
    }
    return {orbit:[c,s,pitch,zoom],pivot:[L+focus.x,(T+focus.y)/sky,L+px,T+py]};
  }
  function bounds(item){
    const r=item.getBoundingClientRect(),offset=shifts.get(item.closest('.thing'));
    if(offset){r.x-=offset[0];r.y-=offset[1];}
    return r;
  }
  function ground(x,y){
    if(!active||!frame)return [x,y];
    const {a,b,d,e,u,v}=frame,det=a*e-b*d;
    return [((x-u)*e-(y-v)*d)/det,((y-v)*a-(x-u)*b)/det];
  }
  function direction(x,y){
    if(!active)return [x,y];
    const c=cos(yaw),s=sin(yaw);
    const dx=c*x-s*y/pitch,dy=sky*(s*x+c*y/pitch);
    const k=hypot(x,y)/(hypot(dx,dy)||1);
    return [dx*k,dy*k];
  }
  return {enable,pan,bounds,ground,direction};
}
