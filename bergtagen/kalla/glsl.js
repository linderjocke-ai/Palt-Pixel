// Delad shaderkod: terränghöjd, dimma, molnskuggor, himmel
export const COMMON = /* glsl */`
uniform highp sampler2D uHN, uHF; uniform sampler2D uNN, uNF, uNoise, uFogT; uniform highp sampler2D uShT;
uniform vec4 uNB, uFB; uniform sampler2D uTK, uTF; uniform vec3 uTB[3]; uniform vec4 uLk; uniform float uCalm; uniform vec3 uSp[3]; uniform vec2 uNS, uFS;
uniform vec3 uKeyDir, uFocus, uBike; uniform vec2 uCloudOff; uniform vec3 uCamp;
uniform float uTime, uWet, uSnowC, uRain, uWind, uCov, uFogD, uFogY, uFogS, uHaze, uKeyDim, uAlt, uRk, uGreen, uRed, uQ, uSL, uSk;
float hBil(highp sampler2D t, vec2 p, vec4 b, vec2 s){ vec2 q=clamp((p-b.xy)/b.z,vec2(0.),s-1.001); ivec2 i=ivec2(q); vec2 f=q-vec2(i);
  float a=texelFetch(t,i,0).r,c=texelFetch(t,i+ivec2(1,0),0).r,d=texelFetch(t,i+ivec2(0,1),0).r,e=texelFetch(t,i+ivec2(1,1),0).r;
  return mix(mix(a,c,f.x),mix(d,e,f.x),f.y); }
float nearW(vec2 p){ vec2 a=p-uNB.xy, b=uNB.xy+(uNS-1.)*uNB.z-p; return smoothstep(20.,400.,min(min(a.x,a.y),min(b.x,b.y))); }
vec4 surf(vec2 p){ float w=nearW(p); vec4 f=textureLod(uNF,((p-uFB.xy)/uFB.z+.5)/uFS,0.); f.z=60.;
  vec4 n=textureLod(uNN,((p-uNB.xy)/uNB.z+.5)/uNS,0.); return mix(f,n,w); }
vec2 tk(vec2 p){ vec2 t=textureLod(uTK,((p-uNB.xy)/uNB.z+.5)/uNS,0.).rg; float x=8.; for(int i=0;i<3;i++){ vec2 q=(p-uTB[i].xy)/uTB[i].z; if(q.x>.004&&q.y>.004&&q.x<.996&&q.y<.996) x=min(x,textureLod(uTF,vec2((q.x+float(i))/3.,q.y),0.).r*8.); } return vec2(x,(t.y-.5)*64.); }
float bare(vec2 p){ vec2 t=tk(p); float n=textureLod(uNoise,p/17.,0.).g-.5,m=textureLod(uNoise,p/4.3,0.).g-.5; float a=smoothstep(1.35,1.0,abs(t.x)+n*.45+m*.4)*(1.-.66*smoothstep(.46,.16,abs(t.x)+m*.4)); a=max(a,smoothstep(2.3,1.1,t.y+n*3.+m*1.6)*step(t.y,28.)); for(int i=0;i<3;i++)a=max(a,smoothstep(1.,.62,distance(p,uSp[i].xy)/max(uSp[i].z*.36,.1)+n*.55+m*.22)*step(.5,uSp[i].z)); return a; }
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
