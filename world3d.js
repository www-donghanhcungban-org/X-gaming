'use strict';
// A single orthographic world, with instanced meshes and a depth buffer.
// Ground coordinates project onto the same hit targets as the illustrated map.
const World3D=(()=>{
  const {sin,cos,abs,sqrt,min,max,PI,hypot}=Math,TAU=PI*2;
  const sides=[-1,1],sky=.53,up=sqrt(1-sky*sky);
  const canvas=el('world3d'),map=el('map'),terrain=el('terrain');
  const camera=islandCamera(map,terrain,sky,()=>previous?.());
  const vertex=`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 center;
    layout(location=3) in vec3 axisX;
    layout(location=4) in vec3 axisY;
    layout(location=5) in vec3 axisZ;
    layout(location=6) in vec3 color;
    layout(location=7) in vec2 markings;
    flat out vec2 maskInfo;
    uniform vec2 extent;
    uniform vec4 orbit;
    uniform vec4 pivot;
    uniform bool lightPass;
    uniform bool landscape;
    uniform float time;
    uniform highp int style;
    out vec3 localPoint;
    out vec3 N;
    out vec3 albedo;
    out vec3 world;
    void main(){
      mat3 m=mat3(axisX,axisY,axisZ);
      world=center+m*position;
      vec3 local=position;
      if(markings.x<0.){
        // Extend the outer ring beyond the view even in landscape at 90 degrees.
        local.xz+=sign(position.xz)*max(abs(position.xz)-.96,vec2(0.))*95.;
        world=center+m*local;
        vec2 uv=.5+local.xz*1.5;
        if(markings.x< -1.5){
          world.y+=.66*sin(world.z*.11+time*2.)+.42*sin(world.x*.08+time);
        }else if(markings.y==0.||markings.y==3.){
          float bend=sin(uv.y*18.)*.012+sin(uv.y*38.+1.)*.008;
          float river=markings.y==0.?max(.803+bend-uv.x,uv.x-.966-bend):.728+bend-uv.x;
          world.y-=9.*(1.-smoothstep(-.01,.018,river));
        }
      }
      if(landscape&&color.g>color.r*1.13&&color.g>color.b*1.36){
        float wind=sin(time*1.43+center.z*.033+center.x*.009);
        world.x+=wind*clamp(center.y*.019,.15,2.6);
      }
      vec3 right=vec3(orbit.x,0.,orbit.y);
      vec3 forward=vec3(-orbit.y,0.,orbit.x);
      float lift=sqrt(1.-orbit.z*orbit.z);
      vec3 view=forward*lift+vec3(0.,orbit.z,0.);
      vec3 delta=world-vec3(pivot.x,0.,pivot.y);
      vec2 screen=pivot.zw+orbit.w*vec2(dot(delta,right),dot(delta,forward)*orbit.z-world.y*lift);
      gl_Position=vec4((screen/extent*2.-1.)*vec2(1,-1),-dot(view,delta)/8192.,1.);
      if(lightPass&&markings.x<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      if(lightPass){
        vec2 ground=vec2(world.x+.6044*world.y,(world.z-.6154*world.y)*.53);
        gl_Position=vec4((ground/extent*2.-1.)*vec2(1,-1),-world.y/640.,1.);
      }
      N=m*(normal/vec3(dot(axisX,axisX),dot(axisY,axisY),dot(axisZ,axisZ)));
      localPoint=local;maskInfo=markings;
      // Reserve the foreground for the controlled character so a roof or
      // trunk cannot hide them when the player looks back towards the camera.
      if(markings.x>=0.&&markings.y>=2.){
        maskInfo.y-=2.;
        if(!lightPass)gl_Position.z-=.10;
      }
      if(style==3){
        vec3 n=normalize(N);
        vec2 edge=vec2(dot(n,right),n.y*lift-dot(n,forward)*orbit.z);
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
    flat in vec2 maskInfo;
    uniform highp int style;
    in vec3 world;
    out vec4 result;
    uniform float time;
    uniform vec2 extent;
    uniform vec4 orbit;
    uniform vec4 pivot;
    uniform highp sampler2DShadow sun;
    uniform bool landscape;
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
      bool pet=style==4;
      int mask=int(maskInfo.x);
      vec3 skin=mix(surface,vec3(1.,.827,.654),.68);
      if(pet){
        skin=mix(surface,albedo,.33);
        vec3 cream=vec3(1.,.94,.80);
        if(mask==1||mask==2||mask==3){
          float ring=spot(p-vec2(11.,7.),vec2(10.,11.));
          vec3 ringColor=mask==1?vec3(.23,.16,.18):cream;
          if(mask==2){
            ring*=step(f.x,0.);
            ringColor=vec3(.60,.29,.14);
          }
          skin=mix(skin,ringColor,ring);
        }
        if(mask==4||mask==5||mask==8){
          vec3 stripe=mask==8?ink:vec3(.47,.19,.08);
          float bands=max(spot(p-vec2(0.,20.),vec2(2.,6.)),spot(p-vec2(7.,20.),vec2(1.55,5.)));
          if(mask==5)bands=max(bands,spot(p-vec2(25.,7.),vec2(6.,1.6))+spot(p-vec2(25.,1.),vec2(7.,1.45)));
          skin=mix(skin,stripe,bands);
        }
        if(mask==6||mask==9||mask==4||mask==5){
          float cheekLine=mask==6?-.023*p.x*p.x:-.008*p.x*p.x;
          skin=mix(skin,cream,1.-smoothstep(-.7,.7,p.y+4.+cheekLine));
        }
        if(mask==7)for(int i=0;i<3;i++){
          float j=float(i);
          skin=mix(skin,cream,spot(p-vec2(13.+4.*j,19.-j*2.),vec2(1.45,1.7)));
        }
        if(mask==10)skin=mix(skin,cream,1.-smoothstep(-.7,.7,p.y+6.));
      }
      vec2 cheek=(p-vec2(16.,-.4))/vec2(5.6,3.);
      skin=mix(skin,vec3(1.,.395,.35),.66*exp(-dot(cheek,cheek)));
      skin=mix(skin,vec3(.81,.37,.22),.65*spot(p-vec2(15.,.4),vec2(.6,.62)));
      skin=mix(skin,vec3(1.,.93,.74),spot(p-vec2(18.,.1),vec2(1.4,.62)));
      vec2 e=p-(pet?vec2(11.45,7.2):vec2(10.4,6.));
      float blink=smoothstep(.02,.099,abs(mod(time+1.93,4.2)-.11));
      if(pet)blink=maskInfo.y;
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
      if(pet)return skin;
      skin=mix(skin,vec3(.76,.33,.21),.58*spot(p-vec2(0.,1.2),vec2(1.12,.74)));
      vec2 m=vec2(f.x,f.y+3.3-.038*f.x*f.x);
      float smile=spot(m,vec2(5.45,3.6));
      vec3 mouth=mix(ink,vec3(.97,.345,.32),spot(m+vec2(0.,2.6),vec2(3.7,1.65)));
      mouth=mix(mouth,vec3(1.,.98,.9),spot(m-vec2(0.,2.7),vec2(4.4,.68)));
      return mix(skin,mouth,smile);
    }
    ${IslandLandscape.material}
    void main(){
      if(maskInfo.x<0.){
        result=vec4(landMaterial(),1.);return;
      }
      if(style==3){result=vec4(.205,.089,.086,1.);return;}
      if(albedo.r<0.){
        float opacity=.31*(1.-occlusion(world));
        result=vec4(vec3(.12,.06,.14)*opacity,opacity);return;
      }
      vec3 n=normalize(N),light=normalize(vec3(-.55,.91,.56)),view=vec3(-orbit.y,0.,orbit.x)*sqrt(1.-orbit.z*orbit.z)+vec3(0.,orbit.z,0.);
      float d=dot(n,light);
      float rim=pow(1.-clamp(dot(n,view),0.,1.),3.);
      float shine=pow(max(0.,dot(n,normalize(light+view))),27.);
      if(style!=0){
        float band=.26*smoothstep(-.35,-.27,d)+.19*smoothstep(.42,.5,d);
        vec3 cel=albedo*(vec3(.62,.53,.55)+band);
        cel+=vec3(.12,.052,.021)*smoothstep(.8,.91,d);
        cel+=vec3(.24,.155,.065)*smoothstep(.66,.93,1.-dot(n,view))*max(n.y,0.);
        if(style==2||style==4)cel=portrait(cel);
        result=vec4(cel,1.);return;
      }
      vec3 base=albedo*(vec3(.59,.56,.63)+vec3(.48,.46,.39)*smoothstep(-.45,.85,d)+.08*n.y);
      base+=vec3(1.,.88,.66)*(.15*shine+.13*rim*max(0.,n.y));
      if(landscape){
        float grain=noise2(world.xz*.36+world.y*.29);
        base*=.93+.088*grain+.033*hash(floor(world.xz*1.6));
        if(albedo.g>albedo.r*1.13&&albedo.g>albedo.b*1.36){
          base+=vec3(.046,.057,.014)*smoothstep(.46,.81,grain)*max(n.y,0.);
          base*=.88+.15*smoothstep(0.,16.,world.y);
        }
      }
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
    if(kind==='ground'){
      const n=168;
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
        v.push(2*i/n-1,1,2*j/n-1,0,1,0);
        const a=j*(n+1)+i;
        if(i&&j)idx.push(a-n-2,a-1,a,a-n-2,a,a-n-1);
      }
    }else if(kind==='box'){
      for(let i=0;i<3;i++)for(const s of sides){
        const start=v.length/6,n=[0,0,0];n[i]=s;
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const p=[...n];p[(i+1)%3]=x;p[(i+2)%3]=s*y;v.push(...p,...n);
        }
        for(const k of [0,1,2,0,2,3])idx.push(start+k);
      }
    }else{
      const count=kind==='leaf'?10:kind==='face'?48:kind==='ink'?28:kind==='fur'?20:kind==='accent'?12:kind==='ball'?16:kind==='detail'?8:12,rows=kind==='leaf'?7:kind==='post'?5:kind==='face'?32:kind==='ink'?18:kind==='fur'?14:kind==='accent'?8:kind==='ball'?10:kind==='detail'?6:2;
      for(let j=0;j<=rows;j++)for(let i=0;i<count;i++){
        const a=i*TAU/count,b=PI*(j/rows-.5);
        const x=cos(a),z=sin(a);
        if(kind==='post'){
          const end=j<3?-1:1;
          if(j===0)v.push(0,-1,0,0,-1,0);
          else if(j===5)v.push(0,1,0,0,1,0);
          else if(j===1||j===4)v.push(x,end,z,0,end,0);
          else v.push(x,end,z,x,0,z);
        }else if(kind!=='cone'){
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
    const lightScene=gl.getUniformLocation(shadow,'landscape');
    const lightTime=gl.getUniformLocation(shadow,'time');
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
    const uniforms=Object.fromEntries(['extent','time','style','landscape','orbit','pivot'].map(n=>[n,loc(n)]));
    const groups={};
    const scenery={};
    const kinds=['box','cone','ball','detail','post','ink','face','fur','accent','pet'];
    for(const table of target===canvas?[groups,scenery]:[groups]){
      for(const kind of table===groups?kinds:['ground',...kinds.slice(0,5)]){
        const {v,idx}=geometry(table===scenery&&kind==='ball'?'leaf':kind==='pet'?'face':kind);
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
        const data=new Float32Array(17*(kind==='ground'?2:kind==='face'?4:kind==='ink'?384:4096));
        const instance=buffer(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
        for(let i=0;i<5;i++){attr(i+2,68,i*12);gl.vertexAttribDivisor(i+2,1);}
        gl.enableVertexAttribArray(7);
        gl.vertexAttribPointer(7,2,gl.FLOAT,false,68,60);gl.vertexAttribDivisor(7,1);
        table[kind]={fixed:table===scenery,data,instance,vao,indices:idx.length,size:0,style:kind==='pet'?4:kind==='face'?2:kind==='ink'||kind==='fur'||kind==='accent'?1:0};
      }
    }
    const passes=[...Object.values(scenery),...Object.values(groups)];
    let bounds='';
    function rebuild(key,build){
      if(key===bounds)return;
      for(const g of Object.values(scenery))g.size=0;
      batch=scenery;
      build();
      for(const g of Object.values(scenery)){
        if(g.size>g.data.length)throw Error('Landscape instance limit');
        if(!g.size)continue;
        gl.bindBuffer(gl.ARRAY_BUFFER,g.instance);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data,0,g.size);
      }
      bounds=key;
    }
    function flush(w,h,t,cam){
      gl.bindFramebuffer(gl.FRAMEBUFFER,depth);
      gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow);gl.uniform1f(lightTime,t);gl.uniform1i(light,1);gl.uniform2f(lightExtent,w,h);
      for(const g of passes){
        if(!g.size)continue;
        gl.bindVertexArray(g.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,g.instance);
        gl.uniform1i(lightScene,g.fixed);
        if(!g.fixed)gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data,0,g.size);
        gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/17);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);
      gl.viewport(0,0,target.width,target.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4fv(uniforms.orbit,cam?.orbit||[1,0,sky,1]);
      gl.uniform4fv(uniforms.pivot,cam?.pivot||[0,0,0,0]);
      gl.uniform2f(uniforms.extent,w,h);gl.uniform1f(uniforms.time,t);
      for(const g of passes){
        if(!g.size)continue;
        gl.bindVertexArray(g.vao);
        gl.uniform1i(uniforms.landscape,g.fixed);
        gl.uniform1i(uniforms.style,g.style);
        gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/17);
        if(g.style){
          gl.uniform1i(uniforms.style,3);
          gl.cullFace(gl.FRONT);
          gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/17);
          gl.cullFace(gl.BACK);
        }
        if(!g.fixed)g.size=0;
      }
    }
    return {groups,flush,rebuild};
  }
  let foreground=0;
  let batch,ox,oy,oz,scale,c,s,inking=false;
  function origin(x,y,z,size=1,yaw=0){
    ox=x;oy=y;oz=z;scale=size;c=cos(yaw);s=sin(yaw);
  }
  // Each instance uses an orthogonal basis. A limb's local Y axis runs
  // between the two joints; the inverse scale in the shader keeps normals correct.
  function part(kind,col,x,y,z,w,h,d,ax=0,ay=1,az=0){
    // Small details use a simpler sphere, particularly the blades and flowers.
    if(inking&&kind==='ball')kind=inking==='animal'?(max(w,h,d)<7?'accent':'fur'):'ink';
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
    m[i++]=color[0];m[i++]=color[1];m[i++]=color[2];
    m[i++]=0;m[i++]=1+foreground;g.size=i;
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
  const masks={panda:1,dog:2,owl:3,frog:3,monkey:3,cat:4,tiger:5,fox:6,wolf:6,
    deer:7,squirrel:7,bee:8,rabbit:9,mouse:9,cow:2,fish:10,dolphin:10,shark:10,whale:10};
  function petFace(key,coat,y,z,w,h,d,closed){
    part('pet',coat,0,y,z,w,h,d);
    const g=batch.pet;
    g.data[g.size-2]=masks[key]||0;g.data[g.size-1]=foreground+(closed?0:1);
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
    const {bird:winged,bug,air:flying,water:swimmer,hop:jumper,swim,flap,
      lift:bounce,nod,twitch,wag,closed:blink,clock}=IslandCast.pose(r,t);
    const y=32+bounce;
    const patch=k==='panda'?espresso:color;
    if(k==='animal'){
      ball(color,0,32,0,25,20,12);
      for(const i of sides)for(const j of sides)ball(color,i*(j===1?24:9),j===1?54:69,0,8,11,7);
      return;
    }
    if(k==='snake')for(let j=13;j>=0;j--){
      ball(j%3?color:'#348c58',14*sin(clock*3-j*.53),11+max(0,7-j)*5,18-j*4,10-j*.36);
    }
    if(k==='starfish'){
      for(let j=0;j<5;j++){
        const a=j*TAU/5;
        cone(color,22*sin(a),y+17+22*cos(a),0,13,22,10,sin(a),cos(a),0);
        ball(cream,25*sin(a),y+17+25*cos(a),8,2);
      }
      petFace(k,color,y+17,0,23,22,14,blink);
      ball(espresso,0,y+13,14,3.5,2,1);
      return;
    }
    const multi=is('crab octopus');
    for(const i of sides){
      if(k==='snake')continue;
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
        const span=flying?31-abs(flap)*9:19;
        if(bug){
          for(const b of sides){
            const wx=i*span,wy=y+14+flap*15;
            const tint=k==='butterfly'?(b<0?'#9760de':'#6898fb'):'#bef4f9';
            ball(tint,wx,wy,b*12,20,5,15,-i*flap*.82,1,0);
            ball(k==='butterfly'?'#ffdf78':'#f1ffff',wx,wy+4,b*12,8,2.2,7,-i*flap*.82,1,0);
          }
        }else{
          for(let j=0;j<4;j++){
            const h=y+6+flap*(flying?26:4)-j*.85*sin(clock*7+.6);
            const end=[i*(span+12-j*2),h+4-j*2,-20+j*8];
            link(k==='parrot'&&j<2?'#278bc6':color,[i*11,y+6,2],end,5.5);
          }
        }
      }else if(swimmer){
        ball(color,i*20,y-6+flap*3,-3,8,5,16,i*.4,1,.3);
        ball(color,13*swim+i*9,y+swim*4,-32,14,4,10,i*.32,1,.3*swim);
        if(k==='shrimp')for(let j=0;j<5;j++)
          ball(j%2?'#ffb698':color,swim*j*2,y+j*j*.83,-15-j*5,13-j);
      }else{
        for(const pair of sides){
          const [stride,lift]=IslandCast.paw(r,i,pair);
          const x=i*11,z=pair*14;
          const foot=[x,6+lift+(jumper?max(bounce,0)*.9:0),z+stride];
          const joint=[x,y-12+lift*.5,z+stride*.5+pair*(3+lift*.34)];
          link(patch,[x,y,z],joint,jumper&&pair<0?11:7.5);
          link(patch,joint,foot,5.8);
          const hoof=is('cow horse goat sheep donkey deer camel');
          ball(hoof?chestnut:is('dog wolf cat rabbit fox')?cream:patch,x,foot[1],foot[2]+2,7.3,5.5,8.3);
          if(!hoof)for(const j of sides)ball('#9c5e48',x+j*2.35,foot[1]+.7,foot[2]+9.9,.56,1.65,.57);
        }
      }
    }
    if(winged&&!flying){
      for(const i of sides){
        const [stride,lift]=IslandCast.paw(r,i,1);
        const foot=[i*9,5+lift,stride];
        link(gold,[i*8,y,0],foot,3);ball(gold,foot[0],foot[1],foot[2]+3,7,4,10);
      }
    }
    if(k!=='snake'){
      ball(color,0,y,0,20,19,swimmer?30:24);
      ball(cream,0,y-5,7,16,15,18);
      if(!multi&&!swimmer&&!bug&&!is('turtle frog')){
        const tip=[16*wag,y+(k==='squirrel'?34:19)+flap*5,-32];
        if(is('rabbit sheep panda bear'))ball(cream,0,y+5,-23,9);
        else if(winged)link(color,[0,y,-12],[0,y+10,-32],9);
        else{
          const size=is('fox wolf squirrel')?10:k==='dog'?6:4;
          const bend=[8*wag,y+5,-29];
          link(color,[0,y,-16],bend,size);
          link(color,bend,tip,size);
          if(k==='tiger')for(const j of [0,.45])ball(espresso,8*wag*(1+j),y+6+j*14,-29-j*3,4.7);
          ball(k==='horse'?chestnut:cream,...tip,size*1.1);
        }
      }
      if(k==='cow'||k==='bee')for(const i of sides)ball(espresso,i*14,y+9,-5,7,10,9);
      if(k==='turtle'){
        ball('#387747',0,y+10,-6,23,17,23);
        for(let j=0;j<6;j++)ball('#96b744',sin(j*TAU/6)*13,y+23,cos(j*TAU/6)*13-6,6,3,6);
        ball('#afcb51',0,y+26,-6,8,3,8);
      }
      if(k==='camel')ball(color,0,y+18,-15,14,22,14);
      if(k==='kangaroo')ball('#ffde94',0,y-5,20,12,10,6);
      if(k==='squirrel')ball('#d67a39',8*wag,y+18,-30,15,24,13,wag*.36,1,-.25);
      if(k==='fish')for(const i of sides)ball(cream,i*17,y+8,-7,4,9,4);
      if(k==='rooster')for(let j=-1;j<=1;j++)ball(j?'#197067':'#3eb5aa',j*7,y+12,-22,7,21,6,j*.33,1,-.48);
      if(k==='insect')for(const i of sides)ball(espresso,i*12,y+14,-7,5);
      if(k==='sheep')for(let j=0;j<9;j++)ball(cream,16*sin(j*TAU/9),y+9,17*cos(j*TAU/9),10);
    }
    const h=y+(is('goose swan')?35:winged?21:swimmer?5:multi?7:23)+nod;
    const z=winged?10:multi?5:18;
    const fur=k==='eagle'?'#fff7e4':color;
    petFace(k,fur,h,z,26,23.5,22.5,blink);
    for(const i of sides){
      if(!winged&&!swimmer&&!bug&&!multi&&!is('turtle frog snake hedgehog')){
        if(is('rabbit kangaroo donkey')){
          const axis=[i*.34+twitch,1,-.12-.33*v];
          ball(color,i*12,h+22,z-4,7,17,6,...axis);
          ball('#ffa3a6',i*12,h+22,z,4,14,3,...axis);
        }else if(k==='dog')ball('#97532d',i*21,h+3,z,9,16,9,i*.14+twitch,1,wag*.34);
        else if(k==='elephant'){
          ball(color,i*22,h+1,z-4,16,18,7);
          ball('#e5a7b6',i*23,h+1,z+1,12,14,3.5);
        }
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
      if(is('cat tiger rabbit mouse seal'))for(const j of sides)
        link('#613332',[i*10,h-5,z+22],[i*22,h-6+j*3,z+20],.57);

      if(bug||k==='shrimp')link(espresso,[i*6,h+17,z],[i*13,h+29,z-2],1.6);
    }
    if(k==='cow'){
      ball(espresso,-17,h+13,z-6,9,10,8);
      ball(espresso,11,h+15,z+2,10,8,10);
    }
    if(k==='sheep')for(let j=-2;j<=2;j++)ball(cream,j*8,h+18-j*j,z+8,8);
    if(k==='horse'||k==='donkey'){
      for(let j=0;j<6;j++)ball(chestnut,0,h+20-j*2,z+10-j*6,7,8,8);
    }
    if(k==='owl')for(const i of sides)cone(color,i*17,h+18,z,8,10,8,i*.47,1,-.2);
    if(k==='chick')for(const i of sides)ball(color,i*4,h+23,z,3,7,3,i*.5,1,0);
    if(k==='snake')for(const i of sides)link('#d82a45',[0,h-4,z+21],[i*3,h-10+flap*2,z+26],1);
    if(k==='frog')for(const i of sides)ball(color,i*12,h+17,z+2,9.5);
    if(k==='goose'||k==='swan')link(cream,[0,y+4,9],[0,h,z],11);
    if(k==='goat')cone(cream,0,h-16,z+16,8,12,8,0,-1,.25);
    if(is('chicken rooster'))for(let j=-1;j<=1;j++)ball('#ea3d22',0,h+21,z+j*6,4,7,5);
    if(k==='hedgehog'){
      for(let j=-2;j<=2;j++)cone(chestnut,j*9,h+22-j*j,z+3,8,14,8,j*.36,1,-.14);
      for(let j=-1;j<=1;j++)for(const i of sides)
        cone(chestnut,i*13,y+15,-9+j*11,10,15,9,i*.46,1,-.55);
    }

    if(k==='shark'||k==='dolphin')cone(color,0,y+20,-11,6,12,12,0,1,-.43);
    if(k==='seal')for(const i of sides)ball('#fff5de',i*5,h-5,z+20,7,6,6);
    if(k==='whale')for(const i of sides)ball('#8cefff',i*6,h+28,z,3,10,4,i*.6,1,0);
    if(winged){
      ball('#e87115',0,h-4,z+22,k==='duck'?12:7,4,10);
      ball('#ffbd36',0,h-1,z+22,k==='duck'?12:7,3.4,11);
      if(k==='parrot')ball('#40bc61',0,h+17,z,13,8,16);
    }
    else if(k==='dolphin')ball('#8ec6e5',0,h-2,z+22,9,5,13);
    else if(k==='shark'){
      ball(espresso,0,h-5,z+22,9,4,2);
      for(const i of [-1,0,1])cone(cream,i*4,h-4,z+24,1.7,2,1,0,-1,0);
    }
    else if(k==='elephant'){
      link(color,[0,h,z+19],[wag*6,h-20,z+28],6);
      ball(color,wag*6,h-20,z+28,6);
    }
    else if(is('pig cow donkey horse')){
      ball(k==='horse'?'#ffda9b':k==='donkey'?'#e1d0bd':'#f59b88',0,h-4,z+20,13,9,8);
      for(const i of sides)ball(chestnut,i*5,h-2,z+27,2,3,2);
    }else if(!multi&&!bug&&!is('turtle frog fish shark whale shrimp')){
      ball(cream,0,h-4,z+20,11,8,7);
      ball(is('cat rabbit mouse')?'#f4807a':espresso,0,h-.5,z+26,4.2,3.1,3);
      ball('#fff3c7',-1,h+.6,z+28.8,1,.6,.45);
      for(const i of sides)link(espresso,[0,h-3,z+27],[i*3.5,h-5,z+27],.72);
      if(k==='dog')ball('#ff8295',0,h-7,z+26,3.2,4.1,1.68);
    }else{
      ball(espresso,0,h-3,z+22,4,1.75,1.8);
      ball('#ff9393',0,h-4,z+23.4,2.7,.88,.7);
    }
  }
  // Place interactive props at the sprite's visual centre. The accessible
  // button and its label stay in the DOM for both modes.
  const shapes=new Set(['basket','water','seed','seedling','fishing','treasure','boat','flower','house','tree','book','tome','shell','mushroom','bamboo','coral','pearl','leaf']);
  function prop(key,time){
    if(key==='house'){
      box('#f7c482',0,20,0,34,20,22);
      box(chestnut,0,17,23,10,17,2);
      for(const i of sides)box('#34848c',i*22,22,23,6,7,2);
      for(let i=0;i<5;i++){
        box('#b84723',0,43+i*6,0,43-i*6,4,30-i*5);
        for(let j=i-6;j<=6-i;j++)ball('#ee6b28',j*7,45+i*6,30-i*5,5,4,5);
      }
    }else if(key==='tree'||key==='bamboo'){
      if(key==='tree'){
        part('post',chestnut,0,26,0,8,26,8);
        for(let i=0;i<9;i++)ball(i%2?'#66ad25':'#8cce36',sin(i*2.4)*i*3,72-i*3,cos(i*2.4)*i*3,21);
      }else for(let j=-1;j<=1;j++){
        for(let i=0;i<4;i++)part('post',i%2?'#469421':'#73a62c',j*16,i*19+10-j*j*7,0,6,9,6);
        ball('#9cde35',j*19,59-j*j*7,3,6,21,5,j*.73,1,.32);
      }
    }else if(key==='shell'||key==='pearl'){
      for(let j=-3;j<=3;j++)ball('#ff9688',j*8,28-j*j,0,8,31,12,j*.25,1,-.55);
      ball(cream,0,11,13,28,10,19);
      if(key==='pearl')ball('#ffedfc',0,26,16,16);
    }else if(key==='leaf'){
      ball('#77b423',0,33,0,23,37,6,.74,1,-.4);
      link('#cced75',[-26,0,10],[20,60,-8],2);
    }else if(key==='coral'){
      for(let j=-2;j<=2;j++){
        link('#f15a70',[0,0,0],[j*16,61-j*j*6,0],6);
        link('#ff8265',[j*9,24,0],[j*10+12,39,10],4);
      }
    }else if(key==='mushroom'){
      ball(cream,0,20,0,15,21,15);
      ball('#ec352a',0,45,0,33,19,33);
      for(let j=0;j<7;j++)ball(cream,23*sin(j),58,23*cos(j),5);
    }else if(key==='book'||key==='tome'){
      for(const i of sides){
        box('#276499',i*20,20,0,21,4,27,0,1,.72);
        box(cream,i*19,26,5,18,4,25,0,1,.72);
        for(let j=-2;j<=2;j++)box('#bc8959',i*19,30-j*4,8+j*5.55,12,.65,1,0,1,.72);
      }
    }else if(key==='basket'||key==='water'){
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
  let device,mini,enabled=false,failed=false,watch,previous;
  const options=el('graphics'),status=el('graphicsStatus');
  function unavailable(){
    failed=true;enabled=false;
    camera.enable(false);map.classList.remove('depth');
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
      catch(e){console.warn(e.stack);unavailable();return;}
    }else enabled=false;
    camera.enable(enabled);map.classList.toggle('depth',enabled);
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
    else{
      inking='animal';
      try{animal(r,t,palette[r.key]);}finally{inking=false;}
    }
  }
  function sample(r,t,palette){
    if(!enabled)return false;
    try{
      if(!mini){
        const tile=document.createElement('canvas');tile.width=tile.height=320;
        mini={tile,device:renderer(tile)};
        tile.addEventListener('webglcontextlost',e=>{e.preventDefault();mini=null;});
      }
      batch=mini.device.groups;
      origin(80,0,139/sky,1.34,r.angle);
      model(r,t,palette);
      mini.device.flush(160,160,t);
      const ctx=r.ctx;
      ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(mini.tile,0,0,ctx.canvas.width,ctx.canvas.height);
      return true;
    }catch(e){console.warn(e.stack);return false;}
  }
  function draw(actors,t,palette){
    if(!enabled)return;
    try{
      const catchActor=Array.from(actors).find(r=>r.chase&&r.item.isConnected);
      if(catchActor&&el('card').open){
        sample(catchActor,t,palette);
        return;
      }
      const view=canvas.getBoundingClientRect();
      const w=view.width,h=view.height;
      if(!w||!h)return;
      const density=min(max(devicePixelRatio||1,1.6),3,1800/max(w,h));
      const width=Math.round(w*density),height=Math.round(h*density);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      const zone=Number(map.dataset.zone||0),rect=terrain.getBoundingClientRect();
      const layout=[zone,w,h,rect.x-view.x,rect.y-view.y,rect.width,rect.height];
      device.rebuild(layout.join('/'),()=>IslandLandscape.build({
        origin,box,ball,cone,link,part,material(id,param){
          const g=batch.ground;g.data[g.size-2]=-id;g.data[g.size-1]=param;
        }
      },...layout));
      const cam=camera.pan(rect,view);
      batch=device.groups;
      for(const item of map.querySelectorAll('.thing:not(.cleared) .meshProp')){
        const b=camera.bounds(item);
        if(!b.width)continue;
        origin(b.x-view.x+b.width*.5,5,(b.y-view.y+b.height*.90)/sky,b.width/94,-.2);
        prop(item.dataset.mesh,t);
      }
      for(const r of actors){
        if(!r.item.isConnected||r.chase||r.item.parentNode.classList.contains('cleared'))continue;
        const b=camera.bounds(r.ctx.canvas);
        if(!b.width)continue;
        const x=b.x-view.x+b.width/2,z=(b.y-view.y+b.height*.89)/sky;
        const size=b.width/(r.main?102:91);
        const deck=(zone===0||zone===3)&&x>rect.x-view.x+rect.width*(zone===0?.76:.69)
          &&abs(z*sky-(rect.y-view.y+rect.height*.525))<rect.height*.064;
        // The simulation measures vertical travel in projected map pixels.
        const yaw=r.main||r.follows?Math.atan2(sin(r.angle)*sky,cos(r.angle)):r.angle;
        origin(x,deck?rect.height*.019:1,z,size,yaw);
        foreground=r.main?2:0;
        try{model(r,t,palette);}finally{foreground=0;}
      }
      device.flush(w,h,t,cam);
    }catch(e){console.warn(e.stack);unavailable();}
  }
  return {camera,init,draw,sample,hasProp:key=>shapes.has(key),get active(){return enabled;}};
})();
