'use strict';
// Mesh kit for the island. All positions refer to the playable rectangle, which
// can be smaller than the canvas when the touch controls move to the sides.
const IslandLandscape=(()=>{
  const material=`
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise2(vec2 p){
      vec2 f=fract(p),i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
        mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    vec3 landMaterial(){
      vec2 uv=.5+localPoint.xz*1.5;
      int zone=int(maskInfo.y);
      float u=uv.x,v=uv.y;
      float shore=sin(v*18.)*.012+sin(v*38.+1.)*.008;
      float river=zone==0?max(.803+shore-u,u-.966-shore):.728+shore-u;
      vec2 p=world.xz*.15;
      float spots=noise2(p*.17),fine=noise2(p*2.8);
      vec3 col=albedo;
      if(maskInfo.x< -1.5){
        float waves=noise2(vec2(p.x*.29,p.y*1.28+time*.56)+spots);
        float ripples=noise2(vec2(p.x*.52+time*.45,p.y*1.7-time*.66));
        float crest=smoothstep(.71,.9,waves*.58+ripples*.42);
        col=mix(vec3(.015,.48,.73),vec3(.15,.94,.88),.47*spots+.32*waves+.48*exp(-abs(river)*26.));
        col+=vec3(.69,.91,.92)*(crest+.57*(1.-smoothstep(.0,.013,abs(river+.003+waves*.012))));
      }else{
        if((zone==0||zone==3)&&river<.021)col=mix(vec3(.63,.41,.20),col,smoothstep(.002,.021,river));
        float path=abs(v-.526+.014*sin(u*9.)+.007*sin(u*14.));
        if(zone==0){
          path=min(path,length(vec2((u-.60)*1.3,max(v-.52,0.))));
          path=min(path,length(vec2((u-.195)*1.3,max(v-.52,0.))));
        }
        if(zone==1)path=min(path,length(vec2((u-.5)*1.5,max(v-.52,0.))));
        if(zone<=2){
          float dirt=1.-smoothstep(.038,.061,path+.028*(fine-.5)+.018*(spots-.5));
          col=mix(col,vec3(.965,.776,.435),dirt);
        }
        if(zone==8||zone==9){
          vec2 tiles=world.xz/(zone==8?vec2(58.,58.):vec2(109.,27.));
          tiles.x+=mod(floor(tiles.y),2.)*.5;
          vec2 seam=abs(fract(tiles)-.5);
          col*=.92+.11*hash(floor(tiles))-.18*smoothstep(.464,.5,max(seam.x,seam.y));
          if(zone==9)col+=.041*sin(p.y*15.+spots*7.+fine*.31);
        }
        if(zone==7){
          vec2 caustics=p*.245+vec2(.12*time,spots);
          float shimmer=abs(noise2(caustics)-noise2(caustics.yx+time*.09));
          col+=vec3(.132,.155,.12)*(1.-smoothstep(.0,.048,shimmer));
        }
        if(zone==3||zone==0)col*=.77+.23*smoothstep(0.,.038,river);
        col*=.79+.22*spots+.09*fine+.16*noise2(p*.041);
        if(zone<=2)col+=vec3(.043,.023,-.008)*smoothstep(.5,.78,noise2(p*.32));
        if(zone==5)col*=vec3(.75,.83,1.1);
        if(zone==7)col*=mix(vec3(.35,.91,1.2),vec3(1.),smoothstep(0.,.36,v));
        col+=vec3(.038,.021,0.)*(1.-smoothstep(.1,.56,length(uv-.5)));
      }
      return col*mix(vec3(.68,.71,.79),vec3(1.),occlusion(world));
    }
  `;
  function build(api,zone,W,H,left,top,w,h){
    const {origin,ball,cone,box,link,part,material}=api;
    const {PI,cos,sin,min,max}=Math,tau=2*PI,sky=.53;
    const unit=min(w/510,h/325),night=zone===5,snow=zone===11,sea=zone===7;
    let seed=718+zone;
    function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    const pick=list=>list[Math.floor(rnd()*list.length)];
    const timber='#804220',dark='#512b20',oak='#b86932',gold='#ffb633',cream='#ffe3a1';
    const leaf=sea?['#157c89','#25a3ad','#51d4bc']:night?['#263f7b','#4557a0','#5781c3']:['#27723a','#4c9727','#91c82c'];
    const pink=['#cd265e','#ff5487','#ffabb1'];
    const ground=['#9ec944','#b4ce4d','#63bc72','#ffd790','#ebb66b','#377887','#abd956','#ffcf83','#f7daba','#cd8745','#ffd18c','#c2e2ff'];
    const post=(...args)=>part('post',...args);
    function at(x,y,k=1,turn=0,base=0){origin(left+w*x,base,(top+h*y)/sky,unit*k,turn);}
    // Both meshes extend beneath the controls. The vertex shader lowers the banks.
    at(.5,.5);
    for(const layer of [1,2]){
      if(layer===2&&zone!==0&&zone!==3)break;
      part('ground',ground[zone],0,-layer*5/unit,0,w*1.5/unit,5/unit,h*1.5/sky/unit);
      material(layer,zone);
    }
    function plank(x,y,z,a,b,d,col=oak){
      box(col,x,y,z,a,b,d);
      box('#e69949',x,y+b*.83,z+d,.96*a,.12*b,.32);
    }
    function flower(x,y,z,k,col){
      for(let j=0;j<5;j++){
        const a=j*tau/5;
        ball(col,x+cos(a)*k,y+.6*k*sin(a),z+.83*k*sin(a),k*.84,k*.61,k*.84);
      }
      ball('#ffd431',x,y+.56*k,z+.61*k,k*.71);
    }
    function shrub(x,y,k=1,colors=leaf,bloom=false){
      at(x,y,k);
      for(let j=0;j<10;j++){
        const a=j*2.4,r=4+3*Math.sqrt(j);
        ball(colors[j<4?2:j<8?1:0],r*cos(a),14-j*1.3,r*sin(a),8+rnd()*3,7,9);
      }
      for(let j=0;j<7;j++){
        const a=j*2.4;
        ball(colors[j%2+1],cos(a)*15,7,sin(a)*16,3,9,3,cos(a),.85,sin(a));
      }
      if(bloom)for(let j=0;j<3;j++)flower(j*10-10,16+rnd()*4,8+rnd()*6,2.5,pick([cream,'#ff6f89','#ffdf49','#f43d67']));
    }
    function tree(x,y,k,colors=leaf,fruit=false){
      at(x,y,k,rnd()*.48-.24);
      ball('#456329',0,1,0,20,3,13);
      link(dark,[1,0,0],[-4,34,0],9);
      for(let j=0;j<6;j++){
        const a=tau*j/6;
        link(timber,[0,9,0],[cos(a)*17,1,sin(a)*13],3.6);
        link(timber,[-3,22,0],[cos(a)*27,45+rnd()*13,sin(a)*20],5);
      }
      for(let i=0;i<34;i++){
        const a=i*2.4,r=36*Math.sqrt(i/34),b=12+rnd()*9;
        const X=r*cos(a),Y=76-r*.67+rnd()*8,Z=r*sin(a);
        ball(colors[i<9?2:i<24?1:0],X,Y,Z,b,b*.88,b);
        for(let j=0;j<3;j++)ball(colors[i<16?2:1],X-5+rnd()*12,Y+b*.65,Z+rnd()*9,5,4,6);
        if(fruit&&Z>0&&i%3!==0){
          ball('#ea301d',X,Y-4,Z+b+3,6.3);
          ball('#fff1bd',X-1.9,Y-1.6,Z+b+8,1.4);
          ball('#8ebe1b',X+2,Y+2,Z+b+4,3.2,1.4,2,-.55,1,0);
        }
      }
    }
    function pine(x,y,k){
      at(x,y,k);
      post(timber,0,16,0,6,16,6);
      for(let j=0;j<4;j++){
        const r=29-5*j;
        cone('#1a5466',0,30+j*17,0,r,24,r);
        cone('#cee3fc',0,35+j*17,0,r*.93,22,r*.93);
      }
    }
    function fence(x1,y1,x2,y2,count){
      const dx=w*(x2-x1),dz=h*(y2-y1)/sky,len=Math.hypot(dx,dz)/unit;
      at(x1,y1,1,-Math.atan2(dz,dx));
      for(const y of [7,16])plank(len/2,y,0,len/2,2,1.4,'#e4ac66');
      for(let j=0;j<=count;j++){
        const x=j*len/count;
        box('#ffdf9e',x,11,1,2.8,11,2.6);
        cone('#fff1c5',x,24,1,4.1,2.4,4);
      }
    }
    function bridge(){
      const pier=zone===3,a=pier?.685:.759,b=pier?.962:1.017;
      const length=w*(b-a)/unit,r=h*.059/sky/unit;
      at(a,.525);
      const arch=x=>pier?3:2+sin(x*PI)*h*.014/unit;
      const n=Math.ceil(length/11);
      for(let i=0;i<n;i++){
        const u=(i+.5)/n,x=length*u;
        plank(x,arch(u)-1,0,length/n*.481,1.7,r,pick(['#c47a37','#e8a551','#d68a3a']));
        for(const j of [-1,1])post(dark,x,arch(u)+.8,r*j*.85,1,.32,1);
      }
      for(const j of [-1,1])for(let i=0;i<=4;i++){
        const x=i*length/4,z=r*j,high=arch(i/4);
        post(timber,x,high-3,z,3.5,14,3.5);
        post('#f7ce83',x,high+11,z,3.7,1,3.7);
        post(dark,x,high+6,z,3.7,1.4,3.7);
        if(i&&!pier)link(oak,[x-length/4,arch((i-1)/4)+8,z],[x,high+8,z],2.7);
      }
    }
    function lantern(x,y,z){
      post(dark,x,y+9,z,1,6,1);
      ball('#ff5625',x,y,z,6,8,6);
      ball('#ffb426',x,y,z+1,5.5,7,5.5);
      for(const s of [-1,1])post(gold,x,y+s*7,z,4,1,4);
      post('#e74a26',x,y-11,z,.86,4,.86);
    }
    function door(x,z,y=2,k=1){
      for(const [r,c,d] of [[16,dark,0],[14,cream,1],[12,'#1e6267',2]]){
        box(c,x,y+10*k,z+d,r*k,11*k,2);
        post(c,x,y+20*k,z+d,r*k,2,r*k,0,0,1);
      }
      for(let j=-2;j<=2;j++)box('#378b90',x+j*4.5*k,y+13*k,z+4.3,1.96*k,(j===0?17:14)*k,.5);
      ball(gold,x+7*k,y+11*k,z+6,2.1);
      for(let j=0;j<3;j++)box(j===2?'#ddad75':'#ffe1a3',x,y-j*.9,z+5+j*4,18+j*2,1.4,4);
    }
    function windowPane(x,y,z){
      for(const [r,c,d] of [[10,timber,0],[8.3,'#3f8994',1]])
        post(c,x,y,z+d,r,1.2,r,0,0,1);
      box(oak,x,y,z+2.6,1,9,1);box(oak,x,y,z+2.6,9,1,1);
      plank(x,y-10,z+3,12,2,3);
      for(let i=-1;i<=1;i++)flower(x+i*6,y-7,z+6,2,i?'#ff5b5b':'#ffe358');
    }
    // Each overlapping course follows the hip of the roof. The glazed
    // half-round tiles rise at the corners on the village shrine.
    function roof(y,w,d,tall,style,back=0){
      const shrine=style===4,barn=style===1;
      const colors=barn?['#455167','#576580','#6f7891']:snow?['#9ebbd6','#deeaf7','#c2dff2']:['#bd411c','#e85923','#f0792e','#cf4717'];
      const rows=7;
      for(let j=0;j<rows;j++){
        const u=j/rows,a=w*(1-u*(barn?.05:.67)),b=d*(1-u),v=y+tall*(u*.72+.28*u*u);
        const n=Math.ceil(a/4.4);
        box(j?colors[0]:dark,0,v-2,back,a,3,b);
        if(!j)box(oak,0,v-5,back,a-3,1.6,b);
        for(let i=-n;i<=n;i++){
          const x=i*a/n,curve=shrine?Math.pow(i/n,6)*11:1.25*Math.pow(i/n,4);
          const col=pick(colors);
          ball(col,x,v+curve,back+b,5.45,3.6,d/rows+2,0,1,.46);
          post(col,x,v+curve+1,back+b,2.3,5.2,2.3,0,.79,-1);
          ball(col,x,v+curve,back-b,5.45,3.6,d/rows+2,0,1,-.46);
          post(col,x,v+curve+1,back-b,2.3,5.2,2.3,0,.79,1);
          if(!j)ball(shrine?gold:'#ffac5c',x,v+curve-1,back+b+5,3.8,2.3,2.5);
        }
        if(!barn)for(const s of [-1,1])for(let i=-5;i<6;i++)
          ball(colors[1],s*a,v+1,back+i*b/6,6,3.3,6);
      }
      const ridge=w*(barn?.95:.37);
      post(timber,0,y+tall,back,4.2,ridge,4.2,1,0,0);
      for(const s of [-1,1])ball(gold,ridge*s,y+tall+2,back,4.2);
    }
    function cottage(x,y,k,style=0){
      at(x,y,k);
      const barn=style===1,shrine=style===4,w=shrine?84:56;
      box('#935334',0,3,-24,w+4,4,27);
      box(barn?'#a3341f':shrine?'#ac4b26':'#ffda8c',0,22,-24,w,18,24);
      for(const s of [-1,1]){
        box(timber,s*(w-2),22,1,3,21,3);
        if(!barn)windowPane(s*(shrine?49:36),21,1);
        if(shrine){
          post('#ac2316',s*27,22,9,4,22,4);
          lantern(s*71,29,14);
          box(gold,s*27,7,9,5,2,5);
        }
      }
      for(const sign of [-1,1]){
        box(timber,sign*(w-2),22,-47,3,21,3);
        box(timber,sign*24,21,-49,11,11,1);
        box('#478f94',sign*24,21,-50,9,9,1);
        box(oak,sign*24,21,-52,1,10,1);
        box(oak,sign*24,21,-52,10,1,1);
      }
      if(barn){
        for(let i=-7;i<=7;i++)box('#d65329',i*7,21,1,3.1,18,1);
        box(dark,0,19,3,28,19,1);
        for(const s of [-1,1]){
          const X=s*15;
          box('#b42d19',X,18,5,13,17,1);
          for(const j of [-1,1]){
            box(cream,X+j*13,18,7,1.6,18,1);
            box(cream,X,18+j*16,7,13,1.5,1);
            link(cream,[X-11,18+j*14,7],[X+11,18-j*14,7],1.7);
          }
        }
      }else door(0,2);
      if(!barn&&!shrine){
        box(timber,35,56,-18,8,20,8);
        for(let j=0;j<5;j++)box('#d77842',35,56+j*5,-18,9,2,9);
        box(cream,35,78,-18,11,3,11);
        box(timber,35,81,-18,7,1,7);
        for(let i=0;i<13;i++){
          const x=-53+i*2,y=45+sin(i*.53)*3;
          ball(leaf[i%3],x,y,10,3.9,4.5,4);
          if(i%3===1)flower(x,y,14,1.55,'#fff379');
        }
      }
      roof(43,w+13,30,24,style,-24);
      if(!barn&&!shrine){
        for(const sign of [-1,1]){
          post('#b74b22',sign*54,7,9,6,7,6);
          for(let j=-1;j<=1;j++)flower(sign*54+j*4,15+j*2,10,2.35,j?'#ff6869':'#ffe865');
        }
      }
    }
    function beacon(x,y,k){
      at(x,y,k);
      for(let j=0;j<5;j++)post(j%2?'#e3492c':'#fff2c9',0,6+j*12,0,22-j*2,6,22-j*2);
      post(dark,0,61,0,20,2,20);
      post('#ffdc64',0,70,0,12,8,12);
      for(let j=0;j<8;j++)post(timber,13*cos(j*PI/4),71,13*sin(j*PI/4),1,9,1);
      cone('#e34322',0,87,0,21,10,21);
      ball(gold,0,99,0,3);
      door(0,21,2,.6);
    }
    function palm(x,y,k){
      at(x,y,k);
      for(let j=0;j<11;j++)post(j%2?oak:timber,j*.94,j*5,0,6-j*.24,3,6-j*.24);
      for(let j=0;j<10;j++){
        const a=tau*j/10;
        for(let i=0;i<4;i++){
          const r=7+i*9;
          ball(leaf[(j+i)%3],11+r*cos(a),55+sin(i*.98)*9,r*sin(a),6-i*.72,11,4,cos(a),cos(i*.98),sin(a));
        }
      }
      for(let i=-1;i<=1;i++)ball('#9a5521',10+i*8,50,7,5.4);
    }
    function palace(){
      at(.5,.268,.88);
      for(let i=-2;i<=2;i++){
        const x=i*43,h=i===0?51:i%2?30:39,r=i===0?28:20;
        post(cream,x,h/2,0,r,h/2,r);
        for(const y of [4,h-4,h])post('#ce8834',x,y,0,r+2,2,r+2);
        ball(sea?'#fa839a':gold,x,h+5,0,r+2,r*.82,r+2);
        post(sea?'#da5f8e':'#db7817',x,h+6,0,r+2.5,1.65,r+2.5);
        for(let j=0;j<8;j++){
          const a=tau*j/8,dx=cos(a),dz=sin(a);
          post('#e9ae51',x+dx*r,14,dz*r,1.5,13,1.5);
          ball(cream,x+dx*(r+2),h+6,dz*(r+2),1.8);
        }
        ball(cream,x,h+r+9,0,2.6);
        cone('#fff09a',x,h+r,0,4,10,4);
        if(i)windowPane(x,17,r);
      }
      door(0,28);
    }
    function columns(x,y,k){
      at(x,y,k);
      for(let j=-2;j<=2;j++){
        const X=j*28;
        post('#fff3d0',X,22,0,6,22,6);
        for(let i=0;i<3;i++)box(i===1?gold:cream,X,3+i*2,0,10-i,1.5,10-i);
        box(cream,X,43,0,9,3,9);
      }
      box('#fff2c3',0,49,0,72,5,14);
      for(let j=0;j<8;j++)box(j%2?cream:'#f0bb75',0,55+j*2,0,72-j*9,1,14);
    }
    function undergrowth(x,y){
      at(x,y,.7+rnd()*.7);
      if(zone===2||night){
        post(cream,0,6,0,3,6,3);
        ball(night?'#925aff':'#ff495d',0,12,0,11,6,11);
        for(let i=0;i<6;i++)ball('#ffe5b5',7*cos(i),16,7*sin(i),1.8);
      }else if(sea){
        for(let i=-2;i<=2;i++){
          const c=i%2?'#fd6996':'#fb9f67';
          link(c,[0,0,0],[i*7,19-i*i*2,i],3);
          link(c,[i*4,9,0],[i*5+6,16,i],2);
        }
      }else{
        for(let i=0;i<5;i++)ball(snow?'#fffaff':'#79827d',i*6-14,2,i%2*5,4+rnd()*6,3+rnd()*5,7);
      }
    }
    function market(x,y,k,col){
      at(x,y,k);
      box(timber,0,10,0,35,10,14);
      for(const s of [-1,1])post(oak,s*33,23,0,2,23,2);
      for(let i=-4;i<=4;i++){
        const c=i%2?col:cream;
        box(c,i*9,44,0,4.55,2,25,0,1,.45);
        ball(c,i*9,32,22,4.65,6,2.6);
        ball(pick([gold,'#e83c26','#96bf3f']),i*7,21,7,4);
      }
    }
    function hearth(){
      at(.5,.282,1);
      box('#9c5128',0,37,-35,W/unit,76,10);
      for(let j=-9;j<=9;j++){
        box(j%2?'#b76a36':'#a2582d',j*34,41,-24,16.5,53,2);
        box('#e2974a',j*34+14,41,-21,1,53,1);
      }
      box(dark,0,27,0,46,27,9);
      for(let i=-4;i<=4;i++)for(let j=0;j<7;j++)if(Math.abs(i)>=3||j>=5)
        box(pick(['#bf6543','#a1482c','#da8d55']),i*11,j*8+4,10,5.2,3.7,8);
      plank(0,59,6,58,4,17);
      for(let j=-2;j<=2;j++){
        ball(j%2?gold:'#994424',j*17,69,6,7,8,6);
        post(cream,j*17,76,6,5,1,5);
      }
      for(let j=-3;j<=3;j++)cone(j%2?gold:'#f2631c',j*6,10,12,7,10+rnd()*13,7);
      for(let s of [-1,1]){
        at(.5+s*.316,.276,1);
        box('#55301f',0,23,0,44,27,5);
        for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)
          box('#83c9d8',i*26,11+j*23,5,11,10,2);
        plank(0,0,8,48,3,9);
        lantern(-s*52,30,7);
      }
    }
    if(zone===0||zone===3){
      bridge();
      for(let j=0;j<68;j++){
        const y=rnd()*H/h;
        if(Math.abs(y-.525)<.093||Math.abs(y-.36)<.064)continue;
        const x=(zone===0?(j%2?.983:.789):.719)+.012*sin(18*y);
        at(x,y,.46+rnd()*.49);
        ball(pick(['#827052','#baa078','#9c8f75']),0,0,0,10,7,9);
        if(j%4===0)shrub(x,y,.52,leaf,true);
        if(j%3===0){
          for(let i=-2;i<=2;i++){
            const len=5+rnd()*10;
            ball(i%2?'#63962a':'#a8c52c',i*3,7,0,1.8,len,1.6,i*.26,1,.25);
          }
        }
      }
    }
    if(zone===0){
      fence(.005,.216,.46,.145,11);
      tree(.156,.253,1.01,leaf,true);
      cottage(.60,.264,.989);
      for(const x of [.45,.735])shrub(x,.245,.92,leaf,true);
      for(let i=0;i<3;i++){
        at(.16+i*.23,.782);
        const a=.079*w/unit,b=.06*h/sky/unit;
        box('#693618',0,1,0,a,2,b);
        for(const sign of [-1,1]){
          plank(0,3,sign*b,a+2,3,2);
          box(oak,sign*a,3,0,2,3,b);
          for(const side of [-1,1])post(timber,sign*a,4,side*b,3,5,3);
        }
        for(let j=-2;j<=2;j++)ball('#96522a',0,3,j*b*.38,a,3,b*.25);
        for(let j=0;j<26;j++)ball('#be733f',(rnd()*2-1)*a,5,(rnd()*2-1)*b,1.6,.85,1);
      }
    }else if(zone===1){
      fence(-.03,.31,.32,.136,10);fence(.67,.136,1.03,.31,10);
      cottage(.5,.223,.811,1);
      at(.682,.17,.86);
      post('#f4b56a',0,28,0,20,28,20);
      ball('#cd4130',0,55,0,22,17,22);
      for(let j=0;j<4;j++)post(timber,0,j*15+5,0,20.5,1.2,20.5);
      for(let i=0;i<4;i++){
        at(i<2?.25+i*.046:.735+(i-2)*.052,.19+i%2*.022,.83);
        post('#efae28',0,12,0,14,15,14,0,0,1);
        for(const sign of [-1,1])post('#b56c14',0,12,sign*9,14.6,1.2,14.6,0,0,1);
        for(const r of [12,8,4])post(r===8?'#e39819':'#ffdc57',0,12,17-r*.13,r,1,r,0,0,1);
      }
    }else if(zone===2){
      tree(.076,.27,1.73);tree(.91,.268,1.64);
      for(let i=0;i<6;i++)undergrowth(.038+rnd()*.27,.165+rnd()*.116);
      at(.69,.248,.77);
      for(const s of [-1,1])post(timber,s*18,14,0,4,16,4);
      for(let j=0;j<6;j++)box('#c9813a',0,4+j*5,4,19,1,2);
      box('#ae5921',0,47,0,42,18,19);
      for(let j=-4;j<=4;j++)box(j%2?oak:'#de8e43',j*9,47,19,4.1,17,1);
      for(const i of [-1,1])lantern(i*33,47,24);
      plank(0,28,15,51,3,19);
      roof(67,50,25,24,0,0);windowPane(0,49,20);
    }else if(zone===3){
      beacon(.54,.208,.693);palm(.129,.196,1.26);palm(.64,.14,1);
    }else if(zone===4){
      cottage(.5,.255,.938,4);
      tree(.155,.195,1.25,pink);tree(.869,.188,1.2);
      fence(.74,.205,1.035,.32,9);
    }else if(night){
      tree(.63,.23,1.84,leaf);
      at(.185,.153);
      ball('#fff29f',0,17,0,25);
      for(let j=0;j<20;j++){
        at(.08+j*.043,.135+rnd()*.092,.5);
        ball(j%2?'#ace6f3':'#ffef85',0,9,0,2.4);
      }
      for(let j=0;j<7;j++){
        at(.33+j*.094,.16+.033*sin(j*3));
        link(gold,[0,3,0],[0,64,0],.9);
        for(let i=0;i<5;i++)cone('#fff480',6*sin(i*tau/5),4+6*cos(i*tau/5),0,4,6,4,sin(i*tau/5),cos(i*tau/5),0);
      }
    }else if(zone===6||sea||zone===10){
      palace();
      if(zone===10)for(const s of [-1,1]){
        market(.5+s*.264,.195,.9,'#a74186');market(.5+s*.434,.246,1.1,'#e95329');
      }
    }else if(zone===8){
      columns(.5,.189,1.13);
      for(const s of [-1,1])columns(.5+.39*s,.24,.68);
    }else if(zone===9)hearth();
    else if(snow){
      cottage(.558,.214,.89);
      for(let i=0;i<11;i++)pine(i<6?.065*i:.73+(i-6)*.069,.13+rnd()*.09,.64+rnd()*.7);
    }
    // A continuous canopy and low foreground frame, outside the walking lane.
    const clouds=zone===6||zone===8;
    if(zone!==9){
      for(let i=0;i<31;i++){
        const x=(i/30-.5)*W/w+.5;
        if(zone===0&&x>.784&&x<.979||zone===3&&x>.72)continue;
        if(sea){
          at(x,.065,.88+rnd());
          ball(pick(['#508e9d','#6a82b5','#38778e']),0,7,0,18,17,15);
          for(let j=-1;j<=1;j++){
            const a=rnd()*3+1;
            for(let i=0;i<5;i++){
              const X=j*8+3*sin(i+a);
              ball(j?'#1cb39b':'#85c963',X,10+i*8,14,3,7,1.8,.42*cos(i+a),1,0);
            }
          }
          if(i%3===0)undergrowth(x,.126);
        }else if(clouds||snow){
          at(x,.045,.86+rnd());ball(snow?'#95bbda':'#fef9f2',0,7,0,30,28,27);
        }else shrub(x,.05+rnd()*.076,1.18+rnd()*.92,zone===8?pink:leaf,i%3===0);
      }
    }
    for(let i=0;i<34&&zone!==9;i++){
      const y=rnd()*H/h,side=i%2;
      if(y>.38&&y<.68||side&&(zone===3||zone===0&&y<.91))continue;
      const x=side?1.038-rnd()*.063:rnd()*.066-.04;
      if(i%3===1||sea)undergrowth(x,y);
      else if(snow)pine(x,y,.63);
      else if(zone===3||zone===10)palm(x,y,.67);
      else shrub(x,y,.68+rnd()*.65,zone===8?pink:leaf,true);
    }
    if(zone===9)for(const s of [-1,1]){
      at(.5+s*.43,.297);
      post(timber,0,24,0,7,32,7);
      post(oak,0,4,0,9,5,9);
    }
    if(zone!==9)for(let i=0;i<28;i++){
      const x=rnd()*W/w-left/w,y=(H-top)/h-.018+rnd()*.074;
      if(zone===0&&x>.75||zone===3&&x>.68)continue;
      if(clouds||snow){
        at(x,y,.65+rnd());
        ball(snow?'#aed1e5':'#f2f6ff',0,4,0,20,15,21);
        ball('#f5fbff',12,10,7,11,11,10);
      }else if(sea)undergrowth(x,y);
      else shrub(x,y,.67+rnd()*.92,leaf,i%3===0);
    }
    if(zone===1||zone===0||zone===2||zone===4){
      if(zone===1){
        tree(.057,.246,1.2);tree(.954,.245,1.24);
        fence(.042,.915,.323,.993,8);fence(.662,.997,.979,.92,8);
      }
      for(let i=0;i<14;i++){
        const x=rnd()*(zone===0?.749:1);
        if(Math.abs(x-.54)<.206||zone===0&&x<.29)continue;
        const y=.1+rnd()*.13;
        shrub(x,y,.58,leaf,true);
      }
    }
    if(zone===7||zone===8||zone===6){
      for(let i=0;i<14;i++){
        const x=i%2?.77+rnd()*.23:rnd()*.23;
        if(sea)undergrowth(x,.142+rnd()*.086);
        else shrub(x,.163+rnd()*.068,.8,pink,true);
      }
    }
    if(zone===3){
      at(.418,.218,.455);
      box(cream,0,19,-15,39,19,20);door(0,4,2,.82);roof(39,46,23,23,0,-14);
    }
    if(zone===2||zone===0||zone===3||zone===4||zone===1){
      for(const side of [-1,1]){
        if(side===1&&(zone===3||zone===0))continue;
        for(const y of [.32,.74,.89]){
          if(zone===2)undergrowth(.5+side*.43,y);
          else shrub(.5+side*.46,y,.66,leaf,true);
        }
      }
    }
    if(zone<9||snow)for(let j=0;j<108;j++){
      const x=rnd(),y=.13+rnd()*.87;
      if(zone===0&&x>.77||zone===3&&x>.68||Math.abs(y-.53)<.065)continue;
      at(x,y,.54+.57*rnd());
      if(zone<=2||zone===6){
        if(j%4===1)flower(0,3,0,1.98,pick(['#fffdf1','#fff072','#ff9466']));
        else for(let i=-1;i<=1;i++)ball('#81ad30',i*2,2,0,.8,3,1,i*.58,1,0);
      }else ball(snow?'#eaffff':'#dfad73',0,.25,0,2.5,.7,1.6);
    }
  }
  return {build,material};
})();
