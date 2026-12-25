// Delad shaderkod: terränghöjd, dimma, molnskuggor, himmel
export const COMMON = /* glsl */`
uniform highp sampler2D uHN, uHF; uniform sampler2D uNN, uNF, uNoise, uFogT; uniform highp sampler2D uShT;
uniform vec4 uNB, uFB; uniform sampler2D uTK; uniform vec4 uLk; uniform float uCalm; uniform vec3 uSp[3]; uniform vec2 uNS, uFS;
uniform vec3 uKeyDir, uFocus, uBike; uniform vec2 uCloudOff; uniform vec3 uCamp;
uniform float uTime, uWet, uSnowC, uRain, uWind, uCov, uFogD, uFogY, uFogS, uHaze, uKeyDim, uAlt, uRk, uGreen, uRed, uQ;
float hBil(highp sampler2D t, vec2 p, vec4 b, vec2 s){ vec2 q=clamp((p-b.xy)/b.z,vec2(0.),s-1.001); ivec2 i=ivec2(q); vec2 f=q-vec2(i);
  float a=texelFetch(t,i,0).r,c=texelFetch(t,i+ivec2(1,0),0).r,d=texelFetch(t,i+ivec2(0,1),0).r,e=texelFetch(t,i+ivec2(1,1),0).r;
  return mix(mix(a,c,f.x),mix(d,e,f.x),f.y); }
float nearW(vec2 p){ vec2 a=p-uNB.xy, b=uNB.xy+(uNS-1.)*uNB.z-p; return smoothstep(20.,400.,min(min(a.x,a.y),min(b.x,b.y))); }
vec4 surf(vec2 p){ float w=nearW(p); vec4 f=textureLod(uNF,((p-uFB.xy)/uFB.z+.5)/uFS,0.); f.z=60.;
  vec4 n=textureLod(uNN,((p-uNB.xy)/uNB.z+.5)/uNS,0.); return mix(f,n,w); }
vec2 tk(vec2 p){ vec2 t=textureLod(uTK,((p-uNB.xy)/uNB.z+.5)/uNS,0.).rg; return vec2((t.x-.5)*16.,(t.y-.5)*64.); }
float bare(vec2 p){ vec2 t=tk(p); float n=textureLod(uNoise,p/17.,0.).g-.5,m=textureLod(uNoise,p/4.3,0.).g-.5; float a=smoothstep(1.75,1.15,abs(t.x)+n*.8+m*.5)*(1.-.62*smoothstep(.42,.12,abs(t.x)+m*.4)); a=max(a,smoothstep(5.6,2.2,t.y+n*9.+m*3.)*step(t.y,28.)); for(int i=0;i<3;i++)a=max(a,smoothstep(1.,.62,distance(p,uSp[i].xy)/max(uSp[i].z,.1)+n*.55+m*.22)*step(.5,uSp[i].z)); return a; }
float flatK(vec2 p){ vec2 t=tk(p); float k=1.-.80*smoothstep(10.,3.5,t.y); k*=1.-.75*smoothstep(4.5,1.6,abs(t.x)); for(int i=0;i<3;i++)k*=1.-.8*step(.5,uSp[i].z)*smoothstep(1.35,.75,distance(p,uSp[i].xy)/max(uSp[i].z,.1)); return k; }
float micro(vec2 p){ return ((textureLod(uNoise,p/41.,0.).r-.5)*1.5+(textureLod(uNoise,p/9.3,0.).g-.5)*.60)*flatK(p); }
float terrH(vec2 p){ float w=nearW(p); float h=0.; if(w<1.)h+=(1.-w)*hBil(uHF,p,uFB,uFS); if(w>0.)h+=w*hBil(uHN,p,uNB,uNS); return h; }
float weather(vec2 p){ vec2 q=(p+uCloudOff)/14000.; return textureLod(uNoise,q,0.).r*.7+textureLod(uNoise,q*3.1+.37,0.).r*.3; }
float cloudSh(vec2 p,float y){ vec2 q=p+uKeyDir.xz/max(uKeyDir.y,.12)*(1700.);
#if defined(TIER) && TIER<1
  float c=textureLod(uNoise,(q+uCloudOff)/14000.,0.).r*.7+.15;
#else
  float c=weather(q)+(textureLod(uNoise,(q+uCloudOff)/2300.,0.).g-.5)*.22;
#endif
  return 1.-.86*smoothstep(1.04-uCov*.86,1.16-uCov*.80,c+.02); }
float campK(vec2 p){ return smoothstep(uCamp.z*.86,uCamp.z*1.15+.001,distance(p,uCamp.xy)); }
vec3 macroTint(vec2 p,float y){ float a=textureLod(uNoise,p/730.,0.).r,b=textureLod(uNoise,p/118.+.3,0.).r,c=textureLod(uNoise,p/33.,0.).g;
  vec3 t=mix(vec3(.80,.86,.62),vec3(1.22,.98,.60),smoothstep(.36,.62,a)); t=mix(t,vec3(1.28,.62,.38),smoothstep(.52,.72,b)*.75*uRed); t=mix(t,t*vec3(.52,.98,.55)+vec3(.02,.07,.0),uGreen*.78); 
  t=mix(t,vec3(.62,.72,.50),smoothstep(.55,.32,c)*.6); return t*mix(1.,.86,smoothstep(850.,1050.,y)); }
`;
export const HEATH = /* glsl */`
// fotad hed färgad efter årstid och växtlighet
vec3 heath2(vec3 c,float far_,float a,float b,float d,float e,float lj0){ float l=dot(c,vec3(.33,.5,.17));
  float gm=smoothstep(.03,.30,(c.g-c.r*.9)/max(c.g,.01)); c=c*vec3(.98,.95,.90);
  float dry=smoothstep(.38,.60,b*.55+d*.45+(a-.5)*.5); vec3 grass=mix(c,l*vec3(1.20,1.0,.46),dry*mix(.22,.60,far_)); 
  float ris=smoothstep(.56,.68,d*.5+e*.35+(1.-b)*.2); grass=mix(grass,l*vec3(.60,.62,.26),ris*mix(.30,.75,far_));
  { float lj=lj0*.55+e*.45; grass=mix(grass,l*mix(vec3(1.02,.50,.30),vec3(.62,.42,.30),b),smoothstep(.54,.68,lj)*.62*mix(.30,.70,far_)); }
  vec3 aut=mix(l*vec3(1.50,1.05,.50),l*vec3(1.35,.60,.30),smoothstep(.45,.66,b*.5+e*.5)); aut=mix(aut,l*vec3(.70,.62,.36),ris*.6); vec3 bro=l*mix(vec3(1.15,.98,.68),vec3(.80,.72,.52),ris);
  vec3 o=mix(bro,aut*mix(.8,1.1,gm),uRed); o=mix(o,grass,uGreen); o=mix(vec3(dot(o,vec3(.33,.5,.17))),o,mix(1.,.80,uGreen)); return o*(.31+.36*a)*mix(1.10,.72,ris*far_)*mix(vec3(1.),vec3(.90,.945,.80),uGreen); }
vec3 heath(vec3 c,vec2 p,float far_){ return heath2(c,far_,textureLod(uNoise,p/730.,0.).r,textureLod(uNoise,p/118.+.3,0.).r,textureLod(uNoise,p/33.,0.).g,textureLod(uNoise,p/7.3+.2,far_*4.).g,textureLod(uNoise,p/19.+.61,far_*2.).g); }
`;
export const FRAG = /* glsl */`
varying vec3 vW; float gSh=1.;
vec3 bumpH(vec3 N,vec3 vp,float h){ vec3 sx=dFdx(vp),sy=dFdy(vp),R1=cross(sy,N),R2=cross(N,sx); float det=dot(sx,R1)*(gl_FrontFacing?1.:-1.); vec3 g=sign(det)*(dFdx(h)*R1+dFdy(h)*R2); return normalize(abs(det)*N-g); }
float sceneSh(vec3 w){ vec2 uv=((w.xz-uFB.xy)/uFB.z+.5)/uFS; float s=texture2D(uShT,uv).r; return smoothstep(-14.,5.,w.y-s)*cloudSh(w.xz,w.y)*uKeyDim; }
vec3 fogColor(vec3 d){ return textureLod(uFogT,vec2(atan(d.x,d.z)/6.2831853+.5,sqrt(clamp(d.y,0.,1.))*.9+.05),0.).rgb; }
vec3 applyFog(vec3 c,vec3 w){ vec3 v=w-cameraPosition; float d=length(v); vec3 r=v/max(d,1e-3);
  vec3 b=vec3(5.8,13.5,33.1)*1.05e-6+uHaze*1.15e-5; float k=v.y/uFogS; float in_=abs(k)<1e-3?1.:(1.-exp(-k))/k;
#if TIER<1
  float n=1.;
#else
  float n=.45+1.1*textureLod(uNoise,(cameraPosition.xz+r.xz*min(d,260.)+uCloudOff*.55)/620.,0.).r;
#endif
  float od=min(uFogD*exp(clamp(-(cameraPosition.y-uFogY)/uFogS,-20.,3.))*d*in_*n,30.);
  vec3 T=exp(-(b*d+od)); return c*T+fogColor(r)*(1.-T); }
`;
export const ATMO = /* glsl */`
const float RE=6360e3, RA=6420e3; const vec3 BR=vec3(5.8,13.5,33.1)*1e-6; const vec3 BO=vec3(.65,1.881,.085)*1.3e-6;
float ray(vec3 o,vec3 d,float R){ float b=dot(o,d),c=dot(o,o)-R*R,h=b*b-c; return h<0.?-1.:-b+sqrt(h); }
vec3 atmo(vec3 d,vec3 s,float turb,float I){ vec3 o=vec3(0.,RE+900.,0.); d.y=max(d.y,.002); d=normalize(d); float L=ray(o,d,RA); const int N=14; 
  float mu=dot(d,s),pr=.0597*(1.+mu*mu),g=.78,pm=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)); float bm=4.2e-6*turb;
  vec3 sR=vec3(0.),sM=vec3(0.),ms=vec3(0.); float oR=0.,oM=0.,oO=0.,t0=0.;
  for(int i=0;i<N;i++){ float t1=L*pow(float(i+1)/float(N),2.2),dt=t1-t0; vec3 p=o+d*(t0+dt*.5); t0=t1; float h=length(p)-RE,eR=exp(-h/8e3)*dt,eM=exp(-h/1200.)*dt,eO=max(0.,1.-abs(h-25e3)/15e3)*dt; oR+=eR;oM+=eM;oO+=eO;
    float up=dot(normalize(p),s); float H=length(p); float hz=-sqrt(max(0.,1.-RE*RE/(H*H))); float vis=smoothstep(hz-.012,hz+.012,up);
    float l=ray(p,s,RA)/5.,lR=0.,lM=0.,lO=0.; for(int j=0;j<5;j++){ float q=length(p+s*l*(float(j)+.5))-RE; q=max(q,0.); lR+=exp(-q/8e3)*l; lM+=exp(-q/1200.)*l; lO+=max(0.,1.-abs(q-25e3)/15e3)*l; }
    vec3 T=exp(-(BR*(oR+lR)+bm*1.1*(oM+lM)+BO*(oO+lO)))*vis; sR+=T*eR; sM+=T*eM; 
    ms+=exp(-(BR*oR+bm*oM))*(BR*eR+bm*eM)*exp(-BR*lR*.35-BO*lO)*smoothstep(-.22,.25,up)*vec3(.9,1.,1.1); }
  return I*(sR*BR*pr+sM*bm*pm+ms*.030); }
`;
export const PANO = /* glsl */`
precision highp float; precision highp sampler3D; varying vec2 vUv; uniform sampler3D uVol; uniform vec3 uSun,uKeyC,uAmb; uniform float uTurb,uNight,uAur,uStorm;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
const float CB=1500.,CT=3300.;
float gL; float dens(vec3 p,bool hi){ float h=(p.y-CB)/(CT-CB); if(h<0.||h>1.)return 0.; float w=weather(p.xz); vec3 q=p+vec3(uCloudOff.x,0.,uCloudOff.y);
  float th=1.10-uCov*.86-max(0.,uCov-.74)*2.2-.28*smoothstep(2200.,9000.,length(p.xz))*smoothstep(.30,.38,uCov)*smoothstep(.62,.45,uCov); float shape=smoothstep(0.,.10,h)*smoothstep(1.,.25+.5*uCov,h);
  float b=mix(texture(uVol,q/vec3(5200.,4200.,5200.)).r,texture(uVol,q/vec3(2100.,1900.,2100.)+.4).r,.28); float d=(w+ (b-.5)*.62 -th -h*mix(.66,.30,smoothstep(.40,.55,uCov))*(1.-smoothstep(.55,.9,uCov))-.045*smoothstep(.45,.36,uCov))*mix(1.7,3.0,gL)*shape; if(d<=0.)return 0.;
  float e=texture(uVol,q/1150.+vec3(0.,uTime*.0006,0.)).g; d-=mix(.30,e,gL)*.62*(1.-min(d,1.)*.75); if(hi&&d>0.){ d-=mix(.4,texture(uVol,q/390.).g,gL*gL)*.13*(1.-min(d,1.)); }
  return clamp(d,0.,1.); }
vec3 aurora(vec3 d){ vec3 c=vec3(0.); for(int i=0;i<18;i++){ float t=(float(i)+hash(d.xz*913.))/18.; float a=1.+t*t*2.2; vec2 p=d.xz/(d.y+.12)*a*.9; 
   float n=textureLod(uNoise,p*.055+vec2(uTime*.0011,uTime*.0004),0.).r; float m=textureLod(uNoise,p*vec2(.35,.09)+uTime*.004,0.).g; float r=pow(clamp(1.-abs(n-.5)*15.,0.,1.),1.6)*(.35+m);
   c+=r*mix(vec3(.12,1.,.42),vec3(.62,.18,.75),smoothstep(.25,1.,t))*exp(-t*2.1); } return c*.0062*smoothstep(.02,.28,d.y); }
void main(){ float az=(vUv.x-.5)*6.2831853, el=vUv.y*vUv.y*1.5707963; vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));
  vec3 sky=atmo(d,uSun,uTurb,20.); sky+=vec3(.0010,.0017,.0034)*uNight*(1.+.6*exp(-d.y*5.)); float mm=max(dot(d,uKeyDir),0.); if(uNight>.5)sky+=vec3(.5,.62,.9)*(.004*pow(mm,18.)+.0016*pow(mm,3.));
  vec2 cp=d.xz/(d.y+.16)*5200.; cp=mat2(.82,.57,-.57,.82)*cp+uCloudOff*1.4; cp+=(textureLod(uNoise,cp/90000.+.2,3.).rg-.5)*vec2(900.,2200.); float cm=textureLod(uNoise,cp/47000.+.6,1.).r; float ci=textureLod(uNoise,cp/vec2(70000.,11000.),1.).r*.5+textureLod(uNoise,cp/vec2(39000.,4700.)+.3,1.).g*.32+textureLod(uNoise,cp/vec2(17000.,1900.),0.).g*.18; ci=smoothstep(.36,.80,ci)*smoothstep(.40,.66,cm); ci*=smoothstep(.02,.2,d.y)*.5*mix(.15,1.,smoothstep(.07,.36,uCov))*(1.-.80*smoothstep(.36,.39,uCov)*smoothstep(.45,.40,uCov));
  vec3 cicol=uKeyC*(.10+.30*pow(mm,6.))+uAmb*.8; sky=mix(sky,cicol,ci*.55); if(uAur>.01)sky+=aurora(d)*uAur;
  float R=RE; vec3 o=vec3(0.,850.,0.); float dy=max(d.y,.004); float t0=(-R*dy+sqrt(R*R*dy*dy+2.*R*(CB-o.y))),t1=(-R*dy+sqrt(R*R*dy*dy+2.*R*(CT-o.y)));
  float T=1.; vec3 L=vec3(0.); float dist=0.,ws=0.; 
  if(t0<70000.){ t1=min(t1,t0+12000.); const int N=72; float st=(t1-t0)/float(N),t=t0+st*(.35+.3*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))); gL=exp(-max(t0-6000.,0.)/9000.);
    float g1=.72,g2=-.18; float ph=mix(.0796*(1.-g1*g1)/pow(1.+g1*g1-2.*g1*dot(d,uKeyDir),1.5),.0796*(1.-g2*g2)/pow(1.+g2*g2-2.*g2*dot(d,uKeyDir),1.5),.42);
    for(int i=0;i<N;i++){ vec3 p=o+d*t; p.y+=t*t/(2.*R); float de=dens(p,true); if(de>.004){ float ls=70.,od=0.; vec3 q=p; for(int j=0;j<5;j++){ q+=uKeyDir*ls; od+=dens(q,false)*ls; ls*=1.75; }
        float sg=.030; float h=(p.y-CB)/(CT-CB); float sun=exp(-od*sg)+.42*exp(-od*sg*.22)+.16*exp(-od*sg*.06); float pw=1.-.55*exp(-de*9.);
        vec3 S=uKeyC*sun*(ph*3.0+.045)*pw+uAmb*(.34+.80*h)*(1.-.45*uStorm*(1.-h)); float a=1.-exp(-de*sg*st); L+=T*a*S; ws+=T*a; dist+=T*a*t; T*=1.-a; if(T<.015)break; }
      t+=st; } }
  if(ws>.001){ dist/=ws; float f=exp(-dist/(uTurb>4.?17000.:34000.)); L=L*f+sky*(1.-f)*ws; }
  T=mix(T,1.,0.); vec3 c=sky*T+L; gl_FragColor=vec4(max(c,0.),T*(1.-ci*.6)); }
`;
