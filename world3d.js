'use strict';
// A single orthographic world, with instanced meshes and a depth buffer.
// Ground coordinates project onto the same hit targets as the illustrated map.
const World3D=(()=>{
  const {sin,cos,abs,sqrt,min,max,PI,hypot}=Math,TAU=PI*2;
  const sides=[-1,1],sky=.53,up=sqrt(1-sky*sky);
  const canvas=el('world3d'),map=el('map'),terrain=el('terrain');
  const vertex=`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 center;
    layout(location=3) in vec3 axisX;
    layout(location=4) in vec3 axisY;
    layout(location=5) in vec3 axisZ;
    layout(location=6) in vec3 color;
    uniform vec2 extent;
    uniform bool lightPass;
    uniform highp int style;
    out vec3 localPoint;
    out vec3 N;
    out vec3 albedo;
    out vec3 world;
    void main(){
      mat3 m=mat3(axisX,axisY,axisZ);
      world=center+m*position;
      vec3 view=vec3(0,.53,.84799764);
      vec2 screen=vec2(world.x,world.z*view.y-world.y*view.z);
      gl_Position=vec4((screen/extent*2.-1.)*vec2(1,-1),-dot(view,world)/4096.,1.);
      if(lightPass){
        vec2 ground=vec2(world.x+.6044*world.y,(world.z-.6154*world.y)*.53);
        gl_Position=vec4((ground/extent*2.-1.)*vec2(1,-1),-world.y/640.,1.);
      }
      N=m*(normal/vec3(dot(axisX,axisX),dot(axisY,axisY),dot(axisZ,axisZ)));
      localPoint=position;
      if(style==3){
        vec3 n=normalize(N);
        vec2 edge=vec2(n.x,n.y*view.z-n.z*view.y);
        float width=clamp(length(axisX)*.135,.38,1.55);
        gl_Position.xy+=edge*width*2./extent;
      }
      albedo=color;
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 N;
    in vec3 albedo;
    in vec3 localPoint;
    uniform highp int style;
    in vec3 world;
    out vec4 result;
    uniform vec4 field;
    uniform float river;
    uniform float time;
    uniform vec3 turf;
    uniform vec2 extent;
    uniform highp sampler2DShadow sun;
    float occlusion(vec3 p){
      vec2 uv=vec2(p.x+.6044*p.y,(p.z-.6154*p.y)*.53)/extent;
      uv.y=1.-uv.y;
      if(any(lessThan(uv,vec2(.001)))||any(greaterThan(uv,vec2(.999))))return 1.;
      float z=.5-(p.y+2.2)/1280.;
      vec2 d=.75/vec2(textureSize(sun,0));
      return .25*(texture(sun,vec3(uv+d,z))+texture(sun,vec3(uv-d,z))
        +texture(sun,vec3(uv+vec2(d.x,-d.y),z))+texture(sun,vec3(uv+vec2(-d.x,d.y),z)));
    }
    // Draw facial features in local coordinates so that the ink follows
    // the curvature of the head, including profile views and blinking.
    float spot(vec2 p,vec2 size){
      float d=length(p/size);
      float aa=max(.025,fwidth(d)*.65);
      return 1.-smoothstep(1.-aa,1.+aa,d);
    }
    vec3 portrait(vec3 surface){
      vec3 q=normalize(localPoint);
      if(q.z<.12)return surface;
      vec2 f=vec2(atan(q.x,q.z),asin(clamp(q.y,-1.,1.)))*24.;
      vec2 p=vec2(abs(f.x),f.y);
      vec3 ink=vec3(.18,.068,.085);
      vec3 skin=mix(surface,vec3(1.,.827,.654),.68);
      vec2 cheek=(p-vec2(16.,-.4))/vec2(5.6,3.);
      skin=mix(skin,vec3(1.,.395,.35),.66*exp(-dot(cheek,cheek)));
      skin=mix(skin,vec3(.81,.37,.22),.65*spot(p-vec2(15.,.4),vec2(.6,.62)));
      skin=mix(skin,vec3(1.,.93,.74),spot(p-vec2(18.,.1),vec2(1.4,.62)));
      vec2 e=p-vec2(10.4,6.);
      float blink=smoothstep(.02,.099,abs(mod(time+1.93,4.2)-.11));
      float arch=e.y-1.3+.08*e.x*e.x;
      vec3 open=mix(skin,ink,spot(e-vec2(0.,.55),vec2(5.55,7.2)));
      open=mix(open,vec3(1.,.985,.94),spot(e+vec2(0.,.48),vec2(5.1,6.4)));
      vec2 iris=e+vec2(.6,.05);
      vec3 brown=mix(vec3(.89,.425,.12),ink,smoothstep(-5.5,.9,iris.y));
      open=mix(open,brown,spot(iris,vec2(4.45,5.97)));
      open=mix(open,ink,spot(iris-vec2(.05,1.),vec2(3.55,4.45)));
      vec2 gleam=vec2(iris.x*sign(f.x),iris.y);
      open=mix(open,vec3(1.),spot(gleam-vec2(-1.6,2.85),vec2(1.75,1.94)));
      open=mix(open,vec3(1.,.936,.765),spot(gleam-vec2(1.75,-2.6),vec2(.92,1.1)));
      vec3 closed=mix(skin,ink,spot(vec2(e.x,arch),vec2(5.35,1.12)));
      skin=mix(closed,open,blink);
      skin=mix(skin,vec3(.76,.33,.21),.58*spot(p-vec2(0.,1.2),vec2(1.12,.74)));
      vec2 m=vec2(f.x,f.y+3.3-.038*f.x*f.x);
      float smile=spot(m,vec2(5.45,3.6));
      vec3 mouth=mix(ink,vec3(.97,.345,.32),spot(m+vec2(0.,2.6),vec2(3.7,1.65)));
      mouth=mix(mouth,vec3(1.,.98,.9),spot(m-vec2(0.,2.7),vec2(4.4,.68)));
      return mix(skin,mouth,smile);
    }
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.33,19.81)))*413.73);}
    void main(){
      if(style==3){result=vec4(.205,.089,.086,1.);return;}
      if(albedo.r<0.){
        vec2 p=(vec2(world.x,world.z*.53)-field.xy)/field.zw;
        float trail=abs(p.y-.535-.021*sin(p.x*7.));
        float edge=river+.012*sin(p.y*16.)+.008*sin(p.y*32.);
        float noise=hash(floor(p*vec2(145.,96.)));
        float variation=.035*sin(p.x*22.+sin(p.y*17.))+.02*sin(p.y*41.-p.x*8.)+.034*noise;
        vec3 grass=turf*(.92+variation+.14*p.y);
        float path=1.-smoothstep(.052,.064,trail+.008*noise);
        if(river>0.)grass=mix(grass,vec3(.99,.812,.475)*(.98+variation),path*.88);
        grass*=1.-.18*smoothstep(.62,.94,length((p-.5)*vec2(1.,1.34)));
        if(p.x>edge){
          float wave=sin(p.x*30.+sin(p.y*92.)+time*1.6)+sin(p.y*140.+time*1.7);
          vec3 water=mix(vec3(.12,.58,.72),vec3(.20,.80,.79),.48+.22*wave);
          water+=.23*smoothstep(1.74,1.99,wave);
          if(river>0.)water=mix(vec3(.92,1.,.87),water,smoothstep(.0,.016,p.x-edge));
          grass=water;
        }
        grass*=mix(vec3(.57,.71,.77),vec3(1.),occlusion(world));
        result=vec4(grass,1.);return;
      }
      vec3 n=normalize(N),light=normalize(vec3(-.55,.91,.56)),view=vec3(0,.53,.848);
      float d=dot(n,light);
      float rim=pow(1.-clamp(dot(n,view),0.,1.),3.);
      float shine=pow(max(0.,dot(n,normalize(light+view))),27.);
      if(style!=0){
        float band=.26*smoothstep(-.35,-.27,d)+.19*smoothstep(.42,.5,d);
        vec3 cel=albedo*(vec3(.62,.53,.55)+band);
        cel+=vec3(.12,.052,.021)*smoothstep(.8,.91,d);
        cel+=vec3(.24,.155,.065)*smoothstep(.66,.93,1.-dot(n,view))*max(n.y,0.);
        if(style==2)cel=portrait(cel);
        result=vec4(cel,1.);return;
      }
      vec3 base=albedo*(vec3(.59,.56,.63)+vec3(.48,.46,.39)*smoothstep(-.45,.85,d)+.08*n.y);
      base+=vec3(1.,.88,.66)*(.15*shine+.13*rim*max(0.,n.y));
      base*=mix(vec3(.74,.77,.85),vec3(1.),occlusion(world));
      result=vec4(base*(1.-.16*rim),1.);
    }`;
  const rgbCache=new Map();
  function rgb(hex){
    if(!rgbCache.has(hex)){
      const n=parseInt(hex.slice(1),16);
      rgbCache.set(hex,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255]);
    }
    return rgbCache.get(hex);
  }
  function geometry(kind){
    const v=[],idx=[];
    if(kind==='box'){
      for(let i=0;i<3;i++)for(const s of sides){
        const start=v.length/6,n=[0,0,0];n[i]=s;
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const p=[...n];p[(i+1)%3]=x;p[(i+2)%3]=s*y;v.push(...p,...n);
        }
        for(const k of [0,1,2,0,2,3])idx.push(start+k);
      }
    }else{
      const count=kind==='face'?48:kind==='ink'?28:kind==='ball'?16:kind==='detail'?8:12,rows=kind==='face'?32:kind==='ink'?18:kind==='ball'?10:kind==='detail'?6:2;
      for(let j=0;j<=rows;j++)for(let i=0;i<count;i++){
        const a=i*TAU/count,b=PI*(j/rows-.5);
        const x=cos(a),z=sin(a);
        if(kind!=='cone'){
          const p=[x*cos(b),sin(b),z*cos(b)];v.push(...p,...p);
        }else if(!j)v.push(0,-1,0,0,-1,0);
        else v.push(j===1?x:0,j===1?-1:1,j===1?z:0,x,.5,z);
        if(j){
          const a0=(j-1)*count+i,b0=(j-1)*count+(i+1)%count;
          idx.push(a0,a0+count,b0,b0,a0+count,b0+count);
        }
      }
    }
    return {v:new Float32Array(v),idx:new Uint16Array(idx)};
  }
  function renderer(target){
    const gl=target.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(!gl)throw Error('WebGL 2');
    function createProgram(frag){
      const prog=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,frag]]){
        const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(prog,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      return prog;
    }
    const prog=createProgram(fragment);
    const shadow=createProgram('#version 300 es\nprecision highp float; void main(){}');
    const light=gl.getUniformLocation(shadow,'lightPass');
    const lightExtent=gl.getUniformLocation(shadow,'extent');
    const size=target===canvas?1024:256;
    const texture=gl.createTexture(),depth=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
    for(const [par,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
       [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],
       [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]){
      gl.texParameteri(gl.TEXTURE_2D,par,value);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,depth);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow buffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    const loc=name=>gl.getUniformLocation(prog,name);
    const uniforms=Object.fromEntries(['extent','time','field','river','turf','style'].map(n=>[n,loc(n)]));
    const groups={};
    for(const kind of ['box','cone','ball','detail','ink','face']){
      const {v,idx}=geometry(kind);
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      function buffer(type,data,usage){
        const b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,data,usage);return b;
      }
      buffer(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
      buffer(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
      const attr=(i,stride,offset)=>{
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,stride,offset);
      };
      attr(0,24,0);attr(1,24,12);
      const data=new Float32Array(15*(kind==='face'?4:kind==='ink'?384:4096));
      const instance=buffer(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
      for(let i=0;i<5;i++){attr(i+2,60,i*12);gl.vertexAttribDivisor(i+2,1);}
      groups[kind]={data,instance,vao,indices:idx.length,size:0,style:kind==='face'?2:kind==='ink'?1:0};
    }
    function flush(w,h,field,t,river,turf){
      gl.bindFramebuffer(gl.FRAMEBUFFER,depth);
      gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow);gl.uniform1i(light,1);gl.uniform2f(lightExtent,w,h);
      for(const g of Object.values(groups)){
        if(!g.size)continue;
        gl.bindVertexArray(g.vao);gl.bindBuffer(gl.ARRAY_BUFFER,g.instance);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data,0,g.size);
        gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/15);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);
      gl.viewport(0,0,target.width,target.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniforms.extent,w,h);gl.uniform1f(uniforms.time,t);
      gl.uniform4fv(uniforms.field,field);gl.uniform1f(uniforms.river,river);gl.uniform3fv(uniforms.turf,rgb(turf));
      for(const g of Object.values(groups)){
        if(!g.size)continue;
        gl.bindVertexArray(g.vao);
        gl.uniform1i(uniforms.style,g.style);
        gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/15);
        if(g.style){
          gl.uniform1i(uniforms.style,3);
          gl.cullFace(gl.FRONT);
          gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/15);
          gl.cullFace(gl.BACK);
        }
        g.size=0;
      }
    }
    return {groups,flush};
  }
  let batch,ox,oy,oz,scale,c,s,inking=false;
  function origin(x,y,z,size=1,yaw=0){
    ox=x;oy=y;oz=z;scale=size;c=cos(yaw);s=sin(yaw);
  }
  // Each instance uses an orthogonal basis. A limb's local Y axis runs
  // between the two joints; the inverse scale in the shader keeps normals correct.
  function part(kind,col,x,y,z,w,h,d,ax=0,ay=1,az=0){
    // Small details use a simpler sphere, particularly the blades and flowers.
    if(inking&&kind==='ball')kind='ink';
    const g=batch[kind==='ball'&&max(w,h,d)*scale<6?'detail':kind],m=g.data;
    let i=g.size;
    const l=hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l;
    const q=hypot(ax,ay);
    const ux=q?ay/q:1,uy=q?-ax/q:0;
    const vx=az*uy,vy=-az*ux,vz=ux*ay-uy*ax;
    m[i++]=ox+scale*(c*x+s*z);m[i++]=oy+scale*y;m[i++]=oz+scale*(c*z-s*x);
    w*=scale;h*=scale;d*=scale;
    m[i++]=c*ux*w;m[i++]=uy*w;m[i++]=-s*ux*w;
    m[i++]=(c*ax+s*az)*h;m[i++]=ay*h;m[i++]=(c*az-s*ax)*h;
    m[i++]=(c*vx+s*vz)*d;m[i++]=vy*d;m[i++]=(c*vz-s*vx)*d;
    const color=typeof col==='string'?rgb(col):col;
    m[i++]=color[0];m[i++]=color[1];m[i++]=color[2];g.size=i;
  }
  const ball=(col,x,y,z,w,h=w,d=w,...axis)=>part('ball',col,x,y,z,w,h,d,...axis);
  const box=(col,x,y,z,w,h,d,...axis)=>part('box',col,x,y,z,w,h,d,...axis);
  const cone=(col,x,y,z,w,h,d=w,...axis)=>part('cone',col,x,y,z,w,h,d,...axis);
  function link(col,a,b,w){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const length=hypot(x,y,z);
    if(length<.001)return;
    ball(col,a[0]+x/2,a[1]+y/2,a[2]+z/2,w,length*.5+w*.65,w,x,y,z);
  }
  const espresso='#351d21',cream='#fff1cf',gold='#ffb32a',skin='#ffbe82',chestnut='#773823';
  function eye(x,y,z,size,blink){
    if(blink){ball(espresso,x,y,z,size,1,size*.55);return;}
    ball(espresso,x,y,z,size,size*1.36,size*.78);
    ball('#ffffff',x-.2*size,y+.65*size,z+.61*size,.39*size);
    ball('#bb6932',x+.12*size,y-.73*size,z+.56*size,.34*size);
  }
  function explorer(r,t){
    const {phase:p,power:v,run,seed}=r,king=r.key==='king';
    const swing=cos(p)*v,bounce=v*(2.3+3*run)*sin(p)**2;
    const lean=v*(4+run*7),sway=1.8*v*sin(p)+(r.bank||0)*v*5,hip=31+bounce;
    const chest=hip+14+sin(t*2.8+seed)*.7*(1-v);
    const blue=king?'#8148ae':'#ff638e',cuff='#ffb1b9',leather='#fff7e9';
    const air=max(0,run*abs(sin(p))-.75)*v*13;
    for(const i of sides){
      const q=p+(i<0?PI:0);
      const reach=cos(q)*v*(13+run*7);
      const lift=max(0,-sin(q))*v*(8+run*9)+air;
      const heel=[i*8.6,6+lift,reach];
      const knee=[i*9,hip-12+lift*.53,reach*.46+4+lift*.66];
      link('#117780',[i*8+sway,hip+3,0],knee,6.1);
      link(leather,knee,heel,4.9);
      ball('#ffe9ce',...knee,5.8,3.1,5.8);
      const toe=reach+3;
      ball('#57263e',i*8.6,3+lift,toe,7.7,3,10.4);
      ball('#d93260',i*8.6,6+lift,toe,7.5,5.8,10.5);
      ball('#ff81a1',i*8.6,9.6+lift,toe+3,5,1.2,4.1);
      ball('#fff4d4',i*8.6,10.5+lift,toe+4,4.4,1,1);
    }
    cone('#158c98',sway,hip+9,0,22,16,18);
    ball('#085164',sway,hip-5,0,22,2.6,18);
    for(let j=0;j<12;j++){
      const b=j*TAU/12;
      ball(j%2?'#179699':'#26b9b2',sway+16*sin(b),hip+1+sin(p+b)*v,13*cos(b),4.5,7,3.1,-.38*sin(b),1,-.38*cos(b));
    }
    ball(blue,sway,chest,lean*.6,15,14,12,0,1,lean*.025);
    ball(blue,sway,chest-6,lean*.6+7,13,10,7);
    ball('#6b3426',sway,chest,lean*.45-12,16,16,8);
    ball('#bd6b2f',sway,chest+2,lean*.45-15,15,14,7);
    ball('#ef9941',sway,chest+5,lean*.45-19,14,7,4);
    ball('#63321f',sway,chest-2,lean*.45-22,4.1,7,2);
    ball(gold,sway,chest+1,lean*.45-24,3.4,3.4,1.5);
    for(const i of sides){
      const x=i*9+sway;
      link('#b34349',[x,chest+11,lean+5],[x,chest-5,lean*.6+11],1.65);
      ball(gold,x,chest-4,lean*.6+13,2.2);
      const stride=-swing*i,shoulder=[sway+i*15,chest+6,lean+stride*2];
      const elbow=[sway+i*20,chest-5+abs(stride)*4,lean+stride*12-4];
      const hand=[sway+i*(20-abs(stride)*4),chest-13+v*(4+run*7)+stride*7,lean+stride*17+4];
      link(blue,shoulder,elbow,6.5);link(skin,elbow,hand,4.3);ball(cream,...elbow,6.25,4.5,6.25);
      ball(skin,...hand,5.8,6,5.8);ball(skin,hand[0]-i*4,hand[1]+2,hand[2]+2,2.6);
    }
    const neck=chest+11;
    for(const i of sides){
      ball(cream,sway+i*7,neck-6,lean+10,8,5,5,i*.3,1,0);
    }
    ball('#ffc74b',sway,chest-7,lean*.6+14,5.7,4.8,1.4);
    ball('#2393ad',sway,chest-7,lean*.6+15,3.8,3.1,1.2);
    ball('#fff1a2',sway,chest-6,lean*.6+16,1.45,2.3,.65,.52,1,0);

    const x=sway*1.24,y=neck+20,z=lean+2;
    const hair='#2c233a',locks='#40314d';
    const swingTail=sin(p*2-.72)*v*5+sin(t*2.4)*1.5;
    if(!king){
      const knot=[x+19,y+19,z-17];
      const curl=[x+40+3*sin(p)*v,y+10+swingTail,z-22-6*v];
      const tip=[x+39+5*cos(p)*v,y-12+swingTail,z-25-13*v];
      ball('#ef4477',...knot,9);
      link(hair,knot,curl,11.2);
      link(locks,curl,tip,9.6);
      link(hair,tip,[tip[0]-8,tip[1]-6,tip[2]-4],5.4);
      ball('#8873a0',curl[0]+4,curl[1]+2,curl[2]+8,1.8,4,1.3,.5,1,0);
    }
    ball(hair,x,y+4,z-4,29,27,26);
    part('face','#ffbf8c',x,y,z+4,25.5,22.8,23);
    ball(locks,x,y+17,z+2,26,14,23);
    for(const i of sides){
      ball('#ffb173',x+i*22,y,z+1,5,6,4.6);
      ball('#ff9774',x+i*24,y+.8,z+4,3.7,4,3);

      ball(hair,x+i*23,y+7,z+13,5.4,14,6,i*.22,1,-.2);
    }

    for(let j=-3;j<=3;j++){
      const b=j*.42;
      const offset=2.6*cos(b*2.2+.7);
      ball(j%2?locks:hair,x+sin(b)*22,y+18+offset,z+cos(b)*20,7.8,10,6.8,-.68,1,-.31);
      ball('#897ba1',x+sin(b)*22,y+19+offset,z+cos(b)*20+6.5,2.45,.8,.84,.22,1,0);
      ball(hair,x+sin(b)*21,y-4,z-cos(b)*17,7,10,7,-.3,1,.28);
    }
    if(king){
      ball(gold,x,y+20,z,26,7,26);
      for(let j=0;j<8;j++){
        const b=j*PI/4;
        cone(gold,x+sin(b)*20,y+26,z+cos(b)*20,6,9);
        ball('#cf1741',x+sin(b)*20,y+35,z+cos(b)*20,3);
      }
    }else{
      // A flower clip fastens the fringe opposite the high side ponytail.
      for(let j=0;j<5;j++){
        const b=j*TAU/5;
        ball('#fff6cd',x-20+5*cos(b),y+18+5*sin(b),z+19+2*cos(b),4.4,4.8,3.4);
      }
      ball('#ffae18',x-20,y+18,z+22,4.4);
      ball('#fff499',x-21,y+20,z+25,1.5);
      link('#ff729d',[x-26,y+10,z+14],[x-19,y+7,z+18],1.35);
      ball(hair,x+4,y+28,z-4,10,5,9,-.4,1,0);
    }
  }
  function animal(r,t,color){
    const {phase:p,power:v,run,key:k,seed}=r;
    const is=list=>list.split(' ').includes(k);
    const winged=is('bird owl eagle parrot duck chicken swan'),bug=is('butterfly bee');
    const swimmer=is('fish whale dolphin shrimp shark seal');
    const jumper=is('rabbit frog kangaroo'),flying=bug||is('bird parrot owl eagle swan');
    const wag=sin(t*5+seed),flap=sin(t*(bug?16:7)+p*.55+seed);
    const bounce=jumper?max(0,-sin(p))*v*17:flying?12+5*flap:swimmer?8+4*wag:sin(p)**2*v*5;
    const y=32+bounce+sin(t*2.7+seed)*(1-v)*.95;
    const patch=k==='panda'?espresso:color;
    const blink=(t+seed)%4.2<.14;
    if(k==='starfish'){
      for(let j=0;j<5;j++){
        const a=j*TAU/5;
        cone(color,22*sin(a),y+17+22*cos(a),0,13,22,10,sin(a),cos(a),0);
        ball(cream,25*sin(a),y+17+25*cos(a),8,2);
      }
      ball(color,0,y+17,0,23,22,14);
      for(const i of sides)eye(i*8,y+20,13,3,blink);
      return;
    }
    const multi=is('crab octopus');
    for(const i of sides){
      if(multi){
        for(let j=0;j<4;j++){
          const xx=24+j*4,zz=j*11-15,sy=sin(t*3+p+j+i);
          link(color,[i*12,y-6,zz*.7],[i*xx,12+sy*6,zz],5);
          link(color,[i*xx,12+sy*6,zz],[i*(xx+5),6+sy*5,zz+5],4);
        }
        if(k==='crab'){
          link(color,[i*15,y,10],[i*37,y+15+wag*6,22],5);
          ball(color,i*37,y+16+wag*6,22,11,12,10);
          cone(color,i*42,y+26+wag*6,22,6,9);
        }
      }else if(winged||bug){
        const span=flying?29:19;
        if(bug){
          for(const b of sides)ball(k==='bee'?'#defaff':'#b385ff',i*span,y+14+flap*11,b*11,21,5,14,-i*flap*.9,1,0);
        }else{
          for(let j=0;j<4;j++){
            const h=y+5+flap*(flying?24:4);
            const end=[i*(span+12-j*2),h+4-j*2,-20+j*8];
            link(k==='parrot'&&j<2?'#278bc6':color,[i*11,y+6,2],end,5.5);
          }
        }
      }else if(swimmer){
        ball(color,i*20,y-6+flap*3,-3,8,5,16,i*.4,1,.3);
        ball(color,9*wag+i*9,y,-31,13,4,9,i*.32,1,0);
      }else{
        for(const pair of sides){
          const q=p+(jumper?pair*.58:pair*i<0?PI:0);
          const lift=max(0,-sin(q))*v*(9+run*6);
          const x=i*11,z=pair*14,stride=cos(q)*v*(12+run*6);
          const foot=[x,6+lift+bounce*.7,z+stride];
          const joint=[x,y-12+lift*.5,z+stride*.5+pair*(3+lift*.34)];
          link(patch,[x,y,z],joint,jumper&&pair<0?11:7.5);
          link(patch,joint,foot,5.8);
          ball(is('cow horse goat sheep donkey deer')?espresso:patch,x,foot[1],foot[2]+2,7,5.5,8);
        }
      }
    }
    if(winged&&!flying){
      for(const i of sides){
        const q=i<0?p:p+PI;
        const foot=[i*9,5+max(0,-sin(q))*v*11,cos(q)*v*13];
        link(gold,[i*8,y,0],foot,3);ball(gold,foot[0],foot[1],foot[2]+3,7,4,10);
      }
    }
    ball(color,0,y,0,20,19,swimmer?30:24);
    ball(cream,0,y-5,7,16,15,18);
    if(!multi&&!swimmer&&!bug&&!is('turtle frog')){
      const tip=[11*wag,y+19+flap*5,-32];
      if(is('rabbit sheep panda bear'))ball(cream,0,y+5,-23,9);
      else if(winged)link(color,[0,y,-12],[0,y+10,-32],9);
      else{
        const size=is('fox wolf squirrel')?10:4;
        link(color,[0,y,-16],[5*wag,y+4,-28],size);
        link(color,[5*wag,y+4,-28],tip,size);
        ball(k==='horse'?chestnut:cream,...tip,size*1.1);
      }
    }
    if(k==='cow'||k==='bee')for(const i of sides)ball(espresso,i*14,y+9,-5,7,10,9);
    if(k==='turtle')ball('#387747',0,y+10,-6,23,17,23);
    if(k==='sheep')for(let j=0;j<9;j++)ball(cream,16*sin(j*TAU/9),y+9,17*cos(j*TAU/9),10);
    const h=y+(winged?21:swimmer?5:multi?7:23)+sin(p*2)*v*1.5;
    const z=winged?10:multi?5:18;
    const fur=k==='eagle'?'#fff7e4':color;
    ball(fur,0,h,z,24,22,22);
    for(const i of sides){
      if(!winged&&!swimmer&&!bug&&!multi&&!is('turtle frog')){
        if(is('rabbit kangaroo donkey')){
          const axis=[i*.34,1,-.12-.33*v];
          ball(color,i*12,h+22,z-4,7,17,6,...axis);
          ball('#ffa3a6',i*12,h+22,z,4,14,3,...axis);
        }else if(k==='dog')ball('#97532d',i*21,h+3,z,9,16,9,i*.14,1,wag*.2);
        else if(k==='elephant')ball(color,i*22,h+1,z-4,16,18,7);
        else if(is('mouse monkey panda pig bear')){
          ball(patch,i*18,h+16,z,10);
          ball('#ee978d',i*18,h+16,z+5,6);
        }else{
          cone(color,i*16,h+18,z,9,12,8,i*.3,1,-.1);
          cone('#f58e89',i*16,h+18,z+4,5,8,5,i*.3,1,-.1);
        }
        if(is('cow goat deer')){
          link(cream,[i*14,h+15,z-3],[i*21,h+30,z-6],3);
          if(k==='deer')link(cream,[i*18,h+21,z-4],[i*11,h+28,z-5],2.5);
        }
      }
      if(is('panda owl monkey frog')||k==='dog'&&i<0)
        ball(k==='panda'?espresso:k==='dog'?chestnut:cream,i*10,h+5,z+17,10,11,6);
      eye(i*10,h+5,z+21.5,4.3,blink);
      ball('#fe9483',i*15,h-1,z+16.7,4,2,2);
      if(bug||k==='shrimp')link(espresso,[i*6,h+17,z],[i*13,h+29,z-2],1.6);
    }
    if(k==='cow'){
      ball(espresso,-11,h+12,z+11,11,12,9);
      ball(espresso,11,h+15,z+2,10,8,10);
    }
    if(k==='sheep')for(let j=-2;j<=2;j++)ball(cream,j*8,h+18-j*j,z+8,8);
    if(k==='horse'||k==='donkey'){
      for(let j=0;j<6;j++)ball(chestnut,0,h+20-j*2,z+10-j*6,7,8,8);
    }
    if(k==='goat')cone(cream,0,h-16,z+16,8,12,8,0,-1,.25);
    if(k==='chicken')for(let j=-1;j<=1;j++)ball('#ea3d22',0,h+21,z+j*6,4,7,5);
    if(k==='hedgehog')for(let j=-2;j<=2;j++)cone(chestnut,j*8,h+17-j*j,z-4,7,11,7,j*.35,1,-.4);
    if(k==='tiger'||k==='cat')for(let j=-1;j<=1;j++)ball(chestnut,j*7,h+17,z+12,2.2,6,3,0,1,-.8);
    if(k==='shark'||k==='dolphin')cone(color,0,y+20,-11,6,12,12,0,1,-.43);
    if(k==='whale')for(const i of sides)ball('#8cefff',i*6,h+28,z,3,10,4,i*.6,1,0);
    if(winged)ball('#ff9920',0,h-2,z+22,k==='duck'?12:7,5,10);
    else if(k==='elephant')link(color,[0,h,z+19],[wag*6,h-20,z+28],6);
    else if(is('pig cow donkey horse')){
      ball('#f59b88',0,h-4,z+20,13,9,8);
      for(const i of sides)ball(chestnut,i*5,h-2,z+27,2,3,2);
    }else if(!multi&&!bug&&!is('turtle frog fish shark whale shrimp')){
      ball(cream,0,h-4,z+20,11,8,7);
      ball(espresso,0,h-1,z+26,4.5,3.4,3);
    }else ball(espresso,0,h-3,z+21,4,1.6,2);
  }
  // Place interactive props at the sprite's visual centre. The accessible
  // button and its label stay in the DOM for both modes.
  const shapes=new Set(['basket','water','seed','seedling','fishing','treasure','boat','flower']);
  function prop(key,time){
    if(key==='basket'||key==='water'){
      for(let j=0;j<14;j++){
        const a=j*TAU/14;
        link('#b8662f',[24*sin(a),4,24*cos(a)],[31*sin(a),42,31*cos(a)],6.1);
      }
      for(let j=0;j<3;j++){
        const rad=30+j*3.3;
        ball(j===2?'#f7b965':'#7c441f',0,7+j*17,0,rad,5,rad);
      }
      ball('#56331e',0,43,0,31,3,31);
      if(key==='water'){
        ball('#41ccea',0,45,0,29,3,29);
        ball('#ebffff',8,48,-8,11+sin(time*2)*3,1,2);
      }else{
        for(let j=0;j<6;j++){
          const a=j*TAU/6,x=20*sin(a),z=20*cos(a);
          ball(j%3?'#f02c19':'#ffb51c',x,48,z,12);
          ball('#74aa23',x+3,60,z,6,3,3,.35,1,.35);
        }
        ball('#e32f13',0,60,0,15);ball('#77cb34',6,74,0,9,4,5,-.6,1,0);
      }
      for(let j=0;j<12;j++){
        const a=PI*j/12,b=PI*(j+1)/12;
        link('#784326',[33*cos(a),42+32*sin(a),-5],[33*cos(b),42+32*sin(b),-5],2.5);
      }
    }else if(key==='seed'||key==='seedling'||key==='flower'){
      ball('#874b27',0,6,0,27,7,19);
      const tilt=sin(time*2)*3;
      link('#48932b',[0,8,0],[tilt,56,0],3.5);
      for(const i of sides)ball('#7dce21',i*14+tilt,37+i*6,0,21,8,10,-i*.7,1,0);
      if(key==='flower'){
        for(let j=0;j<7;j++){
          const a=j*TAU/7;
          ball('#ff6380',tilt+16*sin(a),60+16*cos(a),-4*cos(a),10);
        }
        ball(gold,tilt,61,6,12);
      }
    }else if(key==='treasure'){
      box('#8e411e',0,24,0,35,23,25);
      box('#ffb22c',0,45,0,37,4,27);
      for(const i of sides)box('#ffc045',i*24,24,0,4,24,26);
      box('#ffe75d',0,32,27,7,9,3);
      ball('#fff18a',0,48,0,34,12,22);
      box('#91432a',0,64,-28,35,21,6,0,1,-.35);
      for(let j=-2;j<=2;j++)ball(j%2?'#00c3bd':'#ffd620',j*11,55,4+sin(j)*8,8);
    }else if(key==='boat'){
      ball('#aa5726',0,12,0,42,13,18);
      box('#ffcf62',0,17,0,40,3,18);
      link(chestnut,[0,16,0],[0,83,0],2.5);
      cone(cream,-12,51,0,20,29,7,.36,1,0);
      cone('#ec5129',12,46,0,15,23,6,-.38,1,0);
    }else if(key==='fishing'){
      link('#955627',[-34,6,0],[20,78,0],4);
      link(gold,[-34,6,0],[-20,26,0],6);
      link('#ffeeca',[20,78,0],[26,26+sin(time*3)*4,0],1.3);
      ball('#fa4129',26,24+sin(time*3)*4,0,9,12,9);
      ball(cream,26,24+sin(time*3)*4,0,10,4,10);
      ball('#50698b',-12,25,0,9);
    }
  }
  const meadows=['#a6d64f','#96d762','#6bbc62','#ffdc91','#c8da75','#b2dcbd','#addef3','#42c5c2','#f0b850','#cda1d6','#e99364','#9abcdd'];
  function grove(zone,field,w,h,t){
    const [left,top,width,height]=field;
    const unit=min(width/510,height/320);
    function at(x,y,size=1,angle=0){
      origin(left+width*x,0,(top+height*y)/sky,unit*size,angle);
    }
    const ocean=zone===7,beach=zone===3,cloud=zone===6;
    const river=zone===0 ? .795 : beach ? .715 : ocean ? -1 : 2;
    origin(w/2,-2,h/2/sky);
    box([-1,0,0],0,0,0,w,2,h/sky);
    let seed=2012+zone;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const leaves=zone===9?['#c470b4','#fc97c2','#ffb5d4']:zone===10||zone===8?
      ['#cc5e20','#ff9421','#ffd84c']:['#258556','#54b636','#9bd73a'];
    const shadow=(x,z,rx,rz)=>ball(ocean?'#26868b':beach?'#dfa863':'#699834',x,.15,z,rx,.45,rz);
    function tree(x,y,size,pine=false){
      at(x,y,size);
      shadow(2,0,17,11);
      if(ocean){
        for(const i of [-2,-1,0,1,2])link(i%2?'#fd8f8d':'#ff6773',[0,0,0],[i*11,42-i*i*4,0],6);return;
      }
      if(cloud){
        for(let j=-2;j<=2;j++)ball('#fffdf8',j*16,24-j*j*3,0,22,23,26);return;
      }
      cone('#94522e',0,20,0,9,23);
      if(pine){
        for(let j=0;j<3;j++)cone(leaves[j],0,44+j*18,0,31-j*6,26);
      }else{
        for(const i of sides)link('#90502d',[0,15,0],[i*14,42,0],5);
        ball(leaves[0],0,43,-3,36,32,31);
        ball(leaves[1],-16,51,6,24,24,25);
        ball(leaves[1],16,48,10,22,21,22);
        ball(leaves[2],-4,66,0,27,24,27);
        if(zone===0)for(let j=-2;j<=2;j++)ball('#f5481e',j*12,48+cos(j*4)*11,29-abs(j)*4,5);
      }
    }
    function house(x,y,barn){
      at(x,y,barn ? .80 : .91,-.19);
      shadow(3,0,55,43);
      box(barn?'#c44228':'#ffdf98',0,31,0,46,31,32);
      for(const i of sides){
        box(cream,i*42,30,33,3,30,3);
        box('#994125',i*29,32,33,10,13,2);
        box('#70cee1',i*29,32,36,8,10,1);
        box(cream,i*29,32,38,1,10,1);box(cream,i*29,32,38,8,1,1);
        box('#99502a',i*29,19,37,13,2.4,4);
        for(let j=-1;j<=1;j++)ball(j?'#ec5c38':'#fff1a0',i*29+j*7,22,40,4);
      }
      box('#713820',0,21,33,15,22,4);
      box(barn?'#a63824':'#277477',0,20,38,12,20,1.5);
      if(barn)for(const i of sides)box(cream,0,20,40,1.6,22,1,i*.55,1,0);
      ball(gold,8,19,41,2.3);
      box('#8f3a1c',0,61,0,55,4,42);
      for(let j=0;j<8;j++){
        const color=(j%2?'#e65a21':'#f67928');
        box(color,0,66+j*4,0,55-j*5,3,43-j*4);
      }
      box('#a44327',25,84,-9,7,20,7);box('#ffb66c',25,104,-9,9,3,9);
      for(let j=0;j<3;j++)ball('#fff8e2',25+j*5,116+j*12+sin(t+j)*2,-9,5+j*2);
    }
    for(let j=0;j<23;j++){
      const x=j/19-.08;
      if(x<river||ocean)tree(x,.05+rand()*.1,.76+rand()*.67,j%3===1);
    }
    for(const i of sides)for(let j=0;j<7;j++){
      const x=i<0?-left/width-.016:1+left/width+.016;
      if(x<river||ocean)tree(x,.16+j*.14,.44+rand()*.38,j%2===0);
    }
    if(zone<3){
      for(let j=0;j<14;j++){
        const x=j*.073;
        if(x>river-.05)break;
        at(x,.235,.95);
        box('#ffdd94',0,12,0,3.4,13,3);
        box('#dc9149',15,15,0,17,3,2);
        box('#e9a962',15,7,0,17,2,2);
      }
      if(zone!==2)house(zone===0?.585:.50,.23,zone===1);
      if(zone===0)tree(.184,.285,1.12);
    }
    if(zone===0){
      for(let j=0;j<3;j++){
        at(.16+.23*j,.827);
        box('#995329',0,1,0,41,3,30);
        for(let n=-2;n<=2;n++)ball('#bc7439',n*16,4,0,9,4,30);
      }
    }
    if(zone===0||beach){
      const mid=(river+.99)/2;
      for(let j=0;j<11;j++){
        at(river-.05+j*.031,.535);
        box(j%2?'#db954c':'#f3b863',0,3,0,width*.0149/unit,3,height*.051/sky/unit);
      }
      for(const j of sides){
        at(mid,.535+j*.048);
        box('#965324',0,16,0,(.99-river)*.52*width/unit,2.1,2.2);
      }
      for(const i of sides)for(const j of sides){
        at(mid+i*(.99-river)*.52,.535+j*.048);
        box(chestnut,0,10,0,4,13,4);box(gold,0,23,0,4.5,2,4.5);
      }
      if(beach){
        at(.54,.26);
        ball('#d2a269',0,2,0,32,5,24);
        for(let j=0;j<5;j++)box(j%2?'#ee4e39':cream,0,10+16*j,0,17-j,8,17-j);
        box('#448897',0,89,0,13,10,13);cone('#dd3423',0,105,0,24,13);
      }
    }
    for(let j=0;j<170;j++){
      const x=rand()*1.36-.18,y=.13+rand()*1.19;
      if(zone===0&&y>.765&&y<.91&&x>0&&x<.73)continue;
      if(abs(y-.53)<.09||x>river&&!ocean)continue;
      at(x,y,.45+rand()*.65);
      if(ocean||j%5===0)ball(ocean?'#51a0a6':'#b3b4a0',0,1,0,7,5,6);
      else{
        for(const i of sides)cone(beach?'#c6af4e':leaves[1],i*2,3,0,2,4,2,i*.5,1,0);
        if(j%3===0){
          for(let m=0;m<5;m++)ball(j%2?'#fff5e4':'#ff9078',3*cos(m*TAU/5),7,3*sin(m*TAU/5),2.7);
          ball('#ffb428',0,8,0,2.6);
        }
      }
    }
    return river;
  }
  let device,mini,enabled=false,failed=false,watch,previous;
  const options=el('graphics'),status=el('graphicsStatus');
  function unavailable(){
    failed=true;enabled=false;
    map.classList.remove('depth');
    options.querySelector('[value="3d"]').disabled=true;
    status.textContent='Thiết bị không chạy được WebGL 2. Game đã chuyển sang 2D.';
    status.hidden=false;
    buttons();if(previous)previous();
  }
  function buttons(){
    for(const b of options.children)b.setAttribute('aria-pressed',String(b.value===(enabled?'3d':'2d')));
  }
  function select(mode){
    if(mode==='3d'&&!failed){
      try{device??=renderer(canvas);enabled=true;}
      catch(e){console.warn(e.message);unavailable();return;}
    }else enabled=false;
    map.classList.toggle('depth',enabled);
    buttons();if(previous)previous();
  }
  function init(redraw){
    previous=redraw;
    for(const b of options.children)b.onclick=()=>{
      select(b.value);
      if(!failed){
        save('graphics',b.value);
        const url=new URL(location.href);
        if(url.searchParams.has('view')){
          url.searchParams.delete('view');
          try{history.replaceState(history.state,'',url);}catch{}
        }
      }
    };
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
    const requested=new URLSearchParams(location.search).get('view');
    select(requested==='2d'||requested==='3d'?requested:read('graphics','3d'));
    if(typeof ResizeObserver!=='undefined'){
      watch=new ResizeObserver(()=>{if(enabled)redraw();});
      watch.observe(terrain);
    }else window.addEventListener('resize',redraw);
  }
  function model(r,t,palette){
    if(r.key==='hero'||r.key==='king'){
      inking=true;
      try{explorer(r,t);}finally{inking=false;}
    }
    else animal(r,t,palette[r.key]);
  }
  function draw(actors,t,palette){
    if(!enabled)return;
    try{
      const catchActor=Array.from(actors).find(r=>r.chase&&r.item.isConnected);
      if(catchActor&&el('card').open){
        if(!mini){
          const tile=document.createElement('canvas');tile.width=tile.height=160;
          mini={tile,device:renderer(tile)};
        }
        batch=mini.device.groups;
        origin(80,0,140/sky,1.18,catchActor.angle);
        model(catchActor,t,palette);
        mini.device.flush(160,160,[0,0,160,160],t,2,'#ffffff');
        const ctx=catchActor.ctx;
        ctx.resetTransform();ctx.clearRect(0,0,160,160);ctx.drawImage(mini.tile,0,0);return;
      }
      const view=canvas.getBoundingClientRect(),rect=terrain.getBoundingClientRect();
      const w=view.width,h=view.height;
      if(!w||!h)return;
      const density=min(max(devicePixelRatio||1,1.6),3,1800/max(w,h));
      const width=Math.round(w*density),height=Math.round(h*density);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      batch=device.groups;
      const field=[rect.x-view.x,rect.y-view.y,rect.width,rect.height];
      const zone=Number(map.dataset.zone)||0;
      const river=grove(zone,field,w,h,t);
      for(const item of map.querySelectorAll('.thing:not(.cleared) .meshProp')){
        const b=item.getBoundingClientRect();
        if(!b.width)continue;
        origin(b.x-view.x+b.width*.5,5,(b.y-view.y+b.height*.90)/sky,b.width/94,-.2);
        prop(item.dataset.mesh,t);
      }
      for(const r of actors){
        if(!r.item.isConnected||r.chase||r.item.parentNode.classList.contains('cleared'))continue;
        const b=r.ctx.canvas.getBoundingClientRect();
        if(!b.width)continue;
        const x=b.x-view.x+b.width/2,z=(b.y-view.y+b.height*.89)/sky;
        const size=b.width/(r.main?102:95);
        origin(x,.65,z,size);
        ball(zone===7?'#297f97':zone===3?'#d1a574':'#618435',1,0,0,22,.65,14);
        origin(x,1,z,size,r.angle);
        model(r,t,palette);
      }
      device.flush(w,h,field,t,river,meadows[zone]||meadows[0]);
    }catch(e){console.warn(e.message);unavailable();}
  }
  return {init,draw,hasProp:key=>shapes.has(key),get active(){return enabled;}};
})();
