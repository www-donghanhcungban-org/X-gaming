'use strict';
// Local coordinates: x across the shoulders, y down, z forward. Rotate around
// the vertical axis before projecting. Draw the far limbs behind the torso.
const IslandCast=(()=>{
  const tau=2*Math.PI,{sin,cos,abs,max,min}=Math;
  const palette={
    chick:'#ffda4e',rooster:'#f4b044',goose:'#fff8df',camel:'#da9144',
    insect:'#e93947',fly:'#78bbbc',snake:'#66bf72',animal:'#c78e6b',
    cat:'#ee973e',dog:'#edb362',rabbit:'#fff5e9',duck:'#ffdb55',sheep:'#fff6de',
    cow:'#fff7e4',horse:'#b96a36',goat:'#efd19b',chicken:'#fff2d0',pig:'#ffa39c',
    fox:'#f47830',deer:'#ce8447',bear:'#b46b3e',panda:'#fffbea',wolf:'#909eaf',
    squirrel:'#d37934',mouse:'#a3a6be',tiger:'#ff9c29',monkey:'#a76337',donkey:'#a49889',
    kangaroo:'#da955c',hedgehog:'#be844f',elephant:'#9baec4',frog:'#8acb45',turtle:'#86bc51',
    eagle:'#915630',bird:'#55b9ed',parrot:'#f35837',owl:'#bc7c42',swan:'#fff9ef',
    bee:'#ffd52d',butterfly:'#966bef',fish:'#ff9350',dolphin:'#619fd3',whale:'#478bce',
    shark:'#7397b4',seal:'#bbcbdb',crab:'#f3653f',shrimp:'#ff996e',octopus:'#dd77ac',starfish:'#f98a50'
  };
  // Both renderers sample the same gait. Stance and recovery use different
  // timing, with the forefeet landing before the hind feet on a hop.
  const species=new Map();
  function profile(key){
    if(species.has(key))return species.get(key);
    const is=list=>list.split(' ').includes(key);
    const bug=is('bee butterfly insect fly'),bird=is('bird duck chicken parrot owl eagle swan chick rooster goose');
    const air=bug||is('eagle bird parrot owl swan'),water=is('fish dolphin shark whale seal shrimp');
    const hop=is('rabbit frog kangaroo'),many=is('crab octopus starfish');
    const tempo=is('turtle elephant bear panda whale') ? .69 : is('mouse chick squirrel insect')?1.32:1;
    const traits={bug,bird,air,water,hop,many,tempo};
    species.set(key,traits);return traits;
  }
  function pose(r,t){
    const {key:k,seed,power:v,phase:p,run}=r;
    const {bug,bird,air,water,hop,many,tempo}=profile(k);
    const clock=t*tempo+seed;
    const flick=sin(clock*2.7)*max(0,cos(clock*1.7))**7;
    const wag=sin(clock*(k==='dog'?6:3.2)+.42*sin(clock))*(.55+.45*v);
    const flap=sin(clock*(bug?15:k==='eagle'?4.6:air?8:2.8)+.45*sin(p));
    const swim=sin(clock*3.1+1.5*sin(p));
    const flight=max(0,-sin(p))**1.3,land=max(0,cos(p))**7;
    const jump=v*(flight*15-land*2);
    const lift=hop?jump:air?8+flap*3.6:water?4+swim*3.1:
      (v*(2+run*2.5)*sin(p)**2+(1-v)*.95*sin(clock*2.55));
    const nod=.85*sin(clock*2.4+.65)*(1-v)+v*(hop?2.3*sin(p-.6):1.5*sin(2*p-.7));
    const twitch=.24*flick+.09*sin(clock*2.8)+v*.15*sin(p-.62);
    const closed=(clock%(3.6+seed*.18))<.115;
    return {bug,bird,air,water,hop,many,wag,flap,swim,lift,nod,twitch,closed,clock};
  }
  function paw(r,i,pair){
    const {hop,bird}=profile(r.key),v=r.power;
    const phase=r.phase+(hop?pair*.61:bird?(i<0?Math.PI:0):
      (i<0?Math.PI:0)+(pair<0?Math.PI*(.59+.41*r.run):0));
    const reach=(bird?10:12)+r.run*5;
    return [v*reach*cos(phase),v*(9+6*r.run)*max(0,-sin(phase))**1.35];
  }
  const ink='#482a25',milk='#fff3cc',sides=[-1,1];
  function paint(r,t){
    if(palette[r.key])r.motion=pose(r,t);
    if(World3D.active&&!r.flat)return;
    const {ctx:c,key:k,angle:a,phase:p,power:v,run}=r;
    const front=cos(a),side=sin(a),near=side>0?-1:1;
    const eyeOpen=r.motion ? !r.motion.closed : (t+r.seed)%4.2>.12;
    const coat=palette[k],breath=sin(t*2.8+r.seed)*(1-v);
    const resolution=c.canvas.width;
    c.resetTransform();c.clearRect(0,0,resolution,resolution);
    c.setTransform(resolution/120,0,0,resolution/120,resolution/2,0);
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
      c.save();c.translate(x,y);c.scale(size,size);
      if(!eyeOpen){
        c.beginPath();c.moveTo(-4,1);c.quadraticCurveTo(0,-3,4,1);
        c.lineCap='round';c.lineWidth=2;c.strokeStyle=ink;c.stroke();c.restore();return;
      }
      oval(0,0,5.4,6.6,'#fffaf2',0,1.1);
      const iris=c.createLinearGradient(0,-5,0,6);
      iris.addColorStop(0,'#261629');iris.addColorStop(.56,'#4c2531');iris.addColorStop(1,'#ed994b');
      dot(0,-.32,4.8,6,iris);dot(0,-1,3.9,4.2,'#261423');
      dot(-1.5,-3.05,1.86,1.91,'#fff');dot(1.85,1.72,1.02,1.12,'#fffad8');
      dot(-.5,4.18,1.6,.63,'#ffe392');c.restore();
    }
    function faceEyes(x,y,radius,spread=0.52){
      for(const s of sides){
        const b=a+s*spread;
        if(cos(b)<.08)continue;
        const ex=x+radius*sin(b),ey=y+cos(b)*2;
        const blush=c.createRadialGradient(ex,ey+7,0,ex,ey+7,6.4);
        blush.addColorStop(0,'#ff716cde');blush.addColorStop(1,'#ff716c00');
        dot(ex,ey+7,6.4,3.6,blush);dot(ex+1,ey+6.4,1.33,.65,'#fff8d7');
        eye(ex,ey,.7+.32*cos(b));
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
      c.translate(0,14);c.scale(1,.89);
      const bob=breath*1.2-v*(3+run*4)*sin(p)**2;
      const lean=v*(2+run*6);
      const hip=76+bob,coatBlue='#148992',boot='#e44370',skin='#ffcd95';
      function leg(s){
        const q=p+(s===1?0:Math.PI);
        const [z,lift]=step(q,14+run*7,11+run*9);
        const x=s*9,foot=X(x,z),fy=Y(x,102-lift,z);
        const knee=X(x,z*.48+lift*.68+2),ky=Y(x,hip+12-lift*.36,z*.48);
        bone(X(x,0),hip,knee,ky,13,coatBlue);
        bone(knee,ky,foot,fy-3,9,milk);
        shade(foot+side*3,fy,9+abs(side)*2,6.4,boot,side*lift*.022);
        dot(foot+side*4,fy-2.3,4.2,1.4,'#ff8fb5');
        bone(foot-3,fy-5,foot+3,fy-5,1.25,'#ffce75',0);
        bone(knee-4,ky,knee+4,ky,4,'#fff1d7',1);
      }
      function arm(s){
        const swing=-s*cos(p)*v;
        const x=s*15,elbow=lean*.5+swing*13-3;
        const hand=elbow+6+run*v*6;
        const ey=Y(x,hip-9-abs(swing)*3,elbow);
        const hy=Y(x,hip-2-swing*7-run*v*7,hand);
        bone(X(x,lean),hip-21,X(x*1.2,elbow),ey,11,"#ff709b");
        bone(X(x*1.2,elbow),ey,X(x*1.19,hand),hy,9,skin);
        shade(X(x*1.19,hand),hy,6,6.4,skin);
        oval(X(x*1.19,hand)-s*4,hy-1.8,2.6,3,skin,0,.78);
      }
      function pack(){
        const bx=X(0,-13);
        shade(bx,hip-12,15,16,'#aa5c28');
        oval(bx,hip-15,13,7,'#e79944');
        for(let j=-2;j<=2;j++)dot(bx+j*4,hip-10-j*j*.4,1.2,.51,'#fff5a7');
        oval(bx,hip-11,3,3,'#ffdb60');
      }
      leg(-near);leg(near);arm(-near);
      if(front>=0)pack();
      oval(lean*side*.5,hip-11,16,18,gradient(hip-20,hip+7,'#ffb2c3','#fa5a92','#c22b53'),0,1.7);
      c.save();c.translate(lean*side*.25,hip+2);
      curve('M-13 -6 L-19 5 Q0 12 19 5 L13 -6 Q0 -2 -13 -6Z',gradient(-6,8,'#138995','#36ccc2','#087887'),1.45);
      for(let j=-2;j<=2;j++)bone(j*5,-3,j*6,5,.9,'#0b7888',0);
      c.restore();
      if(front>0)for(const i of sides){
        bone(X(i*11,8),hip-21,X(i*8,13),hip-12,4,'#a64c44',.7);
      }
      if(front>.1){
        const mid=X(0,13);
        oval(mid,hip-7,6*front,5,'#ffbd39',0,1);
        dot(mid,hip-7,4*front,3.6,'#158fa4');
        dot(mid,hip-7,1.6*front,2.7,'#fff3a4',.53);
      }
      if(front>0){
        for(const s of sides)oval(X(s*8,12),hip-12,2.2,2.2,'#ffdf5b',0,1);
      }else pack();
      arm(near);
      if(front>0)for(const i of sides)oval(X(i*6,12),hip-15,6.5,3.7,milk,i*.27,1);
      // Curved locks, hand-drawn eyes and a flower clip are painted in head space.
      function curve(d,fill,line=1.3,edge=ink){
        const path=new Path2D(d);
        if(fill){c.fillStyle=fill;c.fill(path);}
        if(line){c.strokeStyle=edge;c.lineWidth=line;c.stroke(path);}
      }
      function gradient(top,bottom,...colors){
        const g=c.createLinearGradient(0,top,0,bottom);
        colors.forEach((color,j)=>g.addColorStop(j/(colors.length-1),color));return g;
      }
      const x=lean*side,y=hip-42+breath*.5;
      c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';
      c.rotate(side*v*.055+(r.bank||0)*.055);
      const hair=gradient(-22,21,'#493456','#2d233d','#1f192b');
      function pony(){
        c.save();c.translate(X(24,-14),-22);
        c.scale(front-side*.7<0?-1:1,1);
        c.rotate(-.28+sin(p*2-.72)*v*.22+sin(t*2.4)*.075);
        oval(0,0,7,6,'#fa518a');
        curve('M3 -4 C14 -12 24 -1 21 15 Q19 28 25 31 Q8 38 6 17 Q9 6 3 3Z',hair,1.8);
        curve('M11 -3 Q19 -2 18 9',null,2,'#75628c');
        curve('M12 17 Q10 29 18 29',null,1.3,'#564065');
        c.restore();
      }
      if(k!=='king'&&front>=0)pony();
      oval(0,-3,29,28,hair,0,2.3);
      for(const i of sides){
        c.save();c.scale(i,1);
        curve('M18 -5 Q31 2 26 11 L30 10 Q29 17 21 17 L23 21 Q16 21 14 16Z',hair);
        c.restore();
      }
      if(front>-.42){
        const fx=9*side;
        c.save();c.translate(fx,0);c.scale(1-.23*abs(side),1);
        const cheeks=gradient(-9,24,'#ffb272','#ffdcad','#ffdaaf','#ffb978');
        curve('M-24 -5 C-24 -22 24 -22 24 -5 C27 12 20 22 0 23 C-20 22 -27 12 -24 -5Z',cheeks,1.85);
        c.restore();
        for(const i of sides){
          if(i*side>.59)continue;
          const ex=X(i*24,1);
          oval(ex,6,5,6.4,'#ffc38c',0,1.6);
          dot(ex,6.5,2.8,3.6,'#f98c69');
        }
        for(const i of sides){
          const b=a+i*.445;
          if(cos(b)<.04)continue;
          const ex=sin(b)*24.4,ey=5+cos(b)*1.4;
          c.save();c.translate(ex,ey);c.scale(.46+.54*cos(b),1);
          const blush=c.createRadialGradient(i*3,6,0,i*3,6,6);
          blush.addColorStop(0,'#ff7669cd');blush.addColorStop(1,'#ff907000');
          dot(i*3,6,6,4,blush);
          dot(i*4,6,1.15,.64,'#fff4d2');
          if(eyeOpen){
            oval(0,0,5.3,6.6,'#fffcf2',0,.75);
            oval(-i*.4,-.15,4.45,6.05,gradient(-5,6,'#241323','#482128','#a8501c','#ffac36'),0,.75);
            dot(-i*.35,-1,3.65,4.1,'#2a1020');
            curve('M-5.4 -1 C-5.2 -8 4 -9.5 5.5 -2',null,1.55,'#371720');
            dot(-1.82,-3.1,1.77,1.91,'white');dot(1.6,2.15,.97,1.1,'#fff8d1');
            dot(-.5,4.35,1.66,.62,'#ffdb77');
          }else curve('M-4.4 1 Q0 -3.4 4.4 1',null,2);
          c.restore();
        }
        if(front>.015){
          c.save();c.translate(22*side,14);c.scale(.55+.45*front,1);
          dot(0,-3,1.28,.71,'#d9885b');
          curve('M-5 -1 Q0 .6 5 -1 C4 6 -4 6 -5 -1Z','#541629',1.2);
          dot(0,2.3,2.8,1.55,'#ff7779');
          curve('M-3 -.4 Q0 .4 3 -.4',null,.8,'#ffecd1');
          c.restore();
        }
        for(let j=-3;j<=3;j++){
          const b=a+j*.38;
          if(cos(b)<.03)continue;
          c.save();c.translate(23*sin(b),-15.3-1.5*cos(j*.82+.7));
          c.rotate(-.39+sin(b)*.25);
          c.scale(.72+.72*cos(b),.86-.09*sin(j*2));
          curve('M-7 0 C-5 -8 10 -8 7 1 C6 7 1 12 -7 14 Q-4 10 -5 7 Q-8 4 -7 0Z',gradient(-4,14,'#33253e','#493458','#261c35'),1.05);
          curve('M-2 6 Q1 5 3 3',null,1.45,'#9681b0');
          dot(-3.4,6.6,.63,.66,'#c8aff1');
          c.restore();
        }
      }else{
        for(let j=-2;j<=2;j++)oval(j*8,10-abs(j)*2,6,10,hair,-.38,1);
      }
      if(k==='king'){
        curve('M-23 -12 L-24 -27 L-11 -20 L0 -32 L11 -20 L24 -27 L23 -12Z','#ffbc30',2);
        oval(0,-13,25,5,'#ffcf32');oval(0,-14,5,5,'#e64140');
      }else{
        if(front<0)pony();
        if(cos(a-.84)>.02){
          c.save();c.translate(27*sin(a-.84),-13);
          bone(-5,8,2,10,2.35,'#ff6598',.75);
          for(let j=0;j<5;j++){
            const b=j*tau/5;
            oval(5*cos(b),5*sin(b),4.2,4.3,'#fff6d3',0,1.1);
          }
          oval(0,0,4.2,4.2,'#ffac27',0,1);
          dot(-1,-1,1.5,1.5,'#fff9bf');
          c.restore();
        }
      }
      c.restore();
    }
    function animal(){
      const is=list=>list.split(' ').includes(k);
      const {bird,bug,air,water,many,hop,lift,twitch,nod,wag,swim,flap,clock}=r.motion;
      const wave=water?swim:v*sin(p);
      c.lineJoin='round';
      if(k==='animal'){
        for(const i of sides)for(const j of sides)shade(i*(j===1?26:10),j===1?50:37,8,11,coat,i*.3);
        shade(0,77,26,21,coat);return;
      }
      if(k==='starfish'){
        c.translate(0,68);c.rotate(side*.45+flap*.09);
        for(let i=0;i<5;i++){
          c.rotate(tau/5);bone(0,0,flap*3,-33,15,coat);
          dot(0,-28,2,3,milk);
        }
        shade(0,0,21,18,coat);faceEyes(0,-4,18);return;
      }
      const y=72-lift,headZ=bird||many?5:water?17:19;
      const color=k==='panda'?ink:coat;
      const hx=X(0,headZ),hy=y-(water?5:many?2:is('swan goose')?31:bird?19:18)-nod;
      const hooves=is('horse goat sheep cow deer camel donkey');
      const stroke=(points,width,col)=>{
        c.beginPath();c.moveTo(...points[0]);c.bezierCurveTo(...points[1],...points[2],...points[3]);
        c.lineCap='round';c.lineWidth=width;c.strokeStyle=col;c.stroke();
      };
      const legs=(s)=>{
        if(air||water||many)return;
        for(const pair of bird?[1]:sides){
          const [dz,up]=paw(r,s,pair);
          const z=bird?0:pair*14,x=s*11;
          const foot=X(x,z+dz),fy=Y(x,99-(hop?max(lift,0)*.9:0)-up,z+dz);
          const knee=X(x,z+dz*.55+pair*(3+up*.4));
          const ky=Y(x,y+13-up*.25,z);
          const fur=bird?'#fca331':color;
          bone(X(x,z),Y(x,y,z),knee,ky,hop&&pair<0?17:10,fur);
          bone(knee,ky,foot,fy,8,fur);
          oval(foot+side*2,fy,7.4,5.4,hooves?'#603c38':bird?'#ffad29':is('fox wolf dog cat rabbit')?milk:fur,0,1.55);
          if(!hooves)for(const j of sides)dot(foot+side*2+j*2.15,fy+1.8,.58,1.46,'#8f4d38');
        }
      };
      function tail(){
        const tx=X(14*(water?swim:wag),-31);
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
          const w=is('squirrel fox wolf')?17:k==='dog'?9:6;
          const ty=y-(k==='squirrel'?36:20)+7*wag;
          const tip=tx-6*side+6*sin(clock*3.2);
          const arc=[[X(0,-15),y],[X(4*wag,-34),y+8],[tx-side*12,y-7],[tip,ty]];
          stroke(arc,w+3.4,ink);stroke(arc,w,color);
          if(w>6||k==='horse')oval(tip,ty,w*.54,w*.6,k==='horse'?ink:milk,0,1);
        }
      }
      function wing(s){
        const span=bug?28:(air?43:19)-(air?9:3)*abs(flap);
        if(bug){
          for(const j of sides){
            const xx=X(s*(span+flap*7),j*7),yy=y+j*12-12+flap*8;
            const hue=k==='butterfly'?j<0?'#9763eb':'#599bea':'#bcf4ff';
            shade(xx,yy,13,18,hue,s*j*.5);
            dot(xx,yy,6,8,k==='butterfly'?'#ffe68c':'#f4ffff',s*j*.5);
            dot(xx+2,yy-5,2,2,'white');
          }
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
        const tiltEar=twitch+.055*sin(clock*4+s);
        if(bird||bug||water||many||is('turtle frog snake'))return;
        if(k==='deer'||k==='goat'||k==='cow'){
          bone(x,ey,x+5*s,ey-14,5,'#e4bc80');
          if(k==='deer')bone(x+s*3,ey-7,x-s*4,ey-12,4,'#e4bc80');
        }
        if(is('cat fox wolf tiger')){
          triangle(x-s*9,ey+5,x+s*5,ey-15,x+s*7,ey+9,coat);
          dot(x+s*2,ey,3.3,6,'#ffad9c',s*.32);
          return;
        }
        if(k==='elephant'){
          shade(x,hy,17,19,coat);dot(x,hy+1,13,14,'#df9db1');
        }
        else if(k==='dog')shade(x,hy-2,9,17,'#954c28',s*.3+tiltEar);
        else if(is('bear panda monkey mouse pig')){
          oval(x,ey,10,10,color);dot(x,ey,6,6,'#ef9890');
        }else{
          const long=is('kangaroo rabbit donkey'),h=long?16:9;
          const tilt=s*.44+tiltEar+side*.32*v;
          oval(x,ey-(long?6:0),7,h,coat,tilt);
          dot(x,ey-(long?6:0),3,h*.63,'#f39385',tilt);
        }
      }
      function head(){
        if(is('swan goose'))bone(0,y,hx,hy,11,coat);
        for(const s of sides)ears(s);
        const fur=k==='eagle'?'#fff4df':coat;
        const light=c.createRadialGradient(hx-7,hy-10,2,hx,hy,26);
        light.addColorStop(0,'#fff9db');light.addColorStop(.24,fur);light.addColorStop(.76,fur);
        light.addColorStop(1,'#ad6147');
        oval(hx,hy,26,22.8,light,0,2.1);
        dot(hx-10,hy-16,5.7,1.35,'#fffdd970',-.48);
        if(front>-.1&&is('rabbit cat bear dog deer squirrel tiger kangaroo mouse')){
          dot(hx+side*13,hy+10,17-abs(side)*6,10,'#fff1d4');
        }
        if(k==='deer')for(const i of sides)for(let j=0;j<3;j++)dot(hx+i*(12+j*3),hy-12+j*3,1.6,1.4,milk);
        if(k==='bee')for(const i of sides)dot(hx+i*8,hy-15,2.6,6,'#5b3626',i*.32);
        if(is('chicken rooster'))for(let j=-1;j<=1;j++)oval(hx+j*6,hy-20,4,7,'#e73528');
        if(k==='hedgehog')for(let j=-2;j<=2;j++)oval(hx+j*9,hy-18+j*j,5,9,'#71432c',j*.35);
        if(k==='tiger'||k==='cat')for(let j=-1;j<=1;j++)dot(hx+j*7,hy-14,2,6,'#853c21',j*.3);
        if(is('bee butterfly shrimp insect fly')){
          for(const s of sides){
            bone(hx+7*s,hy-19,hx+15*s,hy-31+flap*2,2,ink,0);
            dot(hx+15*s,hy-31+flap*2,3,3,ink);
          }
        }
        if(k==='sheep')for(let j=-2;j<=2;j++)oval(hx+j*7,hy-18+j*j,7,7,milk);
        if(k==='parrot')oval(hx,hy-17,13,6,'#4caa5a');
        if(k==='owl')for(const i of sides)triangle(hx+10*i,hy-16,hx+20*i,hy-26,hx+21*i,hy-10,coat);
        if(k==='chick')for(const i of sides)oval(hx+i*3,hy-22,3,6,coat,i*.55,1);
        if(k==='seal')for(const i of sides)dot(hx+i*14,hy-12,2,2,milk);
        if(k==='frog')for(const i of sides)oval(hx+12*i,hy-16,9,10,coat,0,1.6);
        if(k==='snake')for(const i of sides)dot(hx+9*i,hy-15,4,3,'#bde96b');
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
        if(bird){
          oval(nx,hy+8,k==='duck'?11:7,5,'#f27d19',0,1.5);
          oval(nx,hy+5.8,k==='duck'?11:7,3.8,'#ffcc36',0,1.3);
          dot(nx-2,hy+4,2.4,.7,'#fff5b9');
        }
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
          oval(nx,hy+10,12,8,k==='horse'?'#ffda9b':k==='donkey'?'#e1d0bd':'#ffa48e');
          for(const s of sides)dot(nx+s*4,hy+10,1.7,3,ink);
        }else if(k==='snake'){
          for(const j of sides)bone(nx,hy+8,nx+j*3,hy+14+flap*2,1.5,'#d33952',0);
        }else if(!water&&!many&&!bug&&!is('frog turtle')){
          dot(nx,hy+9,10,7,milk);
          oval(nx,hy+5,4,2.7,is('rabbit mouse cat')?'#ec797a':ink,0,1);
          dot(nx-1.2,hy+4,1.2,.59,'#fff');
          if(front>.35){
            for(const j of sides)stroke([[nx,hy+7],[nx+j,hy+11],[nx+4*j,hy+12],[nx+5*j,hy+9]],1.35,ink);
            if(k==='dog')oval(nx,hy+12,2.7,3.3,'#ff8384',0,.88);
          }
          if(is('cat tiger mouse rabbit'))for(const s of sides)bone(nx+s*7,hy+9,nx+s*16,hy+11,1,ink,0);
        }else if(front>.1){
          oval(nx,hy+9,4,2.5,ink,0,.7);
          dot(nx,hy+10,2.5,1.25,'#ff8a86');
        }
      }
      if(k==='snake'){
        for(let i=14;i>=0;i--){
          const z=16-i*4;
          oval(X(14*sin(clock*3-i*.53),z),Y(0,84-min(7,7-i)*4,z),10-i*.3,9-i*.3,i%3?coat:'#389661',0,1);
        }
        head();return;
      }
      if(front>=0)tail();
      if(front<0)head();
      legs(-near);
      if(bird||water||bug)wing(-near);
      if(many){
        for(const s of sides)for(let i=0;i<4;i++){
          const u=s*(13+9*i),w=y+26+5*sin(t*3+p+i+s);
          const curve=[[s*9,y],[s*16,y+21],[u-s*4,w+4-i*5],[u,w-i*5]];
          stroke(curve,11,ink);stroke(curve,7,coat);
          if(k==='octopus')dot(u,w-i*5,2,2,milk);
          if(i===3&&k==='crab')oval(u,w-22,10,12,coat);
        }
      }
      shade(0,y,20+abs(side)*9,19,k==='turtle'?'#478451':coat);
      if(k==='turtle'){
        oval(X(0,-9),y-6,24,15,'#386b47');
        for(let i=-1;i<=1;i++)oval(X(0,-9)+i*11,y-8+i*i*3,6,8,'#a6c548',i*.4,1);
      }
      if(k==='camel')shade(X(0,-14),y-20,14,21,coat);
      if(k==='kangaroo')oval(X(0,16),y+9,11,8,'#ffdf9f',0,1.3);
      if(k==='squirrel')shade(X(-9,-24),y-17+wag*5,15,25,'#d67a39',-.65);
      if(k==='bee')for(const j of sides)dot(0,y+j*7,18,3,ink);
      if(k==='fish')for(let j=-1;j<=1;j++)dot(X(0,-7)+j*5,y+7,2,2,milk);
      if(k==='insect')for(const j of sides)dot(X(j*12,-5),y-6,5,6,ink);
      if(k==='rooster')for(let i=0;i<3;i++)oval(X(0,-20-i*5),y-8-i*5,6,16,i%2?'#216a75':'#258788',side*.45);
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
  // Static portraits in the story library and animal challenges use exactly
  // the same geometry as the active island. Keep just one master per mode.
  const portraits=new Map();
  function portrait(key){
    if(!Object.hasOwn(palette,key))return null;
    const id=key+':'+World3D.active;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=320;
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    let source=portraits.get(id);
    if(!source){
      const sideView=profile(key).water||['squirrel','camel','turtle','snake','rooster','kangaroo'].includes(key);
      const r={key,ctx,angle:sideView ? .93:.32,phase:.1,power:0,run:0,seed:1.8,flat:true};
      if(!World3D.sample(r,1,palette))paint(r,1);
      portraits.set(id,canvas);
    }else ctx.drawImage(source,0,0);
    canvas.setAttribute('aria-hidden','true');
    return canvas;
  }
  function attach(item,key,parent){
    const main=parent.id==='avatar',follows=parent.id==='escort';
    if(main)player=null;
    if(follows)friend=null;
    const chase=parent.id==='catch';
    if(!main&&!follows&&!chase&&!parent.classList.contains('thing')){
      const art=portrait(key);
      if(!art)return false;
      item.classList.add('puppet');item.append(art);return true;
    }
    if(!Object.hasOwn(palette,key)&&key!=='hero'&&key!=='king')return false;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=main?480:320;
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
    const cycle=clamp(r.speed*profile(r.key).tempo/(.155+r.run*.075),.35,3.6);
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
        if(now-r.last<32||r.item.parentNode.disabled)continue;
        // Wander inside the button without moving its label or hit target.
        const traits=profile(r.key),u=(t*traits.tempo+r.seed*2)%(6.5+r.seed*.27);
        const moving=u<3.6,travel=min(1,u/3.6)*tau;
        const offset=sin(travel)**3;
        const velocity=moving?3*sin(travel)**2*cos(travel):0;
        const glide=traits.air||traits.water;
        const look=.49*sin(.88*t+r.seed)+.12*sin(2.17*t+r.seed);
        r.target=look*.68+Math.atan(velocity*1.52);
        const elapsed=min(.15,(now-r.last)/1000);
        r.angle+=turn(r.angle,r.target)*(1-Math.exp(-elapsed*8));
        r.power=min(.76,abs(velocity)*.68);
        r.phase=(r.phase+elapsed*(glide?2.1:0)+elapsed*r.power*11)%tau;
        const drift=glide?4*sin(t*1.4+r.seed):0;
        r.item.style.transform='translate('+(offset*17+drift)+'%,'+(glide?2.8*sin(t*2+r.seed):0)+'%)';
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
  return {attach,travel,rest,schedule,pose,paw,portrait};
})();
