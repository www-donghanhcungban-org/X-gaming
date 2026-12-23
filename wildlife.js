'use strict';
// One articulated skeleton for Canvas and WebGL. Local +Y is up, +Z is the snout.
const Wildlife=(()=>{
  const {sin,cos,max,min,hypot,PI,abs,sqrt}=Math,sides=[-1,1];
  const ink='#261e1d',ivory='#fff3d7',brown='#6a402c',rose='#df907e',gold='#ed9c21';
  // shoulder height, body width, half length, head radius, neck rise, nose reach
  const build={
    cat:[28,13,25,15,14,5],dog:[32,15,27,16,16,11],wolf:[36,14,29,15,14,12],
    fox:[30,13,26,14,12,12],tiger:[32,17,30,17,12,8],horse:[43,15,28,12,21,16],
    cow:[38,18,28,14,12,13],donkey:[40,15,26,12,17,14],deer:[42,12,24,11,21,9],
    sheep:[30,19,25,13,13,8],goat:[34,13,24,12,14,9],camel:[39,14,26,11,24,11],
    pig:[25,19,26,16,7,10],bear:[30,21,28,17,12,9],panda:[27,21,25,19,13,6],
    elephant:[36,22,29,18,10,4],rabbit:[23,16,22,15,15,5],squirrel:[25,13,19,14,16,6],
    mouse:[19,14,24,13,8,8],monkey:[27,14,19,16,18,6],kangaroo:[31,15,21,12,21,8],
    hedgehog:[20,19,25,12,1,10]
  };
  function draw(r,t,col,ball,cone,coat,lock){
    const k=r.key,v=r.power;
    const is=list=>list.split(' ').includes(k);
    const {bird,air,water,bug,hop,flap,swim,wag,lift,nod,twitch,clock,closed}=r.motion||IslandCast.pose(r,t);
    const y=31+lift;
    // Longer stance at a walk, diagonal pairs at a trot, and staggered
    // forefeet during a bound. The original 2D timing remains independent.
    function stepFor(i,pair){
      if(!lock||hop||bird)return IslandCast.paw(r,i,pair);
      const pace=r.run*v,stance=.64-.23*pace;
      const phase=r.phase/(2*PI)+(i<0?.5:0)+(pair<0?.29+.21*pace:0);
      const u=phase-Math.floor(phase),back=(u-stance)/(1-stance);
      const reach=v*(9+6*pace);
      if(u<stance)return [reach*(1-2*u/stance),0];
      return [-reach*cos(PI*back),v*(8+6*pace)*sin(PI*back)**2];
    }
    function rod(color,a,b,width,end=width){
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz);
      if(!len)return;
      const x=(a[0]+b[0])/2,h=(a[1]+b[1])/2,z=(a[2]+b[2])/2;
      if(!end)cone(color,x,h,z,width,len/2,width,dx,dy,dz);
      else ball(color,x,h,z,width,len/2+width*.62,end,dx,dy,dz);
    }
    function eyes(x,h,z,size,iris=brown){
      for(const i of sides){
        const a=i*x;
        if(closed&&!water&&!bug){
          ball(ink,a,h,z,size,.55,.85);continue;
        }
        ball(ink,a,h,z,size*1.12,size*1.07,size);
        ball(iris,a+i*size*.14,h+.07*size,z+.22*size,size*.91);
        ball('#151716',a+i*size*.19,h+.18*size,z+.48*size,size*.72);
        ball('#fffffa',a+size*(i*.25-.19),h+.65*size,z+.95*size,size*.28);
      }
    }
    if(k==='animal'){
      ball(brown,0,32,0,26,19,12);
      for(const i of sides)for(const j of sides)ball(col,i*(j===1?24:9),j===1?52:68,0,8,11,7);
      return;
    }
    if(build[k]){
      const [height,w,l,R,rise,snout]=build[k],body=height+lift;
      const hoof=is('cow horse goat sheep donkey deer camel'),equine=is('horse donkey');
      const heavy=is('elephant bear panda pig'),cat=is('tiger cat');
      const legs=k==='panda'?ink:col,tail=is('squirrel wolf fox');
      const sniff=lock&&!hop?(1-v)*max(0,cos(clock*.91))**8:0;
      const z=l*.92+3+sniff*3,h=body+rise+nod-sniff*(hoof?9:4);
      const muzzle=equine?brown:k==='pig'?'#f6938c':k==='cow'?'#e1a790':k==='monkey'?'#d79868':ivory;
      const tuck=max(0,lift)*(hop?.94:0);
      const dark=k==='wolf'?'#51505b':k==='dog'?'#8c512f':k==='tiger'?ink:'#864628';
      // A separate shoulder, pelvis and curved back let the legs flex below the torso.
      ball(col,0,body,-2,w,w*1.04,l);
      if(coat&&cat)coat(k==='cat'?1:2);
      const roll=lock?1.35*v*sin(r.phase+.34):0;
      ball(col,roll,body+1,-l*.54,w*.96,w*1.06,l*.54);
      ball(col,-roll,body,l*.54,w*.95,w*1.08,l*.52);
      if(!heavy&&!equine)ball(ivory,0,body-w*.35,l*.53,w*.8,w*.82,l*.54);
      if(k==='camel')ball(col,0,body+14,-7,14,19,13);
      if(k==='panda')ball(ink,0,body,10,w+1,w+1,9);
      if(k==='sheep')for(let j=0;j<21;j++){
        const a=j*2.4;ball(j%2?ivory:'#e9d9ba',14*sin(a),body+6+10*cos(a),j*2-20,9);
      }
      if(k==='hedgehog')for(let j=0;j<52;j++){
        const a=j*2.4,q=j/52,b=PI*q;
        const X=19*cos(a)*sin(b),Y=abs(19*sin(a)*sin(b)),Z=24*cos(b);
        rod(j%3?brown:'#b38357',[X*.73,body+Y*.73,Z],[X*1.28,body+Y*1.32+4,Z-7],5,0);
      }
      for(const i of sides){
        if(k==='cow'){
          ball(ink,13*i,body+6,-9*i,6,12,11);
          ball(ink,7*i,body+15,-7*i,7,5,10);
          ball('#eba499',0,body-15,-11,11,6,9);
        }
        if(cat&&!coat)for(let j=-2;j<=2;j++)
          ball(dark,i*w*.79,body+w*.57,j*7,3,w*.72,1.7,-i*.54,1,.16*j);
        if(k==='deer')for(let j=-2;j<=2;j++)ball(ivory,i*10,body+6+2*(j%2),j*6,1.8);
        for(const pair of sides){
          const hind=pair<0,[reach,step]=stepFor(i,pair);
          const x=i*w*.62,Z=pair*l*.56;
          const thick=heavy?w*.37:hoof?3.4:w*.31;
          const footH=thick*.75+step*.78+tuck;
          const footZ=Z+reach*.8+(hop&&hind?3:0);
          const foot=[x,footH,footZ];
          const bend=hind?1:-1;
          const knee=[x,body*.62+footH*.38,Z+bend*(4+step*.21)+reach*.24];
          const heel=[x,body*.28+footH*.72,Z-bend*(3+step*.24)+reach*.69];
          if(k==='kangaroo'&&!hind){
            rod(col,[x,body+11,14],[x,body-1,22],4);
            rod(brown,[x,body-1,22],[x,body-4,29],2.5);continue;
          }
          rod(legs,[x*.88,body+2,Z],knee,hop&&hind?10:thick*1.45);
          rod(legs,knee,heel,thick);
          rod(is('fox horse')?ink:legs,heel,foot,thick*.82);
          const shoe=hoof?ink:is('dog cat fox rabbit wolf')?ivory:legs;
          ball(shoe,x,footH,footZ+(hop&&hind?5:1.4),thick*1.14,thick*.86,hop&&hind?10:thick*1.5);
          if(!hoof)for(const j of sides)ball(shoe,x+j*thick*.48,footH-.5,footZ+thick*1.22,thick*.53,thick*.57,thick*.68);
        }
      }
      if(is('rabbit deer sheep bear panda goat'))ball(ivory,0,body+3,-l,6);
      else if(k==='pig'){
        let prev=[0,body+6,-l*.81];
        for(let j=0;j<16;j++){
          const a=j*.51,radius=6-j*.21,next=[radius*sin(a)+wag*2,body+12-radius*cos(a),-l-j*.35];
          rod('#dd7f74',prev,next,1.6);prev=next;
        }
      }else if(lock&&is('horse donkey cat dog fox wolf squirrel mouse monkey tiger cow')){
        const down=hoof||k==='mouse',sweep=(k==='dog'?17:11)*wag;
        const flick=sin(clock*2.5-.82)*4,base=[0,body+5,-l*.78];
        const end=[sweep+flick,body+(down?-height*.8:tail&&k!=='squirrel'?-9:29)+flap*3,-l-(down?7:13)];
        const mid=[sweep*.52,body+(down?-8:k==='squirrel'?35:12),-l-23];
        if(k==='tiger'){
          let last=base;
          for(let j=1;j<=12;j++){
            const f=j/12,q=1-f,next=base.map((a,n)=>q*q*a+2*q*f*mid[n]+f*f*end[n]);
            rod(j%2?ink:col,last,next,3.3-f);last=next;
          }
        }else{
          const strands=tail||equine?11:k==='dog'?6:2;
          for(let j=0;j<strands;j++){
            const a=j*2.4,dx=sin(a)*(tail?6:equine?3:1),dz=cos(a)*(tail?6:2);
            lock(equine?ink:k==='mouse'?rose:col,base,[dx,body+7,-l-8],
              [mid[0]+dx,mid[1],mid[2]+dz],[end[0]+dx,end[1]+dz,end[2]+dz],tail?7:equine?3.7:k==='mouse'?1.7:3.65);
          }
          if(k==='cow')ball(ink,...end,3,6,3);
          if(tail&&k!=='squirrel')ball(ivory,...end,5,6,5);
        }
      }else if(k!=='hedgehog'){
        let prev=[0,body+5,-l*.79];
        for(let j=1;j<=9;j++){
          const f=j/9,down=hoof||k==='elephant'||k==='kangaroo';
          const next=[wag*13*f,body+5+(down?-height*.85*f:
            is('wolf fox mouse')?-13*sin(PI*f):k==='squirrel'?37*f:27*f),
            -l*.79-(down?8:14)*sin(f*2.1)-(k==='squirrel'?6*sin(f*PI):is('wolf fox mouse kangaroo')?18*f:2*f)];
          const radius=tail?4+7*sin(f*PI):k==='mouse'?1.3:k==='kangaroo'?8-6*f:equine?5:3.2;
          const pigment=equine||k==='tiger'&&j%2===0?ink:k==='mouse'?rose:j>=8&&tail?ivory:col;
          rod(pigment,prev,next,radius);
          ball(pigment,...next,radius*.94);
          prev=next;
        }
        if(k==='cow')ball(ink,...prev,3,6,3);
      }
      rod(col,[0,body,l*.52],[0,h,z],R*.81);
      if(equine){
        for(let j=0;j<7;j++){
          const a=body+7+rise*j/7,b=l*.35+11*j/7;
          if(lock)lock(j%2?ink:brown,[0,a,b],[0,a+6,b-3],[5,a+7,b-7],[9+wag*2,a-5,b-8-v*5],4.5);
          else ball(ink,0,a,b,5,7,6);
        }
        ball(ink,0,h+9,z+1,4,6,10,.27,1,.76);
        ball(ivory,0,h+6,z+8,2.3,5,2,0,1,-.53);
      }
      ball(col,0,h,z,R,R*.94,R*.93);
      if(coat&&cat)coat(k==='cat'?3:4);
      for(const i of sides){
        if(k==='elephant'){
          ball('#838694',i*20,h,z-6,16,21,8,i*.3,1,0);
          ball('#bb9996',i*23,h,z-1,11,15,4);
          rod(ivory,[i*7,h-8,z+11],[i*11,h-15,z+27],3,0);
        }else if(k==='dog'){
          ball(dark,i*14,h+1,z-2,6,14,9,i*.19+twitch,1,0);
          if(i<0)ball(dark,-7,h+4,z+10,7,8,4);
        }else if(is('mouse monkey panda bear tiger')){
          ball(k==='panda'?ink:col,i*R*.79,h+R*.76,z-2,R*.44);
          ball(k==='panda'?ink:rose,i*R*.8,h+R*.76,z+1,R*.29);
        }else if(k!=='hedgehog'){
          const length=k==='rabbit'?19:is('donkey kangaroo')?12:k==='pig'?11:8;
          const axis=[i*(hoof?.98:k==='pig'?.64:.35)+twitch,1,k==='pig'?.18:-.25-v*.24];
          const ear=cat||is('wolf fox horse pig')?cone:ball;
          const earX=i*R*(hoof?1.04:.75),earY=h+R*(hoof?.39:.78)+length*.42;
          ear(k==='fox'?ink:col,earX,earY,z-1,hoof?3.6:6.5,length,hoof?3:5,...axis);
          ear(rose,earX,earY,z+2,hoof?2:3.9,length*.8,2.6,...axis);
        }
        if(is('cow goat deer')){
          const tip=[i*(k==='cow'?22:16),h+(k==='cow'?17:24),z-6];
          if(k==='deer'){
            rod(brown,[i*6,h+8,z-2],[i*14,h+18,z-5],1.95);
            rod(brown,[i*14,h+18,z-5],[i*16,h+29,z-2],1.7,0);
          }else rod(k==='cow'?ivory:brown,[i*6,h+9,z-2],tip,4,0);
          if(k==='deer'){
            rod(brown,[i*10,h+15,z-4],[i*22,h+23,z-3],2.7,0);
            rod(brown,[i*11,h+18,z-4],[i*7,h+26,z],1.7,0);
          }
        }
        if(k==='panda')ball(ink,i*9,h+3,z+14,6.6,7.8,4,i*.55,1,0);
        if(k==='monkey')ball('#de9c67',i*6,h+2,z+10,7,8,4);
        if(cat&&!coat)for(let j=0;j<3;j++)ball(dark,i*(j*3+1),h+R*.72,z+R*.5,1.1,4.5,2,i*.2,1,-.73);
      }
      const eyeZ=z+R*(k==='panda'?.824:.714);
      if(lock&&is('dog fox wolf tiger cat bear')){
        for(const i of sides){
          const a=i*R*.55;
          ball(k==='dog'||k==='wolf'?ivory:dark,a,h+R*.49,z+R*.609,R*.215,1.04,1.96,i*.19,1,0);
          if(k!=='bear'){
            for(let j=0;j<5;j++)lock(j<4?col:'#d1a981',
              [i*R*.74,h+3-j*1.65,z+R*.45],[i*R,h-j,z+R*.48],
              [i*R*1.06,h-3-j,z+R*.34],[i*R*(1.05+.04*sin(j)),h-6-j*1.4,z+R*.16],2.3);
          }
        }
      }
      eyes(R*.52,h+R*.22,eyeZ,k==='panda'?3.6:R*.19,cat?'#68a85e':k==='wolf'?gold:brown);
      if(k==='elephant'){
        let prev=[0,h,z+13];
        for(let j=1;j<=8;j++){
          const next=[wag*j,h-4*j,z+13+1.65*j+3.4*sin(j*.72)];
          rod(col,prev,next,7-j*.46);prev=next;
        }
        return;
      }
      const tip=z+R*.8+snout,low=h-R*(equine?.66:.27);
      rod(hoof?col:muzzle,[0,h,z+R*.48],[0,low,tip-1],R*.48);
      ball(muzzle,0,low,tip,R*.52,R*.35,4.5);
      if(lock&&is('dog wolf fox cat tiger')){
        for(const i of sides){
          ball(ivory,i*R*.22,low,tip+1,R*.31,R*.285,3.6);
          for(let j=0;j<3;j++)ball(brown,i*(3.3+.91*j),low+.6-j*.87,tip+4.45,.36);
        }
      }
      if(k==='dog'){
        ball(ink,0,low-3,tip+2,5.4,2.5,2.7);
        ball('#da7b79',0,low-5,tip+3,3.1,3.9,2);
      }
      if(equine||is('cow pig')){
        for(const i of sides)ball(ink,i*R*.24,low+.7,tip+3.9,1.45,1.9,1);
      }else{
        ball(cat||is('rabbit mouse')?rose:ink,0,low+R*.22,tip+3.5,R*.24,R*.17,2);
        if(k==='goat')cone(ivory,0,low-7,tip-1,4,8,3,0,-1,.2);
        if(cat||is('rabbit mouse'))for(const i of sides)for(const j of sides){
          if(lock)lock('#e7ceb0',[i*4,low,tip+3],[i*9,low+j*2,tip+5],
            [i*15,low+j*3,tip+5],[i*21,low+j*3-2,tip+1],.34);
          else rod(brown,[i*4,low,tip+3],[i*19,low+j*2,tip+1],.42);
        }
      }
      return;
    }
    if(bird){
      const long=is('swan goose'),fowl=is('chicken rooster'),duck=k==='duck',owl=k==='owl';
      const plumage=duck?'#a99a86':k==='rooster'?'#b74a19':col;
      const head=duck?'#15684d':k==='eagle'?ivory:col;
      const h=y+(long?37:owl?24:18)+nod,z=owl?5:long?19:17,R=owl?18:k==='chick'?15:12;
      ball(plumage,0,y,0,18,owl?24:16,26);
      ball(duck?'#954822':ivory,0,y-3,10,14,14,16);
      rod(head,[0,y,10],[0,h,z],long?6:10);
      if(duck)ball(ivory,0,h-9,z-2,10,3,10);
      if(long)rod(head,[0,y+4,17],[0,h-2,z-3],5);
      for(const i of sides){
        if(!air){
          const [stride,step]=IslandCast.paw(r,i,1);
          const foot=[i*8,3+step,stride];
          rod(gold,[i*8,y,0],foot,2.1);
          if(duck||long)ball(gold,foot[0],foot[1],foot[2]+4,7,2,10);
          else for(let j=-1;j<=1;j++)rod(gold,foot,[i*8+j*5,foot[1]-1,foot[2]+9],1.4);
        }
        for(let j=0;j<7;j++){
          const feather=k==='parrot'?(j<3?'#2257aa':j<5?'#428046':col):
            duck&&j===3?'#315893':k==='eagle'&&j<4?ink:plumage;
          const reach=air?42+.9*j-abs(flap)*8:18;
          if(lock&&air){
            const bend=cos(clock*(k==='eagle'?4.6:8)+.45*sin(r.phase));
            const elbow=[i*25,y+9+flap*14,1-j];
            rod(feather,[i*9,y+6,-j],elbow,4.6);
            rod(feather,elbow,[i*reach,y+flap*29-bend*(6-j*.56)+j-4,-28+j*5],4.1,3.4);
          }else rod(feather,[i*10,y+7,7-j*2],[i*reach,y+(air?flap*31:flap*3)+j-4,-28+j*5],4.7,3.9);
        }
        ball(plumage,i*14,y+2,0,6,10,18,i*flap*.27,1,.28);
        for(let j=0;j<3;j++)rod(k==='rooster'?'#12534a':plumage,[0,y,-12],
          [i*(j*4+1),y+(k==='rooster'?27-j*4:6),-36+j*2],5);
      }
      ball(head,0,h,z,R,R,R);
      if(owl)for(const i of sides)ball(ivory,i*7,h+2,z+12,9,10,5);
      eyes(R*.6,h+R*.19,z+R*(owl?.93:.74),owl?5:3,owl||k==='eagle'?gold:ink);
      const bill=k==='parrot'?ink:gold;
      if(duck||long)ball(gold,0,h-3,z+R+4,8,2.6,11);
      else rod(bill,[0,h-1,z+R*.72],[0,h-4,z+R+10],5.5,0);
      if(k==='parrot'||k==='eagle')rod(bill,[0,h-2,z+R+5],[0,h-10,z+R+6],4,0);
      if(fowl){
        for(let j=-1;j<=1;j++)ball('#d32712',0,h+R,z+j*5,3,k==='rooster'?8:4,4);
        ball('#bd2615',0,h-10,z+9,4,6,3);
      }
      return;
    }
    if(bug){
      const butterfly=k==='butterfly',bee=k==='bee',lady=k==='insect';
      ball(ink,0,y,0,7,7,24);
      if(bee)for(let j=0;j<6;j++)ball(j%2?ink:gold,0,y,-j*4,12-j*.55,11-j*.52,5);
      if(lady){
        ball('#cf301b',0,y+3,-3,21,16,23);
        ball(ink,0,y+8,-3,1.1,12,22);
      }
      for(const i of sides){
        if(lady)for(let j=-1;j<=1;j++)ball(ink,i*11,y+15-j*j*2,j*10-3,4,2.5,4);
        else for(const j of sides){
          const x=i*(butterfly?23:18),h=y+10+flap*12;
          const axis=[-i*flap*.72,1,0];
          ball(butterfly?ink:'#abdae7',x,h,j*13,butterfly?22:15,3,16,...axis);
          for(const face of sides)
            ball(butterfly?(j===1?'#f18323':'#eeae46'):'#d5f4ff',x+face*axis[0]*2,h+face*2,j*13,16,2.5,12,...axis);
          if(butterfly)for(let n=-1;n<=1;n++)for(const face of sides)
            ball(ink,x+i*8,h+face*4+i*axis[0]*-8,j*13+n*5,2,2,2);
        }
        for(let j=-1;j<=1;j++)rod(ink,[i*6,y,7*j],[i*18,y-10,j*13],1.1);
        rod(ink,[i*4,y+3,18],[i*12,y+19,29],1);
      }
      ball(ink,0,y+2,18,10);
      eyes(6,y+5,24,k==='fly'?5:3,k==='fly'?'#d54827':brown);
      return;
    }
    if(water){
      const fish=k==='fish',seal=k==='seal',shark=k==='shark',whale=k==='whale';
      if(k==='shrimp'){
        for(let j=0;j<10;j++)ball(j%2?col:'#ef7343',j*swim,y+j*j*.28,20-j*6,13-j,15-j,8);
        for(const i of sides){
          rod(col,[i*5,y+4,23],[i*20,y+32,40],1);
          ball(col,swim*9+i*7,y+23,-36,9,5,10);
          for(let j=0;j<6;j++)rod(col,[i*6,y,14-j*4],[i*13,y-16,21-j*4],1.3);
        }
        eyes(8,y+7,26,3);return;
      }
      const w=fish?12:whale?21:16,h=fish?22:whale?19:15;
      const lateral=fish||shark,dx=lateral?11*swim:0,dy=lateral?0:10*swim;
      ball(col,0,y,5,w,h,32);
      ball(fish?'#ffcf61':ivory,0,y-h*.43,10,w*.88,h*.65,26);
      if(lock){
        const bend=sin(clock*3.1+1.5*sin(r.phase)+.72)*5;
        const joint=[lateral?bend:0,y+(lateral?0:bend),-21];
        rod(col,[0,y,0],joint,w*.75);
        rod(col,joint,[dx,y+dy,-37],w*.45);
      }else rod(col,[0,y,0],[dx,y+dy,-37],w*.63);
      if(!seal)rod(col,[0,y+h*.6,-1],[0,y+h+(whale?5:14),-13],6,0);
      if(whale){
        ball(col,0,y+3,16,21,19,23);
        for(let j=-2;j<=2;j++)rod('#c2d5e4',[j*3,y-15,10],[j*4,y-7,35],.8);
      }
      for(const i of sides){
        rod(col,[i*w*.65,y-3,8],[i*(w+12),y-10+flap*4,-9],5);
        rod(col,[dx,y+dy,-31],[dx+(lateral?0:i*18),y+dy+(lateral?i*19:0),-47],7);
        if(shark)for(let j=-1;j<=1;j++)ball('#405468',i*15.5,y+1,10+j*3,1.1,5,.65);
        if(fish)for(let j=-1;j<=1;j++)ball('#ffdb89',i*10,y+2,3+j*11,2,12,2.2);
      }
      if(seal){
        ball(col,0,y+12,25,15);ball(ivory,0,y+8,36,10,7,6);ball(ink,0,y+12,41,4,3,2);
        for(const i of sides)for(const j of sides)rod(ink,[i*6,y+9,39],[i*20,y+8+j*2,40],.55);
        eyes(8,y+16,36,3.4);
      }else{
        if(k==='dolphin')ball(col,0,y-2,34,7,4,14);
        eyes(w*(whale?.79:.62),y+4,28,fish?3.8:2.6,fish?gold:brown);
        if(shark||whale)ball(ink,0,y-6,34,9,1.2,3);
      }
      return;
    }
    if(k==='snake'){
      let prev=[16*sin(clock*2.1),37,24];
      for(let j=1;j<=24;j++){
        const next=[16*sin(clock*2.1-j*.39),9+max(0,10-j)*2.8,24-j*2.8];
        const pigment=j%5?col:'#42703b',width=8.6-j*.32;
        rod(pigment,prev,next,width);ball(pigment,...next,width);prev=next;
      }
      const x=16*sin(clock*2.1);
      ball(col,x,37,28,11,9,14);
      for(const i of sides){
        ball(gold,x+i*8,40,35,2.6);ball(ink,x+i*8,40,37,1,2,1);
        rod('#b72e38',[x,34,38],[x+i*3,33+flap,50],.8);
      }
    }else if(k==='turtle'||k==='frog'){
      const frog=k==='frog',a=(frog?16:20)+lift;
      ball(col,0,a,0,21,14,26);
      if(!frog){
        ball('#50562a',0,a+7,0,25,18,29);
        for(let j=0;j<8;j++)ball('#869341',16*cos(j*PI/4),a+18,19*sin(j*PI/4),8,4,9);
        ball('#a5ad4e',0,a+23,0,11,4,12);
      }
      for(const i of sides)for(const j of sides){
        const [stride,step]=IslandCast.paw(r,i,j);
        const toe=[i*24,4+step+max(lift,0),j*19+stride];
        rod(col,[i*11,a,j*10],toe,frog&&j<0?10:6);
        ball(col,...toe,7,3,8);
      }
      ball(col,0,a+5,26,frog?20:12,11,13);
      if(frog)for(const i of sides)ball(col,i*12,a+14,29,7);
      eyes(frog?12:8,a+(frog?16:8),34,frog?4.7:2.8,gold);
      if(frog)for(let i=-2;i<=2;i++)ball('#41752d',i*6,a+6,38-i*i,3,1.1,1.5);
    }else if(k==='starfish'){
      for(let j=0;j<5;j++){
        const a=j*2*PI/5;
        rod(col,[0,24,0],[47*sin(a),24+22*cos(a),-37*cos(a)],13,0);
        for(let i=1;i<=4;i++)ball(ivory,i*8*sin(a),31+i*4*cos(a),4-i*6*cos(a),1.6);
      }
      ball(col,0,24,0,17,12,16);
    }else{
      const crab=k==='crab';
      ball(col,0,y,0,crab?25:19,crab?13:24,18);
      for(const i of sides){
        for(let j=0;j<4;j++){
          const bend=sin(clock*3+j+i)*5;
          const joint=[i*(23+j*3),crab?27:12,14-j*10],tip=[i*(34+j*3),6+bend,24-j*14];
          rod(col,[i*7,y-9,0],joint,crab?3:6);
          rod(col,joint,tip,crab?2.6:4.6,0);
        }
        if(crab){
          rod(col,[i*16,y,12],[i*34,y+13+wag*4,23],4);
          ball(col,i*34,y+13+wag*4,23,10,9,8);
          rod(col,[i*34,y+13,23],[i*24,y+26+wag*4,25],5,0);
          rod(col,[i*38,y+13,23],[i*39,y+27,23],5,0);
        }
      }
      eyes(11,y+(crab?10:0),15,4.5,gold);
    }
  }
  // Orthographically project each ellipsoid onto its principal axes. Canvas
  // stays independent of WebGL, including on devices with no GPU support.
  const shades=new Map();
  function tone(hex){
    if(!shades.has(hex)){
      const code=parseInt(hex.slice(1),16);
      const tint=(mul,add)=>'rgb('+[16,8,0].map(b=>((code>>b)&255)*mul+add).join(',')+')';
      shades.set(hex,[tint(.84,39),hex,tint(.68,1),tint(.44,0)]);
    }
    return shades.get(hex);
  }
  function paint(r,t,col,ctx){
    const pieces=[],c=cos(r.angle),s=sin(r.angle),tilt=.315,up=sqrt(1-tilt*tilt);
    function add(pointed,color,x,y,z,w,h=w,d=w,ax=0,ay=1,az=0){
      const length=hypot(ax,ay,az)||1;
      ax/=length;ay/=length;az/=length;
      const q=hypot(ax,ay),ux=q?ay/q:1,uy=q?-ax/q:0;
      const X=x*c+z*s,Z=z*c-x*s,Y=101-y*up+Z*tilt;
      let a=0,b=0,e=0,depth=0;
      function axis(i,j,k,radius){
        const dx=radius*(c*i+s*k),dz=radius*(c*k-s*i),dy=tilt*dz-up*radius*j;
        a+=dx*dx;b+=dx*dy;e+=dy*dy;depth+=(dz*up+radius*j*tilt)**2;
      }
      axis(ux,uy,0,w);axis(ax,ay,az,h);axis(az*uy,-az*ux,ux*ay-uy*ax,d);
      const delta=hypot(a-e,2*b),angle=.5*Math.atan2(2*b,a-e);
      const major=sqrt((a+e+delta)*.5),minor=sqrt(max(.02,(a+e-delta)*.5));
      const sign=(ax*c+az*s)*cos(angle)+(tilt*(az*c-ax*s)-ay*up)*sin(angle)<0?-1:1;
      pieces.push({X,Y,color,angle,major,minor,sign,pointed,order:Z*up+y*tilt+.47*sqrt(depth)});
    }
    draw(r,t,col,add.bind(null,false),add.bind(null,true));
    pieces.sort((a,b)=>a.order-b.order);
    for(const {X,Y,color,angle,major,minor,sign,pointed} of pieces){
      const colors=tone(color);
      ctx.save();ctx.translate(X,Y);ctx.rotate(angle);
      ctx.beginPath();
      if(pointed){
        const end=major*sign;
        ctx.moveTo(end,0);ctx.lineTo(-end,-minor);
        ctx.quadraticCurveTo(-end*1.35,0,-end,minor);ctx.closePath();
      }else ctx.ellipse(0,0,major,minor,0,0,PI*2);
      if(minor>1.4){
        const dx=-.42*cos(angle)-.68*sin(angle),dy=.42*sin(angle)-.68*cos(angle);
        const g=ctx.createLinearGradient(dx*major,dy*minor,-dx*major,-dy*minor);
        g.addColorStop(0,colors[0]);g.addColorStop(.45,color);g.addColorStop(1,colors[2]);ctx.fillStyle=g;
      }else ctx.fillStyle=color;
      ctx.fill();
      if(minor>2){
        ctx.lineWidth=.59;ctx.globalAlpha=.44;ctx.strokeStyle=colors[3];ctx.stroke();
      }
      ctx.restore();
    }
  }
  return {draw,paint};
})();
