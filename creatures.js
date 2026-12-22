'use strict';
// Local coordinates: x across the shoulders, y down, z forward. Rotate around
// the vertical axis before projecting. Draw the far limbs behind the torso.
const IslandCast=(()=>{
  const tau=2*Math.PI,{sin,cos,abs,max,min}=Math;
  const palette={
    cat:'#ee973e',dog:'#edb362',rabbit:'#fff5e9',duck:'#ffdb55',sheep:'#fff6de',
    cow:'#fff7e4',horse:'#b96a36',goat:'#efd19b',chicken:'#fff2d0',pig:'#ffa39c',
    fox:'#f47830',deer:'#ce8447',bear:'#b46b3e',panda:'#fffbea',wolf:'#909eaf',
    squirrel:'#d37934',mouse:'#a3a6be',tiger:'#ff9c29',monkey:'#a76337',donkey:'#a49889',
    kangaroo:'#da955c',hedgehog:'#be844f',elephant:'#9baec4',frog:'#8acb45',turtle:'#86bc51',
    eagle:'#915630',bird:'#55b9ed',parrot:'#f35837',owl:'#bc7c42',swan:'#fff9ef',
    bee:'#ffd52d',butterfly:'#966bef',fish:'#ff9350',dolphin:'#619fd3',whale:'#478bce',
    shark:'#7397b4',seal:'#bbcbdb',crab:'#f3653f',shrimp:'#ff996e',octopus:'#dd77ac',starfish:'#f98a50'
  };
  const ink='#482a25',milk='#fff3cc',sides=[-1,1];
  function paint(r,t){
    if(World3D.active)return;
    const {ctx:c,key:k,angle:a,phase:p,power:v,run}=r;
    const front=cos(a),side=sin(a),near=side>0?-1:1;
    const eyeOpen=(t+r.seed)%4.2>.12;
    const coat=palette[k],breath=sin(t*2.8+r.seed)*(1-v);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,160,160);
    c.setTransform(4/3,0,0,4/3,80,0);
    const X=(x,z)=>x*front+z*side,Y=(x,y,z)=>y+.19*(z*front-x*side);
    function oval(x,y,w,h,color,angle=0,line=1.8){
      c.beginPath();c.ellipse(x,y,max(.1,w),max(.1,h),angle,0,tau);
      c.fillStyle=color;c.fill();
      if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke();}
    }
    function shade(x,y,w,h,color,angle=0){
      const g=c.createLinearGradient(x,y-h,x,y+h);
      g.addColorStop(0,'#fff9db');g.addColorStop(.2,color);g.addColorStop(.68,color);
      g.addColorStop(1,'#975034');
      oval(x,y,w,h,g,angle,2.1);
    }
    function bone(x,y,u,w,size,color,line=2){
      c.beginPath();c.moveTo(x,y);c.lineTo(u,w);c.lineCap='round';
      if(line){c.strokeStyle=ink;c.lineWidth=size+line*2;c.stroke();}
      c.strokeStyle=color;c.lineWidth=size;c.stroke();
    }
    function dot(x,y,w,h,color,angle=0){oval(x,y,w,h,color,angle,0);}
    function eye(x,y,size=1){
      if(!eyeOpen){bone(x-3,y,x+3,y,2,ink,0);return;}
      oval(x,y,4.4*size,6*size,'#301e20',0,1);
      dot(x+1.1,y-2.2,1.8*size,2.1*size,'white');
      dot(x-1,y+3,1.4*size,.9*size,'#e59645');
    }
    function faceEyes(x,y,radius,spread=0.52){
      for(const s of sides){
        const b=a+s*spread;
        if(cos(b)<.08)continue;
        const ex=x+radius*sin(b),ey=y+cos(b)*2;
        dot(ex,ey+7,4.6,2.5,'#ef796899');
        eye(ex,ey);
      }
    }
    // The stance foot travels backwards along the ground. Recovery is a
    // separate raised arc, with more knee flexion and flight at running speed.
    function step(q,length,lift){
      return [v*length*cos(q),v*lift*max(0,-sin(q))];
    }
    function triangle(x,y,x2,y2,x3,y3,color){
      c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineTo(x3,y3);c.closePath();
      c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=1.8;c.lineJoin='round';c.stroke();
    }
    function explorer(){
      c.translate(0,8);c.scale(1,.93);
      const bob=breath*1.2-v*(3+run*4)*sin(p)**2;
      const lean=v*(2+run*6);
      const hip=76+bob,coatBlue='#397cb4',boot='#9c5028',skin='#ffcd95';
      function leg(s){
        const q=p+(s===1?0:Math.PI);
        const [z,lift]=step(q,14+run*7,11+run*9);
        const x=s*9,foot=X(x,z),fy=Y(x,102-lift,z);
        const knee=X(x,z*.48+lift*.68+2),ky=Y(x,hip+12-lift*.36,z*.48);
        bone(X(x,0),hip,knee,ky,13,coatBlue);
        bone(knee,ky,foot,fy-3,10,boot);
        shade(foot+side*3,fy,9+abs(side)*2,6.4,boot,side*lift*.022);
        bone(knee-4,ky,knee+4,ky,4,'#77b5ce',1);
      }
      function arm(s){
        const swing=-s*cos(p)*v;
        const x=s*15,elbow=lean*.5+swing*13-3;
        const hand=elbow+6+run*v*6;
        const ey=Y(x,hip-9-abs(swing)*3,elbow);
        const hy=Y(x,hip-2-swing*7-run*v*7,hand);
        bone(X(x,lean),hip-21,X(x*1.2,elbow),ey,11,milk);
        bone(X(x*1.2,elbow),ey,X(x*1.19,hand),hy,9,skin);
        shade(X(x*1.19,hand),hy,6,6.4,skin);
      }
      function pack(){
        const bx=X(0,-13);
        shade(bx,hip-12,15,16,'#aa5c28');
        oval(bx,hip-15,13,7,'#e79944');
        oval(bx,hip-11,3,3,'#ffdb60');
      }
      leg(-near);leg(near);arm(-near);
      if(front>=0)pack();
      shade(lean*side*.5,hip-11,16,18,coatBlue);
      if(front>.1){
        const mid=X(0,13);
        oval(mid,hip-7,8*front,5,'#5d9cc8',0,1);
        bone(mid-6*front,hip-10,mid+6*front,hip-10,1.5,'#ffdd87',0);
      }
      if(front>0){
        for(const s of sides)oval(X(s*7,12),hip-14,2,2,'#ffdf5b',0,1);
      }else pack();
      arm(near);
      triangle(-side*13,hip-25,-side*27,hip-19+3*sin(p)*v,-side*9,hip-18,'#d73921');
      oval(lean*side,hip-23,18,6,'#df442c');
      const x=lean*side,y=hip-39+breath*.5;
      shade(x,y,27,25,'#6b351e');
      if(front>-.42){
        const fx=x+9*side;
        shade(fx,y+4,23-abs(side)*4,19,skin);
        for(const s of sides){
          if(s*side>.55)continue;
          oval(x+X(s*23,1),y+7,5,6,skin);
        }
        faceEyes(x,y+3,23);
        if(front>.04)oval(x+side*23,y+15,3.8,2.4,'#c44c3f',0,1);
        for(let j=-2;j<=2;j++){
          const b=a+j*.39;
          if(cos(b)>0)oval(x+sin(b)*24,y-11,6,9,'#743718',.45,1);
        }
      }
      if(k==='king'){
        for(let i=-2;i<=2;i++)bone(x+i*9,y-15,x+i*11,y-26-(i%2?0:5),9,'#ffbe22');
        oval(x,y-16,25,6,'#ffcf32');oval(x,y-16,5,5,'#e64140');
      }else{
        shade(x,y-17,30,17,'#efa63c');
        oval(x,y-13,30,9,'#bc5d22');
        shade(x+side*2,y-10,38,8,'#ffcf5c',side*-.045);
        for(let j=-2;j<=2;j++)dot(x+j*10,y-10,3,.9,'#c38b36',.2);
        const leaf=x-19*front;
        oval(leaf,y-23,6,12,'#8bc23d',-.82);
        oval(leaf+9,y-24,5,10,'#5ea42c',.45);
      }
    }
    function animal(){
      const is=list=>list.split(' ').includes(k);
      const bird=is('bird duck chicken parrot owl eagle swan');
      const bug=is('bee butterfly'),air=bug||is('eagle bird parrot owl swan');
      const water=is('fish dolphin shark whale seal shrimp'),many=is('crab octopus starfish');
      const wave=v*sin(p),flap=sin(t*(air?9:3)+p*.45+r.seed);
      if(k==='starfish'){
        c.translate(0,68);c.rotate(side*.45+flap*.09);
        for(let i=0;i<5;i++){
          c.rotate(tau/5);bone(0,0,flap*3,-33,15,coat);
          dot(0,-28,2,3,milk);
        }
        shade(0,0,21,18,coat);faceEyes(0,-4,18);return;
      }
      const hop=is('rabbit frog kangaroo');

      const lift=hop?max(0,-wave)*15:air?6+flap*4:water?wave*4:v*sin(p)**2*4;
      const y=73-lift+breath,headZ=bird||many?5:water?17:19;
      const color=k==='panda'?ink:coat;
      const hx=X(0,headZ),hy=y-(water?5:many?2:bird?19:18)+v*cos(2*p)*1.4;
      const legs=(s)=>{
        if(air||water||many)return;
        for(const pair of bird?[1]:sides){
          const q=p+(hop?pair*.85:pair*s>0?0:Math.PI);
          const [dz,up]=step(q,12+run*5,10+run*5);
          const z=bird?0:pair*14,x=s*11;
          const foot=X(x,z+dz),fy=Y(x,99-lift*.7-up,z+dz);
          const knee=X(x,z+dz*.55+pair*(3+up*.4));
          const ky=Y(x,y+13-up*.25,z);
          const fur=bird?'#fca331':color;
          bone(X(x,z),Y(x,y,z),knee,ky,hop&&pair<0?17:10,fur);
          bone(knee,ky,foot,fy,8,fur);
          oval(foot+side*2,fy,7,5,is('horse goat sheep cow deer')?ink:fur);
        }
      };
      function tail(){
        const tx=X(9*sin(t*5+r.seed),-31);
        if(is('frog turtle crab octopus starfish'))return;
        if(water){
          if(k==='shrimp'){
            for(let i=0;i<4;i++)oval(X(0,-12-i*6),y-i*i+flap*3,9,10,coat);
          }
          for(const s of sides)oval(tx+s*7,y+wave*8,7,13,coat,s*.8);
        }else if(bird||bug){
          for(const s of sides)oval(X(s*6,-19),y-7,7,16,color,s*.65);
        }else if(is('rabbit sheep bear panda hedgehog')){
          oval(tx,y-4,9,9,milk);
        }else{
          const w=is('squirrel fox wolf')?17:6;
          const ty=y-19+7*sin(t*4+r.seed);
          bone(X(0,-15),y,tx,y-6,w,color);
          bone(tx,y-6,tx-6*side,ty,w,color);
          if(w>6||k==='horse')oval(tx-6*side,ty,w*.55,7,k==='horse'?ink:milk);
        }
      }
      function wing(s){
        const span=(air?41:19)+(air?6:3)*flap;
        if(bug){
          for(const j of sides)shade(X(s*span,j*7),y+j*12-12,14,20,k==='bee'?'#cbeeff':'#c98aff',s*j*.5);
        }else if(water){
          oval(X(s*19,0),y+10+6*flap,8,13,coat,s*.7);
        }else{
          for(let j=0;j<3;j++){
            const tip=X(s*(span-j*4),-22+j*6);
            const end=y+(air?flap*30:4*flap)+j*4-8;
            bone(X(s*12,0),y,tip,end,9,j===0&&k==='parrot'?'#477dce':coat,1.5);
          }
        }
      }
      function ears(s){
        const x=hx+X(s*18,0),ey=hy-16;
        const twitch=.12*sin(t*4+r.seed+s);
        if(bird||bug||water||many||is('turtle frog'))return;
        if(k==='deer'||k==='goat'||k==='cow'){
          bone(x,ey,x+5*s,ey-14,5,'#e4bc80');
          if(k==='deer')bone(x+s*3,ey-7,x-s*4,ey-12,4,'#e4bc80');
        }
        if(is('cat fox wolf')){
          triangle(x-s*9,ey+5,x+s*5,ey-15,x+s*7,ey+9,coat);
          dot(x+s*2,ey,3,6,'#ffb4a1',s*.32);
          return;
        }
        if(k==='elephant')shade(x,hy,16,19,coat);
        else if(k==='dog')shade(x,hy-2,9,17,'#954c28',s*.3+twitch);
        else if(is('bear panda monkey mouse pig')){
          oval(x,ey,10,10,color);dot(x,ey,6,6,'#ef9890');
        }else{
          const long=is('kangaroo rabbit donkey'),h=long?16:9;
          const tilt=s*.44+twitch+side*.32*v;
          oval(x,ey-(long?6:0),7,h,coat,tilt);
          dot(x,ey-(long?6:0),3,h*.63,'#f39385',tilt);
        }
      }
      function head(){
        for(const s of sides)ears(s);
        const fur=k==='eagle'?'#fff4df':coat;
        shade(hx,hy,24,21,fur);
        if(k==='chicken')for(let j=-1;j<=1;j++)oval(hx+j*6,hy-20,4,7,'#e73528');
        if(k==='hedgehog')for(let j=-2;j<=2;j++)oval(hx+j*9,hy-18+j*j,5,9,'#71432c',j*.35);
        if(k==='tiger'||k==='cat')for(let j=-1;j<=1;j++)dot(hx+j*7,hy-14,2,6,'#853c21',j*.3);
        if(is('bee butterfly shrimp')){
          for(const s of sides){
            bone(hx+7*s,hy-19,hx+15*s,hy-31+flap*2,2,ink,0);
            dot(hx+15*s,hy-31+flap*2,3,3,ink);
          }
        }
        if(k==='sheep')for(let j=-2;j<=2;j++)oval(hx+j*7,hy-18+j*j,7,7,milk);
        if(k==='parrot')oval(hx,hy-17,13,6,'#4caa5a');
        if(front<-.5)return;
        if(k==='fox'||k==='wolf')for(const s of sides)dot(hx+s*11,hy+8,12,7,milk,-s*.58);
        if(k==='tiger')for(const s of sides)for(let i=0;i<2;i++)dot(hx+s*19,hy+4+i*5,4,1.6,ink,s*.25);
        if(k==='horse'||k==='donkey')oval(hx,hy-17,8,12,ink,.78);
        if(k==='duck')dot(hx-6,hy-17,9,6,'#ffbc21');
        if(k==='whale')for(const s of sides)oval(hx+6*s,hy-28,3,9,'#6bd6ff',s*-.65);
        if(k==='shark'||k==='dolphin')triangle(hx-9,hy-19,hx-8-side*8,hy-34,hx+9,hy-19,coat);
        for(const s of sides){
          const b=a+s*.54;
          if(cos(b)<.03)continue;
          const ex=hx+sin(b)*21;
          if(is('owl monkey panda frog'))oval(ex,hy-2,9,10,k==='panda'?'#4f3830':milk);
          if(k==='cow'||k==='dog')if(s===-1)dot(ex,hy-5,9,11,'#935134');
        }
        faceEyes(hx,hy-3,21,.54);
        const nx=hx+side*21;
        if(bird)oval(nx,hy+7,k==='duck'?11:7,5,'#ffac22');
        else if(k==='dolphin')oval(nx+side*3,hy+7,12,5,coat);
        else if(k==='shark'){
          oval(nx,hy+9,10,4,'white');
          for(const s of sides)dot(nx+3*s,hy+9,1,3,ink);
        }else if(k==='seal'){
          dot(nx,hy+8,11,7,milk);oval(nx,hy+5,4,3,ink);
          for(const s of sides)bone(nx+s*6,hy+9,nx+s*18,hy+10,1,ink,0);
        }else if(k==='elephant'){
          bone(nx,hy+6,nx+wave*7,hy+22,8,coat);
          oval(nx+wave*7,hy+22,5,3,coat);
        }else if(is('pig horse cow donkey')){
          oval(nx,hy+10,12,8,'#ffa48e');
          for(const s of sides)dot(nx+s*4,hy+10,1.7,3,ink);
        }else if(!water&&!many&&!bug&&!is('frog turtle')){
          dot(nx,hy+9,10,7,milk);
          oval(nx,hy+6,4,3,ink);
          if(is('cat tiger mouse rabbit'))for(const s of sides)bone(nx+s*7,hy+9,nx+s*16,hy+11,1,ink,0);
        }else if(front>.1)dot(nx,hy+9,4,2,ink);
      }
      if(front>=0)tail();
      if(front<0)head();
      legs(-near);
      if(bird||water||bug)wing(-near);
      if(many){
        for(const s of sides)for(let i=0;i<4;i++){
          const u=s*(17+7*i),w=y+20+6*sin(t*3+p+i+s);
          bone(s*9,y,u,w-i*5,7,coat);
          if(i===3&&k==='crab')oval(u,w-22,10,12,coat);
        }
      }
      shade(0,y,20+abs(side)*9,19,k==='turtle'?'#478451':coat);
      if(k==='turtle')oval(X(0,-9),y-6,24,15,'#45793e');
      if(k==='cow'||k==='bee')for(const s of sides)dot(X(s*16,-5),y-6,6,9,ink);
      if(k==='sheep')for(let i=-2;i<=2;i++)oval(i*9,y-12,8,9,coat);
      if(bird||water||bug)wing(near);
      legs(near);
      if(front<0)tail();
      if(front>=0)head();
    }
    if(coat)animal();else explorer();
  }
  const actors=new Set();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let player,friend,serial=0,lastTime=0,frame=0;
  const clamp=(v,lo,hi)=>min(hi,max(lo,v));
  const turn=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
  function attach(item,key,parent){
    const main=parent.id==='avatar',follows=parent.id==='escort';
    if(main)player=null;
    if(follows)friend=null;
    const chase=parent.id==='catch';
    if(!main&&!follows&&!chase&&!parent.classList.contains('thing'))return false;
    if(!Object.hasOwn(palette,key)&&key!=='hero'&&key!=='king')return false;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=160;
    const ctx=canvas.getContext('2d');
    if(!ctx)return false;
    item.classList.add('puppet');item.append(canvas);
    const seed=(++serial*2.39996)%tau;
    const angle=main ? .28 : follows ? .6 : .55*sin(seed);
    const r={key,item,ctx,main,follows,chase,seed,angle,target:angle,phase:0,power:0,
      run:0,speed:0,last:0,dx:0,dy:0};
    if(main)player=r;
    if(follows)friend=r;
    actors.add(r);paint(r,1);schedule();
    return true;
  }
  function drive(r,dx,dy,dt){
    if(!r)return;
    const d=Math.hypot(dx,dy);
    r.speed=d/dt;
    if(!d)return;
    r.target=Math.atan2(dx,dy);
    if(reduce.matches){
      r.angle=r.target;paint(r,1);return;
    }
    r.run=clamp((r.speed-.35)/.36,0,1);
    const cycle=clamp(r.speed/(.155+r.run*.075),.35,3.6);
    r.phase=(r.phase+tau*dt*cycle)%tau;
  }
  function travel(dx,dy,dt){
    drive(player,dx,dy,dt);
    if(friend?.item.isConnected){
      drive(friend,dx,dy,dt);
      friend.dx=clamp(friend.dx-dx*460,-28,28);
      friend.dy=clamp(friend.dy-dy*460,-22,22);
    }
    schedule();
  }
  function rest(reset=false){
    for(const r of [player,friend]){
      if(!r)continue;
      r.speed=0;
      if(reset){
        r.target=r.angle=.25;r.phase=r.power=r.dx=r.dy=0;
        r.item.style.transform='';paint(r,1);
      }
    }
    schedule();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(tick);}
  function tick(now){
    frame=0;
    const dt=min(.05,(now-lastTime)/1000),t=now/1000;
    lastTime=now;
    const paused=el('card').open||el('island').hidden;
    let chasing=false;
    for(const r of actors){
      if(!r.item.isConnected){actors.delete(r);continue;}
      if(reduce.matches)continue;
      if(r.chase){
        const dash=r.item.parentElement.getAnimations()[0];
        if(!dash||dash.playState==='paused')continue;
        chasing=true;
        const progress=dash.effect.getComputedTiming().progress;
        const delta=progress-(r.previous??progress);
        r.previous=progress;
        if(abs(delta)>.00005)r.target=Math.sign(delta)*Math.PI/2;
        r.angle+=turn(r.angle,r.target)*(1-Math.exp(-dt*20));
        r.phase+=abs(delta)*tau*6;r.power=min(1,abs(delta)/dt*3);r.run=.65;
        paint(r,t);continue;
      }
      if(paused)continue;
      const idle=!r.main&&!r.follows;
      if(idle){
        if(now-r.last<65||r.item.parentNode.disabled)continue;
        // Wander inside the button without moving its label or hit target.
        const cycle=(t+r.seed*2)%7,walk=cycle<2.4;
        const u=min(1,cycle/2.4),offset=sin(u*tau);
        const step=walk?cos(u*tau):0;
        r.target=walk?Math.atan2(step,.42):sin(t*.95+r.seed)*.58;
        r.angle+=turn(r.angle,r.target)*.42;
        r.phase=t*8+r.seed;r.power=abs(step)*.56;
        r.item.style.transform='translateX('+(offset*13)+'%)';
      }else{
        const active=r.speed>.001||r.power>.01||abs(turn(r.angle,r.target))>.01;
        if(!active&&now-r.last<80)continue;
        const steer=turn(r.angle,r.target);
        r.bank=(r.bank||0)*Math.exp(-dt*10)+clamp(steer,-1,1)*(1-Math.exp(-dt*10));
        r.angle+=steer*(1-Math.exp(-dt*(r.follows?13:26)));
        r.power+=(min(1,r.speed*5)-r.power)*(1-Math.exp(-dt*22));
        if(r.follows){
          const fade=Math.exp(-dt*8);
          r.dx*=fade;r.dy*=fade;
          r.item.style.transform='translate('+r.dx+'%,'+r.dy+'%)';
        }
      }
      r.last=now;paint(r,t);
    }
    World3D.draw(actors,reduce.matches?1:t,palette);
    if(!reduce.matches&&(!paused||chasing)&&actors.size)schedule();
  }
  reduce.addEventListener('change',schedule);
  World3D.init(()=>{
    if(!World3D.active)for(const r of actors)if(r.item.isConnected)paint(r,1);
    schedule();
  });
  return {attach,travel,rest,schedule};
})();
