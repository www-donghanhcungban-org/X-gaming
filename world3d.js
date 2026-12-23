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
    out vec3 fiber;
    out vec3 N;
    out vec3 albedo;
    out vec3 world;
    void main(){
      mat3 m=mat3(axisX,axisY,axisZ);
      world=center+m*position;
      vec3 local=position;
      fiber=vec3(0.);
      if(markings.x==30.||markings.x==32.)local=normal;
      vec3 lockNormal=vec3(0.);
      float halfWidth=0.;
      if(markings.x>=100.){
        // A strand stores three control offsets instead of a rigid basis.
        float u=position.y;
        // Vary the length of each strand at the free end only. The other
        // spans retain identical end points on both sides of each join.
        if(style==8&&(markings.x<300.||markings.x>=700.)){
          u*=.875+.125*normal.z;
        }
        float v=1.-u;
        vec3 curve=3.*v*v*u*axisX+3.*v*u*u*axisY+u*u*u*axisZ;
        vec3 tangent=normalize(v*v*axisX+2.*v*u*(axisY-axisX)+u*u*(axisZ-axisY));
        vec3 crossAxis=normalize(cross(tangent,vec3(.03,.04,1.)));
        lockNormal=crossAxis*position.x+cross(crossAxis,tangent)*position.z;
        float radius=(markings.x-100.)*(.78+.39*sin(3.14159*u))*pow(max(.00001,1.-u),.64);
        if(markings.x>=200.){
          // Face the cross sections along the same bend plane even when
          // the player turns. Adjacent ponytail spans share their radii.
          fiber=tangent;
          // Keep the section frame attached to the head during a turn.
          float yaw=fract(markings.y)*6.2831853;
          vec3 guide=vec3(sin(yaw),.08,cos(yaw));
          crossAxis=normalize(cross(tangent,guide));
          vec3 plane=cross(axisX,axisZ);
          if(markings.x<300.&&dot(plane,plane)>.00001){
            vec3 across=cross(tangent,normalize(plane));
            if(dot(across,across)>.001)crossAxis=normalize(across);
          }
          lockNormal=crossAxis*position.x+cross(crossAxis,tangent)*position.z;
          float span=floor(markings.x/100.);
          float width=markings.x-span*100.;
          float taper=pow(max(.00001,1.-u*u),1.16);
          if(span==3.)taper=.6+.4*smoothstep(0.,.73,u);
          if(span>=4.)taper=1.-.25*smoothstep(3.,6.,span+u);
          if(span==7.)taper=.75*pow(max(.00001,1.-u*u),1.6);
          // Recess the opaque guide well below the fibre layer. Let the
          // separate strands carry the silhouette and the ends entirely.
          float core=span==2.?1.-smoothstep(.28,.85,u):
            span==7.?1.-smoothstep(.22,.85,u):1.;
          radius=width*taper;
          if(markings.y>=3.&&style!=8)
            radius*=.54*core;
          if(style==8){
            // Offset neighbouring fibres in one shared frame. Rotating the
            // offsets with every tangent folds inner hairs on tight bends.
            float path=u+max(0.,span-3.);
            float seed=normal.x+color.r*31.;
            float freeEnd=span==2.?u:smoothstep(0.,5.,path);
            float flutter=sin(time*1.8+color.r*9.-path*1.6);
            float angle=seed+.09*path+freeEnd*(.09*flutter+.027*sin(seed+path*2.));
            vec3 offsetX=vec3(cos(yaw),0.,-sin(yaw));
            vec3 offsetZ=vec3(sin(yaw),0.,cos(yaw));
            if(span==2.){
              vec3 chord=normalize(axisZ);
              // Reflect a horizontal frame into the chord plane. Using a
              // fixed root reference prevents flips as the tip swings.
              vec3 bisector=chord+vec3(0.,axisX.y<0.?-1.:1.,0.);
              if(dot(bisector,bisector)<.002)bisector=vec3(0.,1.,0.);
              bisector=normalize(bisector);
              offsetX-=2.*dot(offsetX,bisector)*bisector;
              offsetZ-=2.*dot(offsetZ,bisector)*bisector;
            }
            // Roll the section over the elastic. A horizontal section at
            // the top of the arch would flatten the crest of the ponytail.
            if(span==3.){
              float roll=.48*sin(3.14159265*u);
              offsetX=offsetX*cos(roll)+vec3(0.,sin(roll),0.);
            }
            vec3 offset=offsetX*cos(angle)+offsetZ*sin(angle);
            float envelope=.95;
            if(span==2.)envelope=(.37+.63*smoothstep(0.,.32,u))*(1.-.77*u*u);
            if(span==3.)envelope=.43+.52*smoothstep(0.,.68,u);
            if(span==7.)envelope*=1.-.78*u*u;
            float distribution=.35+.79*normal.y+.063*pow(normal.y,9.);
            float wave=.032*sin(path*3.2+seed)+.036*flutter*freeEnd;
            curve+=offset*width*envelope*(distribution+wave);
            radius=0.;
            lockNormal=normalize(offset-.85*tangent*dot(offset,tangent));
            halfWidth=width*(.079-.039*normal.y+.009*normal.z)*(1.-.56*freeEnd*freeEnd);
            // The additional close-up strands fade in as the camera zooms.
            float coverage=position.z>0.?smoothstep(1.45,2.18,orbit.w):1.;
            if(span==2.)coverage*=smoothstep(0.,.26,u);
            local=vec3(position.x,span==2.||span==7.?position.y:0.,normal.z);
            fiber*=coverage;
          }
        }
        world=center+curve+radius*lockNormal;
      }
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
      if(style==8){
        vec3 lateral=cross(view,fiber);
        world+=position.x*max(.49/orbit.w,halfWidth)*lateral/max(.08,length(lateral));
      }
      vec3 delta=world-vec3(pivot.x,0.,pivot.y);
      vec2 screen=pivot.zw+orbit.w*vec2(dot(delta,right),dot(delta,forward)*orbit.z-world.y*lift);
      gl_Position=vec4((screen/extent*2.-1.)*vec2(1,-1),-dot(view,delta)/8192.,1.);
      if(lightPass&&markings.x<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      if(lightPass){
        vec2 ground=vec2(world.x+.6044*world.y,(world.z-.6154*world.y)*.53);
        gl_Position=vec4((ground/extent*2.-1.)*vec2(1,-1),-world.y/640.,1.);
      }
      N=m*(normal/vec3(dot(axisX,axisX),dot(axisY,axisY),dot(axisZ,axisZ)));
      if(markings.x>=100.)N=lockNormal;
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
        float width=clamp(length(axisX)*.033,.095,.42);
        gl_Position.xy+=edge*width*2./extent;
      }
      albedo=color;
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 N;
    in vec3 albedo;
    in vec3 localPoint;
    in vec3 fiber;
    flat in vec2 maskInfo;
    uniform highp int style;
    in vec3 world;
    out vec4 result;
    uniform float time;
    uniform vec2 extent;
    uniform vec4 orbit;
    uniform vec4 pivot;
    uniform highp sampler2DShadow sun;
    uniform sampler2D faceMap;
    uniform bool hasFaceMap;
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
      bool boy=maskInfo.x==30.;
      if(hasFaceMap&&maskInfo.x!=31.){
        // Project the reference onto the curved cheeks. Fade before the
        // silhouette so the hairline and ears remain independent meshes.
        vec2 uv=vec2(boy?298.:312.,boy?809.:291.)+
          vec2(f.x*(boy?6.1:5.62)*(1.-.093*smoothstep(.1,.42,-q.y)),-q.y*(q.y>0.?154.:150.));
        vec2 offset=uv-(boy?vec2(298.,809.):vec2(312.,291.));
        float edge=1.-smoothstep(boy?95.:85.,boy?126.:111.,
          abs(offset.x)+max(0.,offset.y-23.)*.34);
        edge*=1.-smoothstep(96.,121.,-offset.y);
        if(boy)edge*=1.-(1.-smoothstep(16.,32.,abs(offset.x)))*smoothstep(73.,90.,-offset.y);
        edge*=1.-smoothstep(97.,124.,offset.y);
        // Both blink poses share the same UV landmarks. Sample the closed
        // lids from the second half of the atlas without moving the jaw.
        float phase=abs(mod(time+1.93,4.2)-.145);
        if(phase<.065)uv.y+=1024.;
        vec4 paint=texture(faceMap,uv/vec2(1536.,2048.));
        vec3 base=mix(surface,vec3(.975,.595,.412),.65);
        vec3 lit=paint.rgb*(.84+.17*surface.g/.75);
        return mix(base,lit,edge*paint.a);
      }
      vec3 skin=mix(surface,boy?vec3(1.,.71,.48):vec3(1.,.84,.73),.2);
      vec2 cheek=p-vec2(14.,-1.);
      vec2 flush=cheek/vec2(6.1,3.5);
      skin=mix(skin,vec3(1.,.32,.35),exp(-dot(flush,flush))*(boy?.33:.48));
      if(boy){
        float freckles=spot(cheek-vec2(-2.,.4),vec2(.48))+spot(cheek-vec2(1.,-.42),vec2(.43))
          +spot(cheek-vec2(3.,.87),vec2(.52));
        skin=mix(skin,vec3(.61,.24,.12),.56*freckles);
      }else{
        vec2 mark=vec2(cheek.x-.43*cheek.y,cheek.y);
        skin=mix(skin,vec3(.94,.29,.28),.5*(spot(mark,vec2(.34,1.1))
          +spot(mark-vec2(2.,.22),vec2(.34,.9))+spot(mark+vec2(2.,.22),vec2(.34,.9))));
      }
      float side=sign(f.x);
      vec2 brow=p-vec2(9.9,boy?11.4+.64*side:11.7);
      brow.y+=.052*brow.x*brow.x+(boy?-.08:.12)*brow.x;
      skin=mix(skin,vec3(.28,.12,.12),spot(brow,vec2(4.67,boy?.92:.6)));
      // Rounded lower lids and tapered outer corners, mirrored at the nose.
      vec2 e=p-vec2(boy?9.9:9.55,boy?4.83:4.51);
      e*=boy?vec2(.75,.84):vec2(.76,.67);
      e.y-=e.x*(boy?.085:.022);
      float blink=smoothstep(.023,.123,abs(mod(time+1.93,4.2)-.145));
      float arch=e.y-.35+.076*e.x*e.x;
      float lid=spot(vec2(e.x,arch),vec2(4.57,.58));
      e.y+=arch*(1./max(.11,blink)-1.);
      vec2 contour=e;
      contour.y*=e.y<0.?(boy?1.18:1.05):1.;
      vec3 eye=mix(skin,ink,spot(contour-vec2(0.,.42),vec2(4.77,3.84)));
      float white=spot(contour,vec2(4.5,3.33));
      vec2 iris=(e+vec2(.41,.18))*vec2(1.,.91);
      float angle=atan(iris.y,iris.x);
      vec3 light=boy?vec3(1.,.66,.17):vec3(1.,.51,.58);
      vec3 color=mix(light,boy?vec3(.21,.095,.056):vec3(.18,.07,.22),smoothstep(-2.92,.54,iris.y));
      color+=.055*sin(angle*25.+sin(angle*8.));
      vec3 sclera=mix(vec3(1.,.99,.95),vec3(.74,.64,.71),smoothstep(1.,3.4,e.y));
      sclera=mix(sclera,ink,spot(iris,vec2(boy?3.27:3.64)));
      sclera=mix(sclera,color,spot(iris,vec2(boy?2.92:3.26)));
      sclera=mix(sclera,vec3(.095,.048,.115),spot(iris-vec2(0.,.59),vec2(2.11,2.27)));
      vec2 gleam=vec2(iris.x*side,iris.y);
      sclera=mix(sclera,vec3(1.),spot(gleam-vec2(-1.24,1.24),vec2(1.01)));
      sclera=mix(sclera,vec3(1.,.96,.81),spot(gleam-vec2(1.45,-1.16),vec2(.54)));
      sclera=mix(sclera,vec3(1.,.85,.67),spot(gleam+vec2(.5,2.18),vec2(.91,.26)));
      vec2 lash=e-vec2(4.29,2.01);
      if(!boy)eye=mix(eye,ink,spot(vec2(lash.x,lash.y-.58*lash.x),vec2(1.73,.54)));
      skin=mix(mix(skin,ink,lid),mix(eye,sclera,white),smoothstep(.05,.22,blink));
      skin=mix(skin,vec3(.74,.31,.19),.69*spot(f-vec2(.12,-1.58),vec2(1.07,.54)));
      skin=mix(skin,vec3(1.,.96,.84),.83*spot(f+vec2(.4,.67),vec2(.72,.4)));
      if(boy){
        vec2 grin=vec2(f.x-.5,f.y+6.75-.041*f.x*f.x-.095*f.x);
        vec3 lips=mix(vec3(.36,.066,.092),vec3(1.,.43,.39),spot(grin+vec2(0.,2.4),vec2(4.,1.65)));
        lips=mix(lips,vec3(1.,.985,.93),spot(grin-vec2(0.,1.07),vec2(5.58,1.08)));
        return mix(skin,lips,spot(grin,vec2(6.33,2.37)));
      }
      vec2 smile=vec2(f.x,f.y+6.58-.077*f.x*f.x);
      skin=mix(skin,vec3(.97,.37,.4),.63*spot(smile+vec2(0.,.29),vec2(4.66,1.43)));
      return mix(skin,vec3(.42,.095,.13),spot(smile,vec2(5.19,.62)));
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
      if(style==4||style==7){
        // Warm key, cool fill and fine directional grain on the coat.
        vec3 pigment=albedo;
        if(maskInfo.x>0.&&maskInfo.x<4.5){
          // Stripes follow the curve of the back and taper towards the belly.
          vec3 q=normalize(localPoint);
          float phase=4.2*q.z+.14*sin(7.*q.y+5.*q.z)+.16*q.y;
          float band=abs(fract(phase+.5)-.5);
          float width=.04+.115*smoothstep(-.4,.7,q.y);
          float pattern=(1.-smoothstep(width-.03,width+.03,band))
            *smoothstep(-.48,.22,q.y)*(1.-smoothstep(.65,.85,abs(q.z)));
          if(maskInfo.x>2.5){
            float stripe=abs(fract(abs(q.x)*3.6+.21*q.y)-.5);
            pattern=(1.-smoothstep(.10,.19,stripe))*smoothstep(.36,.75,q.y)
              *(1.-smoothstep(.4,.55,abs(q.x)))*smoothstep(.1,.35,q.z);
          }
          vec3 stripeColor=mod(maskInfo.x,2.)>.5?vec3(.48,.217,.092):vec3(.12,.084,.064);
          pigment=mix(pigment,stripeColor,pattern);
        }
        vec3 fur=pigment*(vec3(.56,.54,.59)+vec3(.56,.52,.43)*smoothstep(-.72,.93,d));
        vec3 q=normalize(localPoint);
        float u=atan(q.x,q.z-.71*q.y),v=q.y+.59*q.z;
        float hairs=u*65.+3.*sin(v*3.+u*5.);
        float fade=1.-smoothstep(1.,4.,fwidth(hairs));
        float grain=noise2(vec2(hairs*.17,6.*v+sin(u*7.)));
        if(maskInfo.x==6.){
          // Smooth wet skin, scales and shells have a narrow specular lobe.
          fur+=vec3(.27,.32,.35)*shine+.11*rim;
        }else if(maskInfo.x==7.){
          fur*=.905+.17*noise2(q.xz*21.+q.y*13.);
        }else{
          float fibers=sin(hairs+grain*7.)*fade;
          fur*=.899+.194*grain+.065*fibers;
          fur+=vec3(.11,.085,.055)*shine+.12*rim*max(0.,n.y);
          if(maskInfo.x==5.)fur*=.96+.06*sin(26.*v+u*4.);
          if(style==7)fur*=.965+.15*grain;
        }
        fur*=mix(vec3(.82,.81,.87),vec3(1.),occlusion(world));
        result=vec4(fur*(1.-.28*rim),1.);return;
      }
      if(style==8){
        float edge=1.-smoothstep(.02,1.,abs(localPoint.x));
        float coverage=length(fiber);
        float glint=dot(fiber/max(.001,coverage),normalize(light+view));
        // A soft primary reflection and a narrower amber reflection
        // share the strand direction as the camera orbits the head.
        float spec=exp(-13.*(glint-.07)*(glint-.07));
        float amber=exp(-28.*(glint+.23)*(glint+.23));
        float exposure=smoothstep(-.92,.84,d);
        float variation=localPoint.z;
        vec3 tint=albedo*(.64+.42*variation+.27*exposure);
        tint+=vec3(.265,.189,.154)*spec*(.31+.69*exposure)*(.6+.4*variation);
        tint+=vec3(.155,.082,.033)*amber*exposure*(.35+.65*variation);
        tint+=vec3(.46,.257,.132)*pow(max(0.,dot(n,normalize(vec3(-.83,.49,-.16)))),3.)*(.32+.68*variation);
        float endFade=1.-smoothstep(.71,1.,localPoint.y);
        float opacity=edge*(.67-.16*localPoint.y)*endFade*min(1.,coverage);
        result=vec4(tint*opacity,opacity);return;
      }
      if(maskInfo.x>=200.||maskInfo.x==16.){
        // Gloss follows the fibre direction instead of a circular spot
        // on each lock. Filter the fine strands as the camera pulls back.
        vec3 strand=maskInfo.x==16.?normalize(vec3(-n.y,n.x,.24)):normalize(fiber);
        float a=atan(localPoint.z,localPoint.x);
        float u=localPoint.y+max(0.,floor(maskInfo.x/100.)-3.);
        float arc=a*8.+.83*sin(5.*u+2.*a)+.28*sin(a*6.-u*3.);
        float grain=noise2(vec2(arc,u*1.9));
        float fine=noise2(vec2(arc*4.+grain,u*3.));
        float detail=1.-smoothstep(.45,1.7,fwidth(arc));
        float gloss=dot(strand,normalize(light+view));
        float sheen=exp(-10.*(gloss-.11)*(gloss-.11));
        vec3 pigment=albedo*(.78+.55*grain+detail*.52*(fine-.5));
        vec3 hair=pigment*(.63+.54*smoothstep(-.65,1.,d));
        hair+=vec3(.35,.234,.164)*(.12+.65*grain+.23*fine)*sheen*smoothstep(-.77,.95,d);
        hair+=vec3(.55,.31,.145)*rim*smoothstep(-.48,.72,d);
        float backlight=max(0.,dot(n,normalize(vec3(-.85,.55,-.18))));
        hair+=vec3(.47,.26,.105)*pow(backlight,3.)*(.13+.87*grain)*(.23+rim);
        result=vec4(hair,1.);return;
      }
      if(style==5||maskInfo.x==15.){
        vec3 q=normalize(vec3(localPoint.x,.001,localPoint.z));
        float a=atan(q.z,q.x);
        float u=localPoint.y;
        float f=a*13.+.53*sin(a*4.+u*3.)+.46*u;
        float groove=noise2(vec2(f*3.,u*2.2));
        float silk=sin(f*5.+groove*2.)*(1.-smoothstep(.25,1.3,fwidth(f)));
        vec3 color=albedo*(.59+.54*smoothstep(-.72,.98,d)+.34*groove+.06*silk);
        float sheen=pow(max(0.,dot(n,normalize(light+view))),10.);
        color+=(albedo.b<.24?vec3(.21,.145,.116):vec3(.17))*sheen*(.38+groove*.57+.093*silk);
        color+=vec3(.14,.074,.041)*rim*max(0.,n.y);
        result=vec4(color,1.);return;
      }
      if(style==1||style==2||style==6){
        vec3 soft=albedo*(vec3(.61,.54,.55)+vec3(.46,.49,.46)*smoothstep(-.77,.94,d));
        soft+=vec3(.11,.077,.046)*shine+.095*rim*max(n.y,0.);
        if(style==2)soft=portrait(soft);
        if(style==6){
          soft*=.96+.075*noise2(localPoint.xz*57.+localPoint.y*48.);
          soft=mix(soft,vec3(.96,.85,.56),.8*spot(vec2(0.,localPoint.y+.8),vec2(1.,.033)));
        }
        result=vec4(soft,1.);return;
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
    if(kind==='plume'){
      // Evenly spaced, tapered guard hairs on the unit ellipsoid. Both sides
      // of the ribbon are visible, including at grazing viewing angles.
      const count=1152;
      for(let i=0;i<count;i++){
        const a=i*2.399963,y=(i+.5)*2/count-1,r=sqrt(1-y*y),x=r*cos(a),z=r*sin(a);
        const length=.058+.055*(.5+.5*sin(i*472.18)),width=.025+.014*cos(i*79);
        const start=v.length/6;
        for(const sign of sides){
          v.push(.983*x+sign*width*sin(a),.983*y,.983*z-sign*width*cos(a),x,y,z);
        }
        const flow=.67*y+.74*z;
        v.push(x*(1+length*(.67+flow)),y+length*(y*(.67+flow)-.67),z+length*(z*(.67+flow)-.74),x,y,z);
        idx.push(start,start+1,start+2,start+2,start+1,start);
      }
    }else if(kind==='wisps'){
      // Interleave the strands around a lock. Draw only the first few
      // strips at normal map scale and all of them for close-ups.
      for(let j=0;j<48;j++){
        const seed=j*2.399963;
        for(let k=0;k<=18;k++){
          const base=v.length/6;
          for(const sign of sides)v.push(sign,k/18,j>=24?1:0,seed,Math.sqrt((j*.754877666+.17)%1),(j*.569840296+.31)%1);
          if(k)idx.push(base-2,base-1,base,base,base-1,base+1);
        }
      }
    }else if(kind==='lock'){
      const steps=22,ring=12;
      for(let j=0;j<=steps;j++)for(let i=0;i<ring;i++){
        const a=TAU*i/ring;
        v.push(cos(a),j/steps,sin(a),0,1,0);
        if(j){
          const u=(j-1)*ring+i,b=(j-1)*ring+(i+1)%ring;
          idx.push(u,u+ring,b,b,u+ring,b+ring);
        }
      }
    }else if(kind==='ground'){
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
      const count=kind==='leaf'?14:kind==='fabric'?72:kind==='face'?96:kind==='ink'?34:kind==='fur'?30:kind==='accent'?16:kind==='ball'?16:kind==='detail'?8:12,rows=kind==='leaf'?9:kind==='post'?5:kind==='fabric'?14:kind==='face'?64:kind==='ink'?22:kind==='fur'?20:kind==='accent'?10:kind==='ball'?10:kind==='detail'?6:2;
      for(let j=0;j<=rows;j++)for(let i=0;i<count;i++){
        const a=i*TAU/count,b=PI*(j/rows-.5);
        const x=cos(a),z=sin(a);
        if(kind==='fabric'){
          const u=j/rows,r=.61+.4*(1-u)**1.45+.045*cos(12*a)*(1-u);
          v.push(r*x,u*2-1,r*z,x+.28*sin(12*a)*z*(1-u),.26,z-.28*sin(12*a)*x*(1-u));
        }else if(kind==='post'){
          const end=j<3?-1:1;
          if(j===0)v.push(0,-1,0,0,-1,0);
          else if(j===5)v.push(0,1,0,0,1,0);
          else if(j===1||j===4)v.push(x,end,z,0,end,0);
          else v.push(x,end,z,x,0,z);
        }else if(kind!=='cone'){
          const p=[x*cos(b),sin(b),z*cos(b)];
          if(kind==='face'){
            // Keep the undeformed directions as portrait coordinates.
            // Lift the cheeks, recess the eyes and round the nose and chin.
            const [px,py,pz]=p;
            const jaw=1-.13*max(0,-py)**2.45;
            const bulge=(cx,cy,w,h)=>Math.exp(-((abs(px)-cx)**2*w+(py-cy)**2*h));
            const depth=pz>0?.145*bulge(0,-.105,34,59)+.04*bulge(0,.04,65,12)
              +.069*bulge(.53,-.2,13,20)-.036*bulge(.44,.17,21,39)
              +.061*bulge(0,-.46,7,30)+.055*bulge(0,-.77,9,48):0;
            v.push(px*jaw,py,pz*(.98+.05*py)+depth,...p);
          }else v.push(...p,...p);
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
    const size=target===canvas?2048:512;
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
    const faces=gl.createTexture(),ready=loc('hasFaceMap');
    gl.uniform1i(loc('faceMap'),1);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,faces);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.activeTexture(gl.TEXTURE0);
    let uploaded=false;
    const groups={};
    const scenery={};
    const kinds=['box','cone','ball','detail','post','ink','face','fur','accent','lock','fabric','plume','wisps'];
    for(const table of target===canvas?[groups,scenery]:[groups]){
      for(const kind of table===groups?kinds:['ground',...kinds.slice(0,5)]){
        const {v,idx}=geometry(table===scenery&&kind==='ball'?'leaf':kind);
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
        const data=new Float32Array(17*(kind==='plume'||kind==='wisps'||kind==='lock'?512:kind==='fabric'?32:kind==='ground'?2:kind==='face'?4:kind==='ink'?384:4096));
        const instance=buffer(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
        for(let i=0;i<5;i++){attr(i+2,68,i*12);gl.vertexAttribDivisor(i+2,1);}
        gl.enableVertexAttribArray(7);
        gl.vertexAttribPointer(7,2,gl.FLOAT,false,68,60);gl.vertexAttribDivisor(7,1);
        table[kind]={fixed:table===scenery,data,instance,vao,indices:idx.length,size:0,style:kind==='wisps'?8:kind==='plume'?7:kind==='fabric'?6:kind==='lock'?5:kind==='face'?2:kind==='ink'?1:kind==='fur'||kind==='accent'?4:0};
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
        if(g.style!==8)gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/17);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);
      if(!uploaded&&target===canvas&&(typeof explorerArt!=='undefined'&&explorerArt.naturalWidth)){
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,faces);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,explorerArt);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(ready,1);uploaded=true;
      }
      gl.viewport(0,0,target.width,target.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4fv(uniforms.orbit,cam?.orbit||[1,0,sky,1]);
      gl.uniform4fv(uniforms.pivot,cam?.pivot||[0,0,0,0]);
      gl.uniform2f(uniforms.extent,w,h);gl.uniform1f(uniforms.time,t);
      for(const g of passes){
        if(!g.size)continue;
        gl.bindVertexArray(g.vao);
        gl.uniform1i(uniforms.landscape,g.fixed);
        gl.uniform1i(uniforms.style,g.style);
        if(g.style===8){
          // Premultiplied edges, depth-tested against the solid hairstyle.
          gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          gl.disable(gl.CULL_FACE);gl.depthMask(false);
          const count=cam?.orbit[3]>1.45?g.indices:g.indices/2;
          gl.drawElementsInstanced(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0,g.size/17);
          gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND);
          g.size=0;continue;
        }
        gl.drawElementsInstanced(gl.TRIANGLES,g.indices,gl.UNSIGNED_SHORT,0,g.size/17);
        if(g.style===1||g.style===2){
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
  let foreground=0,headTurn=0;
  let batch,ox,oy,oz,scale,c,s,inking=false;
  function origin(x,y,z,size=1,yaw=0){
    ox=x;oy=y;oz=z;scale=size;c=cos(yaw);s=sin(yaw);
    headTurn=yaw/TAU-Math.floor(yaw/TAU);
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
  function lock(col,A,B,C,D,radius,span=inking===true?2:1){
    const g=batch.lock,m=g.data;
    let i=g.size;
    const [x,y,z]=A;
    m[i++]=ox+scale*(c*x+s*z);m[i++]=oy+scale*y;m[i++]=oz+scale*(c*z-s*x);
    for(const [a,b,d] of [B,C,D]){
      m[i++]=scale*(c*(a-x)+s*(d-z));m[i++]=scale*(b-y);m[i++]=scale*(c*(d-z)-s*(a-x));
    }
    m.set(rgb(col),i);i+=3;
    m[i++]=span*100+radius*scale;
    m[i++]=foreground+(span>1?headTurn:0);
    g.size=i;
    if(span>1&&foreground&&radius>1.15){
      // The integer part identifies a recessed guide, the fraction is yaw.
      m[i-1]+=1;
      const strands=batch.wisps;
      strands.data.set(m.subarray(i-17,i),strands.size);
      strands.size+=17;
    }
  }
  function explorer(r,t){
    const {phase:p,power:v,run,seed}=r,king=r.key==='king',boy=r.boy;
    const breath=sin(2.38*t+seed)*(1-v),swing=cos(p)*v;
    const lean=v*(3+run*5),sway=1.6*v*sin(p)+(r.bank||0)*v*4;
    const hip=39+v*(1.35+2.1*run)*sin(p)**2,chest=hip+16+breath*.55;
    const blue=king?'#784cab':boy?'#116d78':'#f26154',leather='#fff7e9';
    for(const i of sides){
      const q=p+(i<0?PI:0);
      const stride=cos(q),stance=sin(q)>0;
      const reach=(stance?.72*stride+.28*(1-2*Math.acos(stride)/PI):stride)*v*(13+run*6);
      const recovery=max(0,-sin(q)),lift=recovery**1.45*v*(8+run*10);
      const heel=[i*6.6,5+lift,reach],pelvis=[i*6+sway,hip,0];
      // Bend a two-link leg at the knee rather than stretching a straight limb.
      const dy=hip-heel[1],length=hypot(reach,dy);
      const bend=sqrt(max(1,17.25**2-length*length*.25));
      const knee=[i*6.6+sway*.6,hip-dy*.5+bend*reach/length,reach*.5+bend*dy/length];
      if(boy){
        const hem=[i*6.4+sway*.72,knee[1]+5,knee[2]*.65];
        link(skin,pelvis,knee,4.35);
        link('#293b58',pelvis,hem,6.45);
        ball('#415a7b',...hem,6.6,2.35,6.5,0,1,-reach*.021);
        link(skin,knee,heel,3.9);
        ball(skin,...knee,4.04,5.1,4.05);
        ball('#fff4d2',heel[0],heel[1]+5,heel[2],4.55,5.55,4.7);
      }else{
        link('#17868b',pelvis,knee,4.95);
        link(leather,knee,heel,3.78);
        ball('#fff3dc',...knee,3.93,3.3,3.93);
      }
      const toe=reach+2.8,tilt=recovery*.52*v;
      ball(boy?'#fff6d9':'#622d38',heel[0],2+lift,toe,5.5,1.8,9.3,0,1,tilt);
      ball(boy?'#d75427':'#cc3357',heel[0],5+lift,toe,5.4,4.3,9.15,0,1,tilt);
      for(let j=0;j<2;j++)ball(leather,heel[0],8.9+lift-j*.65,toe+1+j*2.5,3.65,.72,.78);
    }
    if(boy){
      ball('#293b58',sway,hip,0,11.9,8,8.9);
    }else part('fabric','#168e94',sway,hip,0,17,10,14,0,1,.08*v);
    ball(blue,sway,chest-2,lean*.6,11.5,14,8.5,0,1,lean*.025);
    if(boy){
      ball(blue,sway,hip+6,lean*.43,12.1,7,9.2);
      ball('#fff1d3',sway,chest-3,lean*.63+6.5,5.3,11.7,3.55,0,1,lean*.033);
      for(const i of sides){
        link('#0f536b',[sway+i*5.2,chest+6,lean+7],[sway+i*4.3,hip+1,lean*.33+8],1.28);
        link('#f3d89a',[sway+i*5.1,chest+5,lean+8],[sway+i*4.2,hip+2,lean*.33+9],.48);
      }
      ball('#ffb32d',sway-8,chest-.7,lean*.68+6.6,2.3,2.4,1.24);
      ball(cream,sway-8,chest-.7,lean*.68+7.6,1.35,1.35,.5);
    }else{
      ball('#0c6267',sway,hip+7,1,11.7,2.2,9.5);
      ball(gold,sway,hip+7,10,3.9,3,1.1);
      ball('#109899',sway,hip+7,11,2.7,2.1,.66);
      ball(cream,sway-.7,hip+7.6,11.6,.88,.9,.44);
    }
    const bag=lean*.48-10+v*sin(p*2-.7)*.85;
    ball('#693423',sway,chest,bag,12,13,6);
    ball('#c47839',sway,chest,bag-3,11.6,12.5,5);
    ball('#ee9d54',sway,chest+4,bag-6.3,11,6,3);
    ball('#70341d',sway,chest-2,bag-8,2.9,5,1.6);
    ball(gold,sway,chest+.6,bag-9.6,2.1,2.1,.8);
    const neck=chest+11;
    ball(skin,sway,neck,lean,5,7,5);
    for(const i of sides){
      const x=i*7.6+sway,stride=-swing*i;
      link('#873d29',[x,chest+8,lean+4],[x,chest-5,lean*.6+7],1.28);
      ball(gold,x,chest-4,lean*.6+8,1.4);
      if(!boy)ball(cream,sway+i*4.5,neck-5,lean+6,5.4,3.4,3.8,i*.55,1,0);
      for(let j=0;j<3;j++)ball('#fac4ab',sway+i*7.65,chest+4-j*3.3,lean+5.65+j*.58,.54);
      const shoulder=[sway+i*11,chest+5,lean+stride*2];
      const elbow=[sway+i*15,chest-7+abs(stride)*3.7,lean+stride*11-3];
      const hand=[sway+i*(15.7-abs(stride)*3),chest-17+v*(4+run*6)+stride*6,lean+stride*17+3];
      link(blue,shoulder,elbow,5.1);
      link(skin,elbow,hand,3.3);
      ball(cream,...elbow,4.5,3.1,4.5);
      ball(skin,...hand,3.85,4.55,3.82);
      ball(skin,hand[0]-i*3,hand[1]+1,hand[2]+2,1.65,2.3,1.5);
    }
    const x=sway*1.16+.42*sin(t*1.73)*(1-v),y=neck+16.7+.42*v*sin(2*p-.67),z=lean+2;
    if(!boy)for(let j=0;j<2;j++)ball('#fff0c1',sway,chest+1-j*4,lean*.65+8.4,1.1);
    const tones=['#281713','#321d17','#3b231a','#351f1b','#41291e'];
    const cap=(a,b,d,w,h,r)=>{
      part('ink',tones[0],x+a,y+b,z+d,w,h,r);
      batch.ink.data[batch.ink.size-2]=16;
    };
    if(boy){
      cap(0,5,-5,18.46,17.45,17.31);
      cap(-1,16,-4,18.4,9.6,14.8);
    }else{
      cap(0,3,-4,18.9,18.6,17.7);
      cap(0,14,-5,18.5,10,15.3);
    }
    part('face','#ffc69b',x,y,z+3,boy?18.1:17.15,boy?17.3:18.45,16.8,0,1,-.34);
    batch.face.data[batch.face.size-2]=king?31:boy?30:32;
    for(const i of sides){
      ball(skin,x+i*(boy?17.32:17.2),y-1.7,z+5.5,4.36,5.44,3.42);
      ball('#d7714e',x+i*(boy?18.7:18.5),y-1.4,z+7.3,2.43,3.32,1.54);
      ball('#ffaf7c',x+i*(boy?18:17.8),y-2.2,z+8.54,1.41,1.8,.79);
      if(!boy)ball(gold,x+i*17,y-5,z+5,1.25);
    }
    // Wind, gait and turn inertia propagate from the tie down to the tips.
    const dt=min(.055,max(0,t-(r.hairTime??t)));r.hairTime=t;
    const state=r.hair??={x:0,y:0,dx:0,dy:0};
    const bank=r.bank||0;
    for(let i=0;i<3;i++){
      const step=dt/3;
      state.dx+=step*(128*(-bank*10+4*swing-state.x)-15*state.dx);
      state.dy+=step*(182*(sin(p*2-.7)*v*5-state.y)-14*state.dy);
      state.x+=state.dx*step;state.y+=state.dy*step;
    }
    if(!king&&!boy){
      const tie=[x-4,y+18,z-14];
      ball('#364983',...tie,5.4);
      // The root responds first. The free end follows with a damped delay.
      state.tip??=0;state.velocity??=0;
      state.trail??=0;state.speed??=0;
      for(let i=0;i<3;i++){
        const step=dt/3;
        state.velocity+=(66*(state.x-state.tip)-10*state.velocity)*step;
        state.tip+=state.velocity*step;
        state.speed+=(92*(v-state.trail)-14*state.speed)*step;
        state.trail+=state.speed*step;
      }
      const trail=state.trail;
      // Five linked cubics take each curl from the band through two
      // waves and a turned tip. Share tangents at the four joins.
      const along=(point,vec,k)=>point.map((n,i)=>n+vec[i]*k);
      for(let j=0;j<26;j++){
        const a=j*2.4,u=sin(a),w=cos(a),spread=j<5?.46:1.;
        const lag=state.tip+sin(t*1.82+u*.32)*1.18,drop=state.y+1.32*sin(t*2.1+w*.39);
        const width=j<15?3.81+.35*sin(j*2.4):j<22?1.64:.24;
        const dx=u*12*spread,dz=w*8.5*spread;
        // Sample a smooth wave and its derivative. The staggered phase
        // keeps bends from forming a single crease across the whole tail.
        const phase=.72*sin(1.7*j)+.18*sin(t*1.7+w);
        const point=k=>{
          const f=k/3,b=phase*(1-.66*(1-f)**2)+k*2.02,rate=2.02+.44*phase*(1-f);
          const pos=[x-4-7*(1-f)**2+dx+lag*f+3.68*cos(b),y+13-11.75*k+drop*f+2.65*u,
            z-26+dz-13*f*trail+3.42*sin(b)];
          const tangent=[((lag+14*(1-f))/3-3.68*rate*sin(b))/3,(-11.75+drop/3)/3,
            (3.42*rate*cos(b)-13*trail/3)/3];
          return {pos,tangent};
        };
        const col=tones[j%5];
        let prev=point(0);
        lock(col,tie,[x-7+dx*.48,y+32+w*3.5,z-16+dz*.55],
          along(prev.pos,prev.tangent,-2.95),prev.pos,width,3);
        for(let k=1;k<=3;k++){
          const next=point(k);
          lock(col,prev.pos,along(prev.pos,prev.tangent,1),
            along(next.pos,next.tangent,-1),next.pos,width,3+k);
          prev=next;
        }
        lock(col,prev.pos,along(prev.pos,prev.tangent,1.55),
          [x-6+1.38*dx+lag+phase*4,y-37+drop+5*w,z-29+dz-15*trail],
          [x-1+.86*dx+lag+6*phase,y-27+drop+6*sin(j*1.3),z-21+dz-14*trail],width,7);
      }
    }
    const wind=state.x*.21+.48*sin(2.2*t),bob=state.y*.18;
    // Looser tips lag behind turns and the vertical impulse of a stride.
    const tuft=(j,A,B,C,D,radius)=>{
      const at=([a,b,d])=>[x+a,y+b,z+d];
      const phase=D[0]*.058+D[2]*.07+j*.12;
      const dx=wind+.32*sin(t*2.25+phase),dy=bob+.23*sin(t*2.42+phase);
      const dz=-v*(1.4+.57*sin(p*2-phase));
      lock(tones[j%5],at(A),at(B),at([C[0]+dx*.4,C[1]+dy*.4,C[2]+dz*.33]),
        at([D[0]+dx,D[1]+dy,D[2]+dz]),radius);
    };
    if(!king&&!boy){
      // Sweep a continuous fan from the nape and temples to the band.
      for(const i of sides){
        for(let j=0;j<25;j++){
          const u=j/24,a=u*2.21-.66;
          const root=17*cos(a),elevation=6+15*sin(a);
          tuft(j,[i*root*.88,elevation,3+5*u],
            [i*root*1.46,elevation-6+15*u,-1],
            [i*root*1.25,6+20*u,-22],[-2+i*2,18,-14],2.73);
        }
        for(let j=0;j<12;j++){
          const u=j/11;
          tuft(j,[i*(14-12*u),-5-5*u,-6],
            [i*(20-15*u),-6-8*u,-16-5*u],[i*(16-13*u),12,-24],
            [-2+i*2,17,-15],2.62);
        }
      }
    }
    if(boy){
      // Spiral away from the cowlick in three overlapping tiers.
      for(let j=0;j<30;j++){
        const a=PI*(.52+.96*j/29),h=sin(a),d=cos(a),wave=sin(j*1.29);
        const point=(turn,rise,rad)=>[sin(a+turn)*rad,rise,cos(a+turn)*rad-4];
        tuft(j,[-3,19,-5],point(-.77,29+1.5*h,12),
          point(-.16,20+3*sin(3*a),24),point(.58,14+5*wave,23+1.6*wave),3.63);
        tuft(j,point(-.55,15+wave*2,12),point(-.43,17+3*wave,25),
          point(.09,4+wave*3,23),point(.45,9+4*sin(5*a)+3*wave,22+1.8*wave),2.75);
        tuft(j,point(-.39,13+wave*2,12),point(-.23,10+wave*3,22),
          point(.14,-3,19),point(.33,-7+sin(j)*1.7,11-d*2),2.18);
      }
      for(let j=0;j<11;j++){
        const a=j*TAU/11;
        const radial=(r,t,h)=>[-3+r*sin(a+t),h,-7+r*cos(a+t)];
        tuft(j,radial(1,0,20),radial(11,-1.06,30),radial(17,.22,26),radial(20,1.34,21+sin(a)*5),2.73);
      }
      // Short overturned ends behind the ears and above the nape.
      for(const i of sides)for(let j=0;j<10;j++){
        const u=j/9;
        tuft(j,[i*(10-u*8),15,-8],[i*(23-10*u),23,-11-u*10],
          [i*(23-13*u),6+u*3,-17-u*9],[i*(26-15*u),17+5*sin(j),-18-u*7],2.54-u);
        tuft(j,[i*(12-u*8),9,-12],[i*(24-u*15),10,-16-u*7],
          [i*(13-u*10),-5,-18-u*5],[i*(8-u*9),-7+sin(j)*2,-18],2.28);
      }
      // Rounded lift at the part. Tips curve back into the crown.
      for(let j=0;j<13;j++){
        const u=j/12;
        tuft(j,[-7+u*4,17,9-u*9],[-8,33+u*3,17-u*13],
          [12+9*u,20+5*u,19-u*14],[20+3*u,27-7*u+2.6*sin(j),9-u*17],3.55);
        tuft(j,[-6,17,9-u*7],[-16,25-u*3,14-u*7],[-22,11+7*u,9-13*u],
          [-23-u*2,18+3*cos(u*5)+sin(j)*2,4-u*12],3.12);
      }
      for(let j=0;j<9;j++){
        const u=j/8;
        tuft(j,[-5,18,10],[2+u*4,29,19],[12+u*2,17,21-u*2],
          [1+u*4,13+u*1.8,19-u*2],2.25-u*.94);
        tuft(j,[-6,17,9],[-16+u*4,25,17-u*9],[-18+u*7,32,4-u*8],
          [-8+u*8,31+1.5*sin(j*.7),-2-u*6],3.05-u*.7);
        tuft(j,[-5,18,9],[-4,34,17-u*9],[10+u*6,34-u*2,3-u*11],
          [15+u*4,23+sin(j)*3,-5-u*6],2.7-u*1.1);
      }
      // Blend the lifted front into the part with a second, shorter wave.
      for(let j=0;j<7;j++){
        const u=j/6;
        tuft(j,[-5,18,9],[0,34,20-u*6],[11,28+3*u,17-u*7],
          [17+u*3,23+u*3,6-u*6],2.36-u*.87);
        tuft(j,[-7,18,8],[-12,30,16-u*7],[-17,23,13-u*8],
          [-21+u*3,25+u*3,3-u*7],1.87-u*.65);
      }
      for(const i of sides){
        for(let j=0;j<9;j++){
          const u=j/8;
          tuft(j,[i*10,13,7],[i*21,16+u*5,10-u*4],
            [i*20,10+u*8,4-u*14],[i*(17+u*4),5+u*16,8-u*22],2.79);
        }
        for(let j=0;j<6;j++){
          tuft(j,[i*8,17,8],[i*16,23,13-j],[i*18,10+sin(j)*2,12-j*2],
            [i*(23+sin(j)),17+cos(j)*2,3-j],1.87);
        }
        link('#f7991c',[sway+i*8,neck-4,lean+2],[sway,chest+4,lean+10],2.75);
      }
      ball('#ffba31',sway,chest+3,lean+10,3.6,3,2.6);
      link('#f9951c',[sway,chest+3,lean+9],[sway+3,chest-3,lean+11],2.1);
      return;
    }
    // The centre part arches up from the hairline, then drops above each ear.
    for(const i of sides){
      for(let j=0;j<10;j++){
        const u=j/9;
        tuft(j,[1.85+i*.38,19.4,8-u*9],[2+i*(6+u*6),29.7+2*u+1.04*sin(j*.79),15-u*9],
          [i*(19+sin(j)),12+u*9+1.1*sin(j*.76),16-u*9],[i*18,4+u*8,4-u*14],3.35);
      }
      for(let j=0;j<5;j++){
        tuft(j,[1.7,18,9-j],[i*(4+j),26+j*.6,16-j*.6],[i*13,23-j,17-j],[i*18,9+j,10-j],2.18);
      }
      for(let j=0;j<8;j++){
        const u=j/7;
        tuft(j,[1,19,7],[i*(3+11*u),30-u*3,4],
          [i*(5+15*u),26-u*8,-11],[-4+i*3,17,-15],2.7);
      }
      // Follow the part over the crown, blending the two swept layers.
      for(let j=0;j<5;j++){
        tuft(j,[1.8,18,10-j*2],[2+i*3,27.6,11-j*2],
          [i*(11+j),25,8-j*2],[i*16,15,4-j*2],1.88);
      }
      tuft(2,[2,19,10],[i*8,28,17],[i*14,12,18],[i*19,10,8],2.35);
      for(let j=0;j<4;j++){
        tuft(j,[2,18.7,11],[i*(6+j),29-j*.56,18],[i*14,15-j*1.4,19],[i*19,9-j,9-j],.14+j*.055);
      }
      for(let j=0;j<6;j++){
        tuft(j,[1.7,17,9],[i*(6+j*.6),29,15],[i*16,13-j*.6,20],
          [i*(18+j*.3),5+j,10-j*.6],1.26-.21*j);
      }
      tuft(4,[1,20,11],[i*7,29,18],[i*15,12,20],[i*18,10,9],.46);
      for(let j=0;j<3;j++){
        const wave=wind*(.9+j*.25)+.46*sin(t*2.54+j*.8+i);
        const a=[x+i*(16.5+.67*j)+wave,y-6+j,z+12-j*.51];
        const w=.76-j*.29;
        lock(tones[j],[x+i*13,y+13,z+9],[x+i*(23+j),y+4,z+15],
          [a[0]-i*4,y-2+j,z+13],a,w,6);
        lock(tones[j],a,[a[0]+i*4,y-10+j,z+11],
          [x+i*12+wave*1.5,y-14+j,z+10],[x+i*(17+j*.72)+wave*1.7,y-20+j*1.91,z+9],w,7);
      }
    }
    if(king){
      for(let j=-8;j<=8;j++){
        const u=j/8,a=x+u*16;
        lock(tones[(j+9)%5],[x+u*11,y+16,z-5],
          [a,y+14,z-20],[a+3,y-4,z-22+7*u*u],
          [a+5+state.x*.24,y-12+3*sin(j),z-10-3*v],4.6);
      }
    }
    for(const i of sides)for(let j=0;j<4;j++){
      lock(tones[j],[x+i*11,y+16,z+4],[x+i*21,y+12,z+10],
        [x+i*16,y+4,z+12-j],[x+i*(15+j*.65)+state.x*.17,y-3+j*2,z+8+sin(t*2.1)],3.35-j*.65);
    }
    if(king){
      ball(gold,x,y+22,z,19,5,19);
      for(let j=0;j<8;j++)cone(gold,x+sin(j*PI/4)*15,y+27,z+cos(j*PI/4)*15,4,7);
    }else{
      for(let j=0;j<5;j++){
        const b=j*TAU/5;
        ball('#fff6d5',x-15+3.8*cos(b),y+18+3.8*sin(b),z+16+1.5*cos(b),2.68,4.05,1.25,cos(b),sin(b),.25);
      }
      ball('#ffae18',x-15,y+18,z+18,1.75);
      ball('#fff499',x-15,y+18.4,z+19,.86);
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
      try{
        const wet=['fish','seal','whale','dolphin','shark','crab','octopus','starfish','turtle','snake','frog','shrimp','insect','fly','bee','butterfly'].includes(r.key);
        const bird=['duck','rooster','chicken','chick','swan','goose','eagle','parrot','owl','bird'].includes(r.key);
        const material=wet?6:bird?5:['elephant','pig'].includes(r.key)?7:0;
        const addFuzz=()=>{
          const g=batch.fur,j=g.size-17;
          if(r.key!=='hedgehog'){
            const dst=batch.plume;
            if(dst.size+17>dst.data.length)return;
            dst.data.set(g.data.subarray(j,j+17),dst.size);
            dst.size+=17;
          }
        };
        function animalBall(color,x,y,z,w,h=w,d=w,...axis){
          ball(color,x,y,z,w,h,d,...axis);
          const g=max(w,h,d)<7?batch.accent:batch.fur;
          g.data[g.size-2]=material;
          if(material===0&&max(w,h,d)>=8&&min(w,h,d)>=6&&
            (color===palette[r.key]||r.key==='sheep'))addFuzz();
        }
        Wildlife.draw(r,t,palette[r.key],animalBall,cone,(id)=>{
          const g=batch.fur;
          g.data[g.size-2]=id;
          if(batch.plume.size)batch.plume.data[batch.plume.size-2]=id;
        },lock);
      }finally{inking=false;}
    }
  }
  function sample(r,t,palette){
    if(!enabled)return false;
    try{
      if(!mini){
        const tile=document.createElement('canvas');tile.width=tile.height=640;
        mini={tile,device:renderer(tile)};
        tile.addEventListener('webglcontextlost',e=>{e.preventDefault();mini=null;});
      }
      batch=mini.device.groups;
      origin(80,0,125/sky,1.34,r.angle);
      model(r,t,palette);
      mini.device.flush(160,160,t);
      const ctx=r.ctx;
      ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(mini.tile,0,0,ctx.canvas.width,ctx.canvas.height);
      return true;
    }catch(e){console.warn(e.stack);return false;}
  }
  let closeUp=false;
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
      const rect=terrain.getBoundingClientRect(),cam=camera.pan(rect,view);
      // Re-rasterize the geometry at a higher density for close-ups. Two
      // thresholds avoid reallocating the drawing buffer on each pinch event.
      if(cam.orbit[3]>1.7)closeUp=true;
      else if(cam.orbit[3]<1.47)closeUp=false;
      const density=min(max(devicePixelRatio||1,closeUp?3.25:2.25),4,3840/max(w,h),sqrt(6000000/(w*h)));
      const width=Math.round(w*density),height=Math.round(h*density);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      const zone=Number(map.dataset.zone||0);
      const layout=[zone,w,h,rect.x-view.x,rect.y-view.y,rect.width,rect.height];
      device.rebuild(layout.join('/'),()=>IslandLandscape.build({
        origin,box,ball,cone,link,part,material(id,param){
          const g=batch.ground;g.data[g.size-2]=-id;g.data[g.size-1]=param;
        }
      },...layout));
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
