'use strict';
// Local coordinates: x across the shoulders, y down, z forward. Rotate around
// the vertical axis before projecting. Draw the far limbs behind the torso.
const IslandCast=(()=>{
  const tau=2*Math.PI,{sin,cos,abs,max,min}=Math;
  const palette={
    chick:'#ffda4e',rooster:'#f4b044',goose:'#fff8df',camel:'#da9144',
    insect:'#e93947',fly:'#78bbbc',snake:'#66bf72',animal:'#c78e6b',
    cat:'#de8b45',dog:'#edb362',rabbit:'#fff5e9',duck:'#8c765e',sheep:'#f5ead3',
    cow:'#fff7e4',horse:'#b96a36',goat:'#efd19b',chicken:'#fff2d0',pig:'#ffa39c',
    fox:'#f47830',deer:'#ce8447',bear:'#b46b3e',panda:'#fffbea',wolf:'#777d84',
    squirrel:'#b25c2e',mouse:'#a3a6be',tiger:'#d87724',monkey:'#a76337',donkey:'#a49889',
    kangaroo:'#da955c',hedgehog:'#be844f',elephant:'#989798',frog:'#8acb45',turtle:'#86bc51',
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
  let selected=read('explorer','girl')==='boy'?'boy':'girl';
  function paint(r,t){
    if(palette[r.key])r.motion=pose(r,t);
    if(World3D.active&&!r.flat)return;
    const {ctx:c,key:k,angle:a,phase:p,power:v,run}=r;
    const front=cos(a),side=sin(a),near=side>0?-1:1;
    const eyeOpen=r.motion ? !r.motion.closed : (t+r.seed)%4.2>.12;
    const coat=palette[k],breath=sin(t*2.8+r.seed)*(1-v);
    const resolution=c.canvas.width;
    const outline=k==='hero'?.43:1;
    c.resetTransform();c.clearRect(0,0,resolution,resolution);
    c.setTransform(resolution/120,0,0,resolution/120,resolution/2,0);
    const X=(x,z)=>x*front+z*side,Y=(x,y,z)=>y+.19*(z*front-x*side);
    function oval(x,y,w,h,color,angle=0,line=1.8){
      c.beginPath();c.ellipse(x,y,max(.1,w),max(.1,h),angle,0,tau);
      c.fillStyle=color;c.fill();
      if(line){c.strokeStyle=ink;c.lineWidth=line*outline;c.stroke();}
    }
    function shade(x,y,w,h,color,angle=0){
      const g=c.createLinearGradient(x,y-h,x,y+h);
      g.addColorStop(0,'#fff9db');g.addColorStop(.2,color);g.addColorStop(.68,color);
      g.addColorStop(1,'#975034');
      oval(x,y,w,h,g,angle,2.1);
    }
    function bone(x,y,u,w,size,color,line=2){
      c.beginPath();c.moveTo(x,y);c.lineTo(u,w);c.lineCap='round';
      if(line){c.strokeStyle=ink;c.lineWidth=size+line*2*outline;c.stroke();}
      c.strokeStyle=color;c.lineWidth=size;c.stroke();
    }
    function dot(x,y,w,h,color,angle=0){oval(x,y,w,h,color,angle,0);}
    function step(q,length,lift){
      return [v*length*cos(q),v*lift*max(0,-sin(q))];
    }
    function explorer(){
      const boy=r.boy;
      c.translate(0,14);c.scale(1,.89);
      const bob=breath*1.2-v*(3+run*4)*sin(p)**2;
      const lean=v*(2+run*6);
      const hip=76+bob,coatBlue=boy?'#304b73':'#148992',boot=boy?'#e45728':'#e44370',skin='#ffcd95';
      function leg(s){
        const q=p+(s===1?0:Math.PI);
        const [z,lift]=step(q,14+run*7,11+run*9);
        const x=s*9,foot=X(x,z),fy=Y(x,102-lift,z);
        const knee=X(x,z*.48+lift*.68+2),ky=Y(x,hip+12-lift*.36,z*.48);
        bone(X(x,0),hip,knee,ky,13,coatBlue);
        bone(knee,ky,foot,fy-3,9,boy?skin:milk);
        shade(foot+side*3,fy,9+abs(side)*2,6.4,boot,side*lift*.022);
        dot(foot+side*4,fy-2.3,4.2,1.4,boy?'#ffc470':'#ff8fb5');
        for(const i of sides)bone(foot-3,fy-4+i,foot+3,fy-4-i,1,'#fff4de',0);
        dot(foot,fy+4,6,.65,'#ffdbac');
        bone(knee-4,ky,knee+4,ky,4,boy?'#496588':'#fff1d7',1);
      }
      function arm(s){
        const swing=-s*cos(p)*v;
        const x=s*15,elbow=lean*.5+swing*13-3;
        const hand=elbow+6+run*v*6;
        const ey=Y(x,hip-9-abs(swing)*3,elbow);
        const hy=Y(x,hip-2-swing*7-run*v*7,hand);
        bone(X(x,lean),hip-21,X(x*1.2,elbow),ey,11,boy?"#068392":"#fa7565");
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
      oval(lean*side*.5,hip-11,16,18,boy?gradient(hip-20,hip+7,'#36c3c8','#067c94','#105876'):gradient(hip-20,hip+7,'#ffbea1','#ff726b','#bc3931'),0,1.7);
      c.save();c.translate(lean*side*.25,hip+2);
      if(boy){
        curve('M-14 -5 L14 -5 L16 9 H2 L0 4 L-2 9 H-16Z',gradient(-6,9,'#405f88','#233e61'),1.35);
        bone(-13,-3,13,-3,3,'#79472f',.4);
      }else{
      curve('M-13 -6 L-19 5 Q0 12 19 5 L13 -6 Q0 -2 -13 -6Z',gradient(-6,8,'#138995','#36ccc2','#087887'),1.45);
      for(let j=-2;j<=2;j++)bone(j*5,-3,j*6,5,.9,'#0b7888',0);
      curve('M-17 3 Q0 9 17 3',null,1,'#ffe293');
      }
      c.restore();
      if(front>0)for(const i of sides){
        bone(X(i*11,8),hip-21,X(i*8,13),hip-12,4,'#a64c44',.7);
      }
      if(boy&&front>.1){
        const mid=X(0,13);
        oval(mid,hip-10,5*front,8,'#ffefd0',0,.8);
        for(const i of sides)bone(X(i*9,8),hip-19,mid,hip-13,4.8,'#ffa91a',.6);
        bone(mid,hip-13,mid+3,hip-8,3.2,'#e8810a',.4);
        oval(mid,hip-13,3.5,3.5,'#ffbe28',0,.65);
        dot(mid-.8,hip-14,1.55,1,'#fff7b0');
      }else if(front>.1){
        const mid=X(0,13);
        oval(mid,hip-7,6*front,5,'#ffbd39',0,1);
        dot(mid,hip-7,4*front,3.6,'#158fa4');
        dot(mid,hip-7,1.6*front,2.7,'#fff3a4',.53);
      }
      if(front>0){
        for(const s of sides)oval(X(s*8,12),hip-12,2.2,2.2,'#ffdf5b',0,1);
      }else pack();
      arm(near);
      if(k==='hero')dot(lean*side,hip-21,5,5,gradient(hip-25,hip-16,'#ac5531','#ffc18a'));
      if(!boy&&front>0)for(const i of sides)oval(X(i*6,12),hip-15,6.5,3.7,milk,i*.27,1);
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
      const x=lean*side,y=hip-44+breath*.5;
      c.save();c.translate(x,y);c.scale(.93,.96);c.lineJoin='round';c.lineCap='round';
      c.rotate(side*v*.055+(r.bank||0)*.055);
      if(k==='hero'&&(typeof explorerArt!=='undefined'&&explorerArt.naturalWidth)){
        // Align each view by the neck rather than the image centre.
        const view=front<-.924?2:front<-.383?5:front<.383?4:front<.85?1:eyeOpen?0:3;
        const cx=(boy?[278,775,1280,278,771,1265]:[299,800,1270,299,811,1304])[view];
        const cy=(boy?[961,952,966,961,952,959]:[442,416,440,442,424,432])[view];
        const size=boy?.132:.141;
        const sx=view%3*512,sy=(boy?512:0)+(view>=3?1024:0);
        c.translate(side*2,boy?22:24);
        const mirror=(view===1||view>=4)&&side<0;
        c.scale(mirror?-size:size,size);
        c.translate(-cx,-cy-(view>=3?1024:0));
        c.imageSmoothingQuality='high';
        c.drawImage(explorerArt,sx,sy,512,512,sx,sy,512,512);
        c.restore();return;
      }
      const hair=boy?gradient(-24,19,'#774532','#40222a','#251421'):gradient(-22,21,'#603644','#371e31','#251828');
      function pony(){
        c.save();c.translate(X(24,-14),-22);
        c.scale(front-side*.7<0?-1:1,1);
        c.rotate(-.28+sin(p*2-.72)*v*.22+sin(t*2.4)*.075);
        oval(0,0,7,6,'#fa518a');
        curve('M1 -4 C11 -15 25 -6 22 10 Q19 26 26 27 Q22 31 17 27 L20 32 C2 30 10 6 1 4Z',hair,1.8);
        curve('M11 -3 Q19 -2 18 9',null,2,'#b36a62');
        curve('M12 17 Q10 29 18 29',null,1.3,'#87474c');
        c.restore();
      }
      if(!boy&&k!=='king'&&front>=0)pony();
      oval(0,-3,29,28,hair,0,2.3);
      for(const i of sides){
        c.save();c.scale(i,1);
        curve('M18 -8 Q31 -3 27 9 L29 8 Q27 15 20 16 L21 18 Q16 17 14 11Z',hair);
        c.restore();
      }
      if(front>-.42){
        const fx=9*side;
        c.save();c.translate(fx,0);c.scale(1-.23*abs(side),1);
        const cheeks=boy?gradient(-10,24,'#e99462','#ffd4a4','#ffdaac','#fca674'):
          gradient(-10,24,'#f59b78','#ffe1bf','#ffe4c9','#ffb593');
        curve('M-24 -5 C-24 -22 24 -22 24 -5 C28 13 18 23 0 23 C-18 23 -28 13 -24 -5Z',cheeks,1.3);
        c.restore();
        for(const i of sides){
          if(i*side>.59)continue;
          const ex=X(i*24,1);
          oval(ex,6,5,6.4,'#ffc38c',0,1.6);
          dot(ex,6.5,2.8,3.6,'#f98c69');
        }
        for(const i of sides){
          const b=a+i*(boy?.456:.423);
          if(cos(b)<.04)continue;
          const ex=sin(b)*24.4,ey=5.1+cos(b)*1.18;
          c.save();c.translate(ex,ey);c.scale(i*(.46+.54*cos(b)),1);
          const blush=c.createRadialGradient(3,6.1,0,3,6.1,7.6);
          blush.addColorStop(0,boy?'#ff7f56ac':'#ff6378db');blush.addColorStop(1,'#ff907000');
          dot(3,6.1,7.6,4.8,blush);
          if(boy){
            for(let j=0;j<3;j++)dot(1.6+j*2,6+sin(j*2)*.86,.53,.51,'#ba6038');
            c.save();c.translate(0,-i*.66);
            curve('M-5 -6.3 Q-1 -11.5 5 -8.1 Q0 -9 -3.8 -6Z','#49232a',.44);
            c.restore();
          }else{
            for(let j=0;j<3;j++)bone(1.1+2*j,7,2+2*j,5.6,.54,'#e7695c',0);
            curve('M-4 -8.5 Q0 -11.2 5 -7.8',null,.92,'#6d3431');
          }
          if(eyeOpen){
            if(boy)c.rotate(-.075);
            const shape=boy?'M-6 0 C-5.4 -7 5 -7 6 0 Q5 4.2 0 4 Q-5 4 -6 0Z':
              'M-6 0 C-6 -8.4 5.6 -9.4 6.1 -1 C6 7.5 -5 8 -6 0Z';
            curve(shape,gradient(-6,3,'#c7b1c3','#fffdfa','#fffcf0'),.53);
            c.save();c.clip(new Path2D(shape));
            c.scale(1,boy?.82:1);
            const iris=boy?gradient(-5,5,'#25111f','#48202a','#b36220','#ffbf40'):
              gradient(-5,5,'#21152b','#38203f','#964461','#ff9c94');
            oval(-.4,.2,boy?4.35:4.92,5.52,iris,0,.7);
            dot(-.4,-.57,3.16,3.82,'#221329');
            curve('M-3 2.9 Q-.4 5.3 2.3 3',null,.63,boy?'#ffdf82':'#ffbcbd');
            dot(-.4-i*1.75,-2.13,1.49,1.67,'white');
            dot(i*1.26,1.75,.86,.92,'#fffbda');
            dot(-i*2.7,2.24,.46,.53,'#ffd3ae');
            c.restore();
            curve(boy?'M-6 0 C-5 -7.3 5 -7.4 6 0 C4 -5.5 -4 -5.3 -6 0Z':
              'M-6 0 C-6 -7.2 2 -9.9 5.5 -4 L7.7 -5.3 Q7.2 -3 6 -.8 C4 -7.2 -4.2 -7.6 -6 0Z','#371727',.7);
            if(!boy)curve('M4 -5 Q5.5 -5.6 6 -7',null,.92,'#351928');
          }else curve('M-5 1 Q0 -3.4 5 1',null,1.65);
          c.restore();
        }
        if(front>.015){
          c.save();c.translate(22*side,15);c.scale(.55+.45*front,1);
          dot(.16,-3.8,1.12,.58,'#d17d56');dot(-.35,-4.66,.82,.48,'#ffffe9');
          if(boy){
            curve('M-6 -1 Q0 1.7 7 -2 C5 4.8 -3 5.6 -6 -1Z','#701c27',.81);
            curve('M-2.6 2 Q.8 .45 4 1.7 Q1 4 -2.6 2Z','#ff8077',0);
            curve('M-4.7 -.1 Q.3 1.5 5.55 -.95 Q3 2.3 -2.8 1.22Z','#fffdf1',0);
          }else{
            curve('M-4.9 -1.6 Q0 2.24 4.9 -1.6 Q0 4.6 -4.9 -1.6Z','#ea7267',0);
            curve('M-5.1 -1.8 Q0 2.66 5.1 -1.8',null,1.04,'#782e32');
          }
          c.restore();
        }
      }else{
        for(let j=-2;j<=2;j++)oval(j*8,10-abs(j)*2,6,10,hair,-.38,1);
      }
      // Keep the part attached to the forehead as the head turns.
      c.save();c.scale(front<0?-1:1,1);
      c.translate(side*front*2,0);
      if(boy){
        curve('M-28 0 Q-30 -6 -27 -16 L-32 -14 Q-29 -23 -14 -27 Q-19 -31 -24 -29 Q-17 -36 -6 -31 Q4 -36 11 -30 Q18 -32 26 -25 L22 -25 Q34 -16 28 2 Q25 -7 16 -11 L18 -6 Q11 -9 8 -17 Q4 -6 -9 -3 L-5 -9 Q-12 -2 -20 -2 L-16 -8 Q-24 -5 -25 3Z',hair,1.45);
        curve('M-23 -6 Q-19 -22 4 -25 Q-9 -20 -11 -10 L-9 -16 Q-15 -9 -23 -6Z M9 -25 Q23 -25 25 -12 Q20 -20 9 -25','#844939',0);
        curve('M-19 -15 Q-13 -22 -3 -23 M-22 -13 L-20 -15 M13 -22 Q18 -20 20 -17',null,1.3,'#c78155');
        curve('M7 -23 Q5 -13 -1 -10 M-23 -22 Q-16 -26 -10 -25 M15 -17 Q18 -13 23 -10',null,.8,'#9b5c47');
      }else{
        curve('M-27 7 Q-35 -19 -14 -28 C-4 -34 17 -33 25 -20 Q34 -9 26 8 Q25 -2 18 -5 L21 -1 Q9 -5 4 -14 Q0 -6 -14 -4 L-11 -8 Q-23 -4 -23 9 Q-26 6 -25 -2Z',hair,1.45);
        curve('M-23 -10 Q-16 -29 4 -25 Q-6 -22 -8 -15 L-6 -20 Q-12 -12 -23 -10 M7 -24 Q22 -23 25 -11 Q14 -15 7 -24','#814752',0);
        curve('M-18 -17 Q-15 -21 -9 -22 M-7 -23 L-5 -23 M13 -20 Q17 -19 19 -16',null,1.5,'#cf8580');
        curve('M3 -23 Q1 -13 -8 -9 M8 -19 Q10 -12 17 -8',null,.9,'#ac6262');
      }
      c.restore();
      if(!boy&&k==='king'){
        curve('M-23 -12 L-24 -27 L-11 -20 L0 -32 L11 -20 L24 -27 L23 -12Z','#ffbc30',2);
        oval(0,-13,25,5,'#ffcf32');oval(0,-14,5,5,'#e64140');
      }else if(!boy){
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
    if(coat)Wildlife.paint(r,t,coat,c);else explorer();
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
    canvas.width=canvas.height=448;
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    let source=portraits.get(id);
    if(!source){
      const sideView=profile(key).water||['squirrel','camel','turtle','snake','rooster','kangaroo','horse','deer','donkey','goat','elephant','swan','goose','dog','fox','tiger'].includes(key);
      const r={key,ctx,angle:sideView ? 1.06:.56,phase:.1,power:0,run:0,seed:1.8,flat:true};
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
    canvas.width=canvas.height=main?640:chase?512:384;
    const ctx=canvas.getContext('2d');
    if(!ctx)return false;
    item.classList.add('puppet');item.append(canvas);
    const seed=(++serial*2.39996)%tau;
    const angle=main ? .28 : follows ? .6 : .55*sin(seed);
    const r={key,item,ctx,main,follows,chase,seed,angle,target:angle,phase:0,power:0,
      boy:key==='hero'&&selected==='boy',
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
  const choices=el('explorers');
  function reflect(){
    for(const b of choices.children)b.setAttribute('aria-pressed',String(b.value===selected));
  }
  for(const b of choices.children)b.onclick=()=>{
    selected=b.value;save('explorer',selected);reflect();
    for(const r of actors)if(r.key==='hero'&&r.item.isConnected){
      r.boy=selected==='boy';r.hair=null;
      if(!World3D.active)paint(r,1);
    }
    schedule();
  };
  reflect();
  if(typeof explorerArt!=='undefined')explorerArt.addEventListener('load',()=>{
    if(player)paint(player,1);
    schedule();
  },{once:true});
  World3D.init(()=>{
    if(!World3D.active)for(const r of actors)if(r.item.isConnected)paint(r,1);
    schedule();
  });
  return {attach,travel,rest,schedule,pose,paw,portrait};
})();
