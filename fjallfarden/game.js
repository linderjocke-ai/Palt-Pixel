import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {COMMON,FRAG,ATMO,PANO} from './glsl.js';
import {makeCamp} from './camp.js';
const $=s=>document.querySelector(s), TEST=!!window.__TEST, V3=THREE.Vector3;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt));

/* ===== data ===== */
const loadImg=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=u});
const loader=new GLTFLoader();
const [road,hImg,bikeG,propG,manG,campG,...tx]=await Promise.all([fetch('road.json').then(r=>r.json()),loadImg('h.png'),loader.loadAsync('bike.glb'),loader.loadAsync('props.glb'),loader.loadAsync('man.glb'),loader.loadAsync('camp.glb'),
  ...['t_heath','n_heath','t_gravel','n_gravel','t_asphalt','n_asphalt','t_rock','n_rock'].map(n=>loadImg(n+'.jpg'))]);
const {W:BW,H:BH,C:BC,x0:BX,z0:BZ}=road;
const base=new Float32Array(BW*BH);
{const c=document.createElement('canvas');c.width=BW;c.height=BH;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(hImg,0,0);const d=x.getImageData(0,0,BW,BH).data;for(let i=0;i<base.length;i++)base[i]=(d[i*4]*256+d[i*4+1])/40+300}
// tileable noise
let seed=1234567;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const NS=512,nz=new Uint8Array(NS*NS*4);
{const lat=p=>{const g=new Float32Array(p*p).map(()=>rnd());return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,h=y-j,u=f*f*f*(f*(f*6-15)+10),v=h*h*h*(h*(h*6-15)+10),q=(a,b)=>g[((b%p+p)%p)*p+(a%p+p)%p];return mix(mix(q(i,j),q(i+1,j),u),mix(q(i,j+1),q(i+1,j+1),u),v)}};
 const mk=(ps,g)=>{const L=ps.map(p=>[lat(p),p]);const o=new Float32Array(NS*NS);let lo=9,hi=-9;for(let y=0;y<NS;y++)for(let x=0;x<NS;x++){let s=0,a=1;for(const[l,p]of L){s+=a*l(x/NS*p,y/NS*p);a*=g}o[y*NS+x]=s;lo=Math.min(lo,s);hi=Math.max(hi,s)}return o.map(v=>(v-lo)/(hi-lo))};
 const A=mk([5,10,20,40,80,160],.5),B=mk([12,24,48,96,192],.62);for(let i=0;i<NS*NS;i++){nz[i*4]=A[i]*255;nz[i*4+1]=B[i]*255;nz[i*4+2]=rnd()*255;nz[i*4+3]=rnd()*255}}
const nzS=(x,y,ch)=>{x=((x%1)+1)%1*NS-.5;y=((y%1)+1)%1*NS-.5;const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,q=(a,b)=>nz[(((b+NS)%NS)*NS+(a+NS)%NS)*4+ch]/255;return mix(mix(q(i,j),q(i+1,j),f),mix(q(i,j+1),q(i+1,j+1),f),g)};
const hBase=(x,z)=>{const u=clamp((x-BX)/BC,1,BW-3),v=clamp((z-BZ)/BC,1,BH-3),i=u|0,j=v|0,f=u-i,g=v-j;
  const c=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));const r=k=>{const o=(j+k)*BW+i;return c(base[o-1],base[o],base[o+1],base[o+2],f)};return c(r(-1),r(0),r(1),r(2),g)};

/* ===== väg ===== */
const RD=4,R0=road.road,nR=(R0.length-2)*2,RX=new Float32Array(nR),RY=new Float32Array(nR),RZ=new Float32Array(nR),TXx=new Float32Array(nR),TZz=new Float32Array(nR),KK=new Float32Array(nR);
{const c=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));for(let i=0;i<nR;i++){const k=i>>1,t=(i&1)/2,q=n=>R0[clamp(k+n,0,R0.length-1)];RX[i]=c(q(-1)[0],q(0)[0],q(1)[0],q(2)[0],t);RY[i]=c(q(-1)[1],q(0)[1],q(1)[1],q(2)[1],t);RZ[i]=c(q(-1)[2],q(0)[2],q(1)[2],q(2)[2],t)}
 for(let i=0;i<nR;i++){const a=Math.max(0,i-1),b=Math.min(nR-1,i+1),x=RX[b]-RX[a],z=RZ[b]-RZ[a],l=Math.hypot(x,z);TXx[i]=x/l;TZz[i]=z/l}
 for(let i=2;i<nR-2;i++){const a=Math.atan2(TXx[i-2],TZz[i-2]),b=Math.atan2(TXx[i+2],TZz[i+2]);KK[i]=-Math.atan2(Math.sin(b-a),Math.cos(b-a))/(4*RD)}}
const roadLen=(nR-1)*RD;
const roadAt=s=>{const u=clamp(s/RD,0,nR-1.001),i=u|0,f=u-i,l=A=>mix(A[i],A[i+1],f);return{x:l(RX),y:l(RY),z:l(RZ),tx:l(TXx),tz:l(TZz),k:l(KK),g:(RY[Math.min(nR-1,i+3)]-RY[Math.max(0,i-3)])/(6*RD)}};

/* ===== detaljerat höjdfält runt vägen ===== */
const NC=8;let bx0=1e9,bx1=-1e9,bz0=1e9,bz1=-1e9;for(let i=0;i<nR;i++){bx0=Math.min(bx0,RX[i]);bx1=Math.max(bx1,RX[i]);bz0=Math.min(bz0,RZ[i]);bz1=Math.max(bz1,RZ[i])}
bx0-=1300;bz0-=1300;const NW=Math.ceil((bx1+1300-bx0)/NC),NH=Math.ceil((bz1+1300-bz0)/NC),HN=new Float32Array(NW*NH),RDs=new Float32Array(NW*NH).fill(60),RHs=new Float32Array(NW*NH);
// tjärnar vid vägen
const tarns=[];for(const[s,o,r]of[[1500,150,95],[3350,-190,120],[5200,260,160],[6900,-150,80],[8300,210,140],[10100,-230,130],[11500,150,75]]){const p=roadAt(s),x=p.x-p.tz*o,z=p.z+p.tx*o;let lv=1e9;for(let a=0;a<12;a++)lv=Math.min(lv,hBase(x+Math.cos(a/12*6.28)*r*.8,z+Math.sin(a/12*6.28)*r*.8));lv=Math.min(lv-.4,p.y-1.6);tarns.push([x,z,r,lv])}
for(let i=0;i<nR;i++){const cx=Math.round((RX[i]-bx0)/NC),cz=Math.round((RZ[i]-bz0)/NC);for(let b=-8;b<=8;b++)for(let a=-8;a<=8;a++){const X=cx+a,Z=cz+b;if(X<0||Z<0||X>=NW||Z>=NH)continue;const dx=bx0+X*NC-RX[i],dz=bz0+Z*NC-RZ[i],d=Math.hypot(dx,dz),o=Z*NW+X;if(d<Math.abs(RDs[o])){RDs[o]=(dx*-TZz[i]+dz*TXx[i])>0?d:-d;RHs[o]=RY[i]}}}
for(let j=0;j<NH;j++)for(let i=0;i<NW;i++){const x=bx0+i*NC,z=bz0+j*NC,o=j*NW+i;let h=hBase(x,z);
  const e=(j%4===0&&i%4===0)||1;const sl=Math.abs(hBase(x+40,z)-h)+Math.abs(hBase(x,z+40)-h),k=clamp(.25+sl/16,.25,1.5);
  h+=((nzS(x/1900,z/1900,0)-.5)*26+(nzS(x/610,z/610,0)-.5)*13+(1-Math.abs(nzS(x/950+.4,z/950,1)*2-1)-.6)*9)*k;
  for(const[tx_,tz_,r,lv]of tarns){const dx=x-tx_,dz=z-tz_,d=Math.hypot(dx,dz);if(d<r*3){const a=Math.atan2(dz,dx),q=d/(r*(1+.22*Math.sin(a*2+tx_)+.13*Math.sin(a*3+tz_)+.08*Math.sin(a*5)));h=mix(Math.min(lv-3.5+q*3.4,lv+2),h,ss(.95,2.3,q));if(q>1.02)h=Math.max(h,lv+.5*Math.min(1,(q-1)*2.5))}}
  const d=Math.abs(RDs[o]);if(d<59)h=mix(RHs[o]-.34,h,ss(11,56,d));HN[o]=h}
const hN=(x,z)=>{const u=(x-bx0)/NC,v=(z-bz0)/NC;if(u<0||v<0||u>=NW-1||v>=NH-1)return hBase(x,z);const i=u|0,j=v|0,f=u-i,g=v-j,o=j*NW+i;return mix(mix(HN[o],HN[o+1],f),mix(HN[o+NW],HN[o+NW+1],f),g)};
const half=THREE.DataUtils.toHalfFloat;
const ftex=(d,w,h)=>{const t=new THREE.DataTexture(d,w,h,THREE.RedFormat,THREE.FloatType);t.needsUpdate=true;return t};
const ntex=(H,w,h,c,rd)=>{const o=new Uint16Array(w*h*4),q=(i,j)=>H[clamp(j,0,h-1)*w+clamp(i,0,w-1)];for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;o[k*4]=half((q(i+1,j)-q(i-1,j))/(2*c));o[k*4+1]=half((q(i,j+1)-q(i,j-1))/(2*c));o[k*4+2]=half(rd?rd[k]:60);const s=c<20?4:1;o[k*4+3]=half((q(i+s,j)+q(i-s,j)+q(i,j+s)+q(i,j-s)-4*H[k])/(4*s*c)*4)}
  const t=new THREE.DataTexture(o,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
const noiseT=new THREE.DataTexture(nz,NS,NS,THREE.RGBAFormat);noiseT.wrapS=noiseT.wrapT=THREE.RepeatWrapping;noiseT.magFilter=THREE.LinearFilter;noiseT.minFilter=THREE.LinearMipmapLinearFilter;noiseT.generateMipmaps=true;noiseT.needsUpdate=true;
// molnvolym
const VS=TEST?48:64,vol=new Uint8Array(VS**3*2);{const val=p=>{const g=new Float32Array(p*p*p).map(()=>rnd());return(x,y,z)=>{const i=x|0,j=y|0,k=z|0;let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const q=(a,b,c)=>g[((c%p)*p+b%p)*p+a%p];return mix(mix(mix(q(i,j,k),q(i+1,j,k),u),mix(q(i,j+1,k),q(i+1,j+1,k),u),v),mix(mix(q(i,j,k+1),q(i+1,j,k+1),u),mix(q(i,j+1,k+1),q(i+1,j+1,k+1),u),v),w)}};
 const wor=p=>{const g=new Float32Array(p*p*p*3).map(()=>rnd());return(x,y,z)=>{const i=x|0,j=y|0,k=z|0;let m=9;for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=i+a,Y=j+b,Z=k+c,o=((((Z+p)%p)*p+(Y+p)%p)*p+(X+p)%p)*3,dx=X+g[o]-x,dy=Y+g[o+1]-y,dz=Z+g[o+2]-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d}return Math.sqrt(m)}};
 const P=[val(4),val(8),val(16)],Wo=[wor(4),wor(8),wor(14)];let o=0;for(let z=0;z<VS;z++)for(let y=0;y<VS;y++)for(let x=0;x<VS;x++){const u=x/VS,v=y/VS,w=z/VS;const p=P[0](u*4,v*4,w*4)*.55+P[1](u*8,v*8,w*8)*.3+P[2](u*16,v*16,w*16)*.15,w1=1-Wo[0](u*4,v*4,w*4),w2=Wo[1](u*8,v*8,w*8),w3=Wo[2](u*14,v*14,w*14);vol[o++]=clamp(p*.75+w1*.5-.12)*255;vol[o++]=clamp((w2*.62+w3*.38)*.95)*255}}
const volT=new THREE.Data3DTexture(vol,VS,VS,VS);volT.format=THREE.RGFormat;volT.wrapS=volT.wrapT=volT.wrapR=THREE.RepeatWrapping;volT.magFilter=volT.minFilter=THREE.LinearFilter;volT.unpackAlignment=1;volT.needsUpdate=true;

/* ===== renderare ===== */
const ren=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance'});
ren.toneMapping=THREE.NoToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.info.autoReset=true;
const maxA=ren.capabilities.getMaxAnisotropy();
const T=tx.map((im,i)=>{const t=new THREE.Texture(im);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,maxA);if(i%2===0)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t});
const RTo={type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{...RTo,...o});
const shRT=rt(TEST?384:768,TEST?320:640),fogRT=rt(64,16,{wrapS:THREE.RepeatWrapping});
const PW=TEST?2048:3072,PH=TEST?512:768,pano=[0,1,2].map(()=>rt(PW,PH,{wrapS:THREE.RepeatWrapping}));
const u=v=>({value:v});
const U={uHN:u(ftex(HN,NW,NH)),uHF:u(ftex(base,BW,BH)),uNN:u(ntex(HN,NW,NH,NC,RDs)),uNF:u(ntex(base,BW,BH,BC)),uNoise:u(noiseT),uFogT:u(fogRT.texture),uShT:u(shRT.texture),
 uNB:u(new THREE.Vector4(bx0,bz0,NC,0)),uFB:u(new THREE.Vector4(BX,BZ,BC,0)),uNS:u(new THREE.Vector2(NW,NH)),uFS:u(new THREE.Vector2(BW,BH)),
 uKeyDir:u(new V3(0,1,0)),uFocus:u(new V3()),uBike:u(new V3()),uCloudOff:u(new THREE.Vector2(3000,1200)),uTime:u(0),uWet:u(0),uSnowC:u(0),uRain:u(0),uWind:u(.4),uCov:u(.4),uFogD:u(0),uFogY:u(760),uFogS:u(70),uHaze:u(1),uKeyDim:u(1),uCamp:u(new V3(0,0,0))};
const LFB=THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= sceneSh(vW);');
function patch(m,o={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.u||{});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;\n'+COMMON+(o.vp||'')).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(o.vn||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.v||'')).replace('#include <fog_vertex>','vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+COMMON+FRAG+(o.fp||'')).replace('#include <map_fragment>','#include <map_fragment>\n'+(o.f||'')).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.fr||'')).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(o.fn||'')).replace('#include <lights_fragment_begin>',LFB).replace('#include <fog_fragment>','gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vW);')};m.customProgramCacheKey=()=>o.key||'p';return m}

const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.35,45000);
const key=new THREE.DirectionalLight('#fff',3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);{const c=key.shadow.camera;c.left=c.bottom=-26;c.right=c.top=26;c.near=1;c.far=260}key.shadow.bias=-.0004;key.shadow.normalBias=.03;scene.add(key,key.target);

/* ===== mark ===== */
const TERR={key:'terr',u:{tH:u(T[0]),nH:u(T[1]),tG:u(T[2]),nG:u(T[3]),tR:u(T[6]),nR:u(T[7])},
 v:`vec2 lp=position.xz; float ed=smoothstep(.72,.94,max(abs(lp.x),abs(lp.y))/48.); lp-=fract(lp*.5)*2.*ed; vec2 wp=(modelMatrix*vec4(lp.x,0.,lp.y,1.)).xz; float cs=modelMatrix[0][0];
  float hh=terrH(wp); if(cs<12.){ float rd=abs(surf(wp).z); hh+=micro(wp)*smoothstep(5.,17.,rd)*(1.-smoothstep(5.,11.,cs)); } transformed=vec3(lp.x,hh,lp.y);`,
 fp:`uniform sampler2D tH,nH,tG,nG,tR,nR; vec3 gN; float gR;`,
 f:`{ vec2 p=vW.xz; float dist=length(vW-cameraPosition); vec4 s=surf(p); float rd=s.z; float n1=texture2D(uNoise,p/690.).r,n2=texture2D(uNoise,p/97.).r,n3=texture2D(uNoise,p/17.).g; 
  vec2 g=s.xy; float mk=smoothstep(5.,17.,abs(rd))*(1.-smoothstep(90.,220.,dist)); if(mk>0.){ float e=.6; float m0=micro(p); g+=vec2(micro(p+vec2(e,0.))-m0,micro(p+vec2(0.,e))-m0)/e*mk; }
  vec3 N=normalize(vec3(-g.x,1.,-g.y)); float sl=1.-N.y; float curv=s.w;
  vec2 q=p/2.9,q2=mat2(.8,.6,-.6,.8)*p/11.3; float far_=smoothstep(12.,90.,dist);
  vec3 hc=texture2D(tH,q).rgb; vec3 hc2=texture2D(tH,q2).rgb; hc=mix(hc,hc2*1.05,.35+.45*far_); hc*=macroTint(p,vW.y)*1.05;
  hc=mix(hc,vec3(.135,.125,.075)*(.6+.9*n2),.22+.2*far_);
  vec2 nr=mix(texture2D(nH,q).xy,texture2D(nH,q2).xy,.4)-.5; float rough=.93;
  float hum=smoothstep(.02,.16,curv)*smoothstep(.10,.02,sl); hc=mix(hc,hc*vec3(.55,.62,.42),hum*.7);
  float rk=smoothstep(.055,.17,sl+(n2-.5)*.10+(n3-.5)*.05+clamp(-curv,0.,.3)*.22+smoothstep(980.,1250.,vW.y)*.14);
  vec3 rc=mix(texture2D(tR,p/7.7).rgb,texture2D(tR,q2*.33).rgb,.5)*(.62+.5*n1); vec2 nk=mix(texture2D(nR,p/7.7).xy,texture2D(nR,q2*.33).xy,.4)-.5; 
  float scr=smoothstep(.45,.62,n3*.6+n2*.5)*rk; vec3 gc=texture2D(tG,p/3.3).rgb*.8; vec2 ng=texture2D(nG,p/3.3).xy-.5; rc=mix(rc,gc*.9,scr*.7); nk=mix(nk,ng,scr*.7);
  hc=mix(hc,rc,rk); nr=mix(nr*1.1,nk*1.5,rk); 
  float gv=1.-smoothstep(5.2,9.5,abs(rd)+(n3-.5)*5.); hc=mix(hc,gc*vec3(1.02,.97,.88),gv); nr=mix(nr,ng*1.3,gv);
  float sp=smoothstep(.0,.05,curv*.55+(n1-.5)*.30+(n2-.5)*.16+smoothstep(780.,1180.,vW.y)*.34-.30)*(1.-gv);
  float sc=uSnowC*smoothstep(.35,.05,sl)*smoothstep(uSnowC*-.6+.62,uSnowC*-.6+.82,.45+(n3-.5)*.8+(texture2D(tH,q).g)*.9+uSnowC*.35); sp=max(sp,sc);
  hc=mix(hc,vec3(.80,.84,.90),sp); nr*=1.-sp*.75; rough=mix(rough,.62,sp);
  float wt=uWet*(1.-sp); hc*=mix(1.,.62,wt); rough=mix(rough,.42+.3*n3,wt*.8);
  hc*=clamp(1.-curv*.9,.72,1.12); float fd=1.-smoothstep(25.,190.,dist); gN=normalize(N+vec3(nr.x,0.,nr.y)*1.5*(fd*.85+.15)); gR=rough; diffuseColor.rgb=hc*.92; }`,
 fr:`roughnessFactor=gR;`,fn:`normal=normalize((viewMatrix*vec4(gN,0.)).xyz);`};
const terrMat=patch(new THREE.MeshStandardMaterial({color:'#fff',roughness:1}),TERR);
{const grid=hole=>{const N=96,v=[],ix=[];for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)v.push(i-48,0,j-48);for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(hole&&Math.abs(i-47.5)<21&&Math.abs(j-47.5)<21)continue;const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;(i+j)&1?ix.push(a,c,b,b,c,d):ix.push(a,c,d,a,d,b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(v.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);return g};
 const g0=grid(false),g1=grid(true);var clip=[];for(let l=0;l<9;l++){const m=new THREE.Mesh(l?g1:g0,terrMat);m.frustumCulled=false;m.receiveShadow=l<2;m.userData.c=1.25*2**l;clip.push(m);scene.add(m)}}
const moveClip=p=>{for(const m of clip){const c=m.userData.c,q=c*2;m.scale.set(c,1,c);m.position.set(Math.round(p.x/q)*q,0,Math.round(p.z/q)*q);m.updateMatrixWorld()}};

/* väg */
const roadMat=patch(new THREE.MeshStandardMaterial({color:'#fff',roughness:.9}),{key:'road',u:{tA:u(T[4]),nA:u(T[5]),tG:u(T[2]),nG:u(T[3]),tH:u(T[0]),nH:u(T[1])},vp:'attribute vec2 rc; varying vec2 vR;',v:'vR=rc;',
 fp:`uniform sampler2D tA,nA,tG,nG,tH,nH; varying vec2 vR; vec2 gn; float gR,gP;
  vec2 rip(vec2 p){ vec2 o=vec2(0.); for(int i=0;i<2;i++){ vec2 q=p*(i==0?3.1:4.7)+float(i)*7.3; vec2 c=floor(q); vec4 h=texture2D(uNoise,(c+.5)/512.); float t=fract(uTime*1.3+h.b); vec2 d=fract(q)-.5-(h.ab-.5)*.5; float r=length(d); o+=d/max(r,.01)*sin((r-t*.45)*42.)*smoothstep(.09,0.,abs(r-t*.45))*(1.-t); } return o; }`,
 f:`{ float x=vR.x,ax=abs(x); vec2 p=vec2(x,vR.y); float dist=length(vW-cameraPosition); float n1=texture2D(uNoise,p/vec2(23.,61.)).r,n2=texture2D(uNoise,p/3.7).g,n3=texture2D(uNoise,p/vec2(7.,19.)+.4).r;
  vec3 c=texture2D(tA,p/1.35).rgb; c=mix(c,texture2D(tA,p.yx/5.1).rgb,.4)*1.75; gn=(texture2D(nA,p/1.35).xy-.5)*1.3; gR=.86;
  float wear=exp(-pow((ax-1.62)/.42,2.)); c*=mix(1.,1.16,wear*(.5+n3*.7)); c*=.80+.42*n1; 
  float patchy=smoothstep(.60,.612,texture2D(uNoise,vec2(floor(x/1.7)*.13+.07,floor(p.y/9.)*.031)).r)*step(ax,3.); c*=1.-patchy*.17;
  float cr=texture2D(uNoise,p/vec2(9.,13.)).r; float ck=smoothstep(.006,.0,abs(cr-.5))*smoothstep(.58,.70,n1)*(1.-smoothstep(20.,55.,dist)); c*=1.-ck*.7;
  float ew=fwidth(ax)+.004; float ln=smoothstep(.055+ew,.055-ew*.2,abs(ax-2.86))*step(fract(p.y/3.),.34)*smoothstep(.25,.5,n2+.18); c=mix(c,vec3(.62,.62,.58),ln*.85*step(ax,3.2));
  float ge=smoothstep(3.08,3.30,ax+(n2-.5)*.30+(n3-.5)*.2); vec3 gc=texture2D(tG,p/1.9).rgb*vec3(1.02,.97,.88); vec2 g2=(texture2D(nG,p/1.9).xy-.5)*1.7; c=mix(c,gc*.95,ge); gn=mix(gn,g2,ge); 
  float gr=smoothstep(4.3,5.6,ax+(n3-.5)*2.6+(n2-.5)*1.6); vec2 hq=vW.xz/2.9; c=mix(c,mix(texture2D(tH,hq).rgb,texture2D(tH,mat2(.8,.6,-.6,.8)*vW.xz/11.3).rgb,.4)*macroTint(vW.xz,vW.y),gr); gn=mix(gn,(texture2D(nH,hq).xy-.5)*1.6,gr);
  float pud=smoothstep(.50,.60,n1*.55+n3*.5+wear*.09-ge*.04)*smoothstep(.35,.9,uWet)*(1.-gr); c*=mix(1.,.50,uWet*(1.-ge*.4)); gR=mix(gR,.36+.12*n2,uWet); gR=mix(gR,.045,pud); gn*=1.-pud*.97; if(uRain>.05&&dist<30.)gn+=rip(p)*uRain*(.10+.22*pud)*(1.-dist/30.); c*=1.-pud*.45;
  float sn=uSnowC*(1.-wear*.75)*smoothstep(.25,.75,n2*.5+n1*.5+uSnowC*.45); c=mix(c,vec3(.72,.76,.82),sn); gR=mix(gR,.7,sn);
  vec2 bd=vW.xz-uBike.xz; c*=1.-.62*exp(-dot(bd,bd)/.42); diffuseColor.rgb=c; gn*=1.-smoothstep(12.,60.,dist); }`,
 fr:'roughnessFactor=gR;',fn:`{ vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz+vec3(gn.x,0.,gn.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`});
{const xs=[-8.5,-6.2,-4.6,-3.4,-1.7,0,1.7,3.4,4.6,6.2,8.5],ys=[-1.1,-.42,-.10,.0,.04,.065,.04,0,-.10,-.42,-1.1],CH=60;for(let a=0;a<nR-1;a+=CH){const b=Math.min(nR-1,a+CH),v=[],rc=[],ix=[];for(let i=a;i<=b;i++)for(let k=0;k<11;k++){v.push(RX[i]-TZz[i]*xs[k],RY[i]+ys[k],RZ[i]+TXx[i]*xs[k]);rc.push(xs[k],i*RD)}
  for(let i=0;i<b-a;i++)for(let k=0;k<10;k++){const o=i*11+k;ix.push(o,o+1,o+11,o+1,o+12,o+11)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('rc',new THREE.Float32BufferAttribute(rc,2));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(5)<0){for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];g.setIndex(ix);g.computeVertexNormals()}const m=new THREE.Mesh(g,roadMat);m.receiveShadow=true;scene.add(m)}}

/* vatten */
const watMat=patch(new THREE.MeshStandardMaterial({color:'#0a1416',roughness:.06,metalness:0,envMapIntensity:1.25}),{key:'wat',fr:`float wd=length(vW-cameraPosition); roughnessFactor=mix(.05,.30,smoothstep(60.,1500.,wd));`,
 fn:`{ vec2 p=vW.xz; vec2 g=vec2(0.); float k=(.035+.12*uWind)*(1.-smoothstep(150.,1800.,length(p-cameraPosition.xz))*.7); for(int i=0;i<3;i++){ float s=i==0?1./2.3:i==1?1./6.1:1./17.; vec2 q=p*s*.35+uTime*vec2(.05,.03)*(i==1?-1.:1.)*(1.+float(i)*.2); float e=.004; float a=texture2D(uNoise,q).g; g+=vec2(texture2D(uNoise,q+vec2(e,0.)).g-a,texture2D(uNoise,q+vec2(0.,e)).g-a)/e*.10; } normal=normalize((viewMatrix*vec4(-g.x*k,1.,-g.y*k,0.)).xyz); }`});
for(const[x,z,r,lv]of[...tarns.map(t=>[t[0],t[1],t[2]*1.7,t[3]]),...road.lakes]){const m=new THREE.Mesh(new THREE.CircleGeometry(r,40).rotateX(-Math.PI/2),watMat);m.position.set(x,lv,z);m.receiveShadow=true;scene.add(m)}

/* gräs, ris, stenar: följer kameran */
const inst=(geo,n)=>{const g=new THREE.InstancedBufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);const a=new Float32Array(n*4).map(()=>rnd());g.setAttribute('ir',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;g.userData={n};return g};
const wrapP=c=>`vec2 wrapP(vec2 r,float C){ return uFocus.xz+mod(r*C-uFocus.xz,vec2(C))-C*.5; }`;
const veg=[];
{const blade=(o,a,h,w,b)=>{const c=Math.cos(a),s=Math.sin(a),x=Math.cos(a*7+o)*.13*((o%5)+1)/3,z=Math.sin(a*5+o)*.13*((o%5)+1)/3;const P=[];for(let k=0;k<=2;k++){const t=k/2,ww=w*(1-t*.8),l=b*t*t;P.push([x+c*l-s*ww,h*t,z+s*l+c*ww],[x+c*l+s*ww,h*t,z+s*l-c*ww])}P.push([x+c*b*1.6,h*1.32,z+s*b*1.6]);return P};
 const v=[],nn=[],ix=[];for(let o=0;o<7;o++){const a=o*2.4+.3,P=blade(o,a,.5+.35*((o*37%10)/10),.011,.22+.2*((o*53%10)/10)),s=v.length/3;for(const p of P){v.push(...p);nn.push(Math.cos(a)*.35,.93,Math.sin(a)*.35)}ix.push(s,s+1,s+2,s+1,s+3,s+2,s+2,s+3,s+4,s+3,s+5,s+4,s+4,s+5,s+6)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setIndex(ix);
 const m=patch(new THREE.MeshStandardMaterial({roughness:.85,side:THREE.DoubleSide}),{key:'grass',vp:'attribute vec4 ir; varying vec4 vT;'+wrapP(),
  v:`{ float C=${TEST?60:78}.; vec2 p=wrapP(ir.xy,C); vec4 s=surf(p); float a=textureLod(uNoise,p/118.+.3,0.).r,b=textureLod(uNoise,p/33.,0.).g; float keep=smoothstep(.72,.46,a+(ir.z-.5)*.35+(b-.5)*.3); 
   float d=length(p-cameraPosition.xz)/(C*.5); float sc=(.34+.5*ir.w*ir.w)*keep*smoothstep(1.,.72,d)*smoothstep(4.7,6.4,abs(s.z)-ir.z*1.4); sc*=(1.-.65*uSnowC)*mix(.38,1.,campK(p)); float an=ir.z*6.28; float ca=cos(an),sa=sin(an); vec3 q=position*sc; q.xz=mat2(ca,sa,-sa,ca)*q.xz;
   float w=(textureLod(uNoise,(p+uTime*vec2(5.,2.4)*(.5+uWind))/38.,0.).r-.35)*(.25+uWind*1.4)+sin(uTime*5.+ir.w*40.)*.05*uWind; q.xz+=vec2(.9,.42)*w*q.y*1.1; q.y*=1.-abs(w)*.25; if(sc<.02)q=vec3(0.,-9.,0.);
   vec3 t=macroTint(p,850.); vT=vec4(mix(vec3(.23,.185,.075),vec3(.40,.30,.135),ir.w)*mix(vec3(1.),t,.6),position.y); transformed=vec3(p.x,terrH(p)+micro(p)*smoothstep(5.,17.,abs(s.z))-.03,p.y)+q; }`,
  fp:'varying vec4 vT;',f:`diffuseColor.rgb=mix(vT.rgb*mix(.35,1.35,clamp(vT.w*1.5,0.,1.)),vec3(.75,.78,.82),uSnowC*.55)*mix(1.,.72,uWet);`,fn:`normal=normalize((viewMatrix*vec4(normalize(vec3(0.,1.,0.)+.25*(vec4(vNormal,0.)*viewMatrix).xyz),0.)).xyz);`});
 const N=TEST?9000:15000,me=new THREE.Mesh(inst(g,N),m);me.frustumCulled=false;me.receiveShadow=true;scene.add(me);veg.push(me);
 // fjällris / dvärgbjörk
 const V=[],Nn=[],I=[],Tt=[];for(let k=0;k<54;k++){const a=rnd()*6.28,y=Math.pow(rnd(),.7)*.62,r=(.10+.42*Math.sin(Math.min(1,y/.55)*2.2+.35))*Math.sqrt(rnd()),x=Math.cos(a)*r,z=Math.sin(a)*r,s=.028+.03*rnd(),n=new V3(x*1.6+rnd()-.5,.75+rnd()*.5,z*1.6+rnd()-.5).normalize(),t=new V3(rnd()-.5,rnd()-.5,rnd()-.5).cross(n).normalize(),b=n.clone().cross(t),o=V.length/3;
   for(const[p,q]of[[-1,0],[0,-.8],[1,0],[0,.8]]){V.push(x+(t.x*p+b.x*q)*s,y+(t.y*p+b.y*q)*s,z+(t.z*p+b.z*q)*s);Nn.push(x*1.5,.6+y,z*1.5);Tt.push(.45+y*1.1)}I.push(o,o+1,o+2,o,o+2,o+3)}
 const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g2.setAttribute('oc',new THREE.Float32BufferAttribute(Tt,1));g2.setIndex(I);
 const m2=patch(new THREE.MeshStandardMaterial({roughness:.7,side:THREE.DoubleSide}),{key:'shrub',vp:'attribute vec4 ir; attribute float oc; varying vec4 vT;'+wrapP(),
  v:`{ float C=${TEST?84:120}.; vec2 p=wrapP(ir.xy,C); vec4 s=surf(p); float a=textureLod(uNoise,p/118.+.3,0.).r,b=textureLod(uNoise,p/33.,0.).g; float keep=smoothstep(.44,.60,a+(b-.5)*.45+(ir.z-.5)*.22); float d=length(p-cameraPosition.xz)/(C*.5);
   float sc=(.55+.85*ir.w*ir.w)*keep*campK(p)*smoothstep(1.,.8,d)*smoothstep(6.,8.5,abs(s.z)-ir.z*2.); float an=ir.z*6.28,ca=cos(an),sa=sin(an); vec3 q=position*sc*vec3(1.15,.8,1.15); q.xz=mat2(ca,sa,-sa,ca)*q.xz; q.xz+=sin(uTime*vec2(3.1,2.3)+ir.w*30.+position.y*4.)*.03*uWind*q.y*4.; if(sc<.05)q=vec3(0.,-9.,0.);
   vec3 col=ir.z<.45?vec3(.34,.055,.022):ir.z<.75?vec3(.46,.17,.03):vec3(.20,.20,.05); vT=vec4(col*(.75+.5*ir.w),oc); transformed=vec3(p.x,terrH(p)+micro(p)*smoothstep(5.,17.,abs(s.z))-.06,p.y)+q; }`,
  fp:'varying vec4 vT;',f:`diffuseColor.rgb=mix(vT.rgb*clamp(vT.w,.3,1.25)*1.25,vec3(.75,.78,.82),uSnowC*.5)*mix(1.,.72,uWet);`,fr:`roughnessFactor=mix(.72,.4,uWet);`});
 const me2=new THREE.Mesh(inst(g2,TEST?2400:4200),m2);me2.frustumCulled=false;me2.receiveShadow=true;scene.add(me2);veg.push(me2);
 // stenar
 const rockV=C=>`{ float C=${C}.; vec2 p=uFocus.xz+mod(ir.xy*C-uFocus.xz,vec2(C))-C*.5; vec4 s=surf(p); float b=textureLod(uNoise,p/61.,0.).r; float d=length(p-uFocus.xz)/(C*.5); float sc=RS*step(.99,campK(p))*smoothstep(1.,.93,d)*step(8.8+RS,abs(s.z))*step(.50-ir.z*.12,b+s.x*s.x+s.y*s.y);
   float a=ir.z*6.28,ca=cos(a),sa=sin(a); vec3 q=position; q.y*=.7+.6*ir.w; q.xz=mat2(ca,sa,-sa,ca)*q.xz; rkN=normal; rkN.xz=mat2(ca,sa,-sa,ca)*rkN.xz; float y=terrH(p)+micro(p)*smoothstep(5.,17.,abs(s.z)); if(sc<.01)y-=50.; transformed=vec3(p.x,y+sc*.12,p.y)+q*sc; vNormal=normalize(normalMatrix*rkN); }`;
 const geos={};propG.scene.traverse(o=>{if(o.isMesh&&/rock/.test(o.name+o.parent.name))geos[(/rock\d/.exec(o.name)||/rock\d/.exec(o.parent.name))[0]]=o.geometry});
 for(const[k,n,C,rs]of[['rock1',TEST?260:420,300,'(.45+1.7*pow(ir.w,5.))'],['rock2',TEST?1200:2000,150,'(.10+.42*ir.w*ir.w*ir.w)']]){const vv=rockV(C).replaceAll('RS',rs);
  const mm=patch(new THREE.MeshStandardMaterial({roughness:.9}),{key:k,u:{tR:u(T[6]),nR:u(T[7])},vp:'attribute vec4 ir;',v:'vec3 rkN;'+vv,fp:'uniform sampler2D tR,nR;',f:`{ vec3 nn=normalize((vec4(vNormal,0.)*viewMatrix).xyz); vec3 a=abs(nn); a/=a.x+a.y+a.z; vec3 w=vW/2.6; vec3 c=texture2D(tR,w.zy).rgb*a.x+texture2D(tR,w.xz).rgb*a.y+texture2D(tR,w.xy).rgb*a.z; float m=smoothstep(.5,.9,nn.y+(texture2D(uNoise,vW.xz/1.7).g-.5)*.8); c=mix(c*1.0,vec3(.13,.13,.055),m*.35); c=mix(c,vec3(.8,.84,.9),uSnowC*smoothstep(.35,.7,nn.y)); diffuseColor.rgb=c*mix(1.,.6,uWet)*(.55+.45*smoothstep(-.4,.5,nn.y)); }`,fr:'roughnessFactor=mix(.92,.38,uWet);'});
  const me=new THREE.Mesh(inst(geos[k],n),mm);if(k==='rock1')var rockI=me.geometry.attributes.ir.array;me.frustumCulled=false;me.castShadow=me.receiveShadow=true;
  const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 ir;\n'+COMMON).replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 rkN;'+vv.replace('rkN=normal;','rkN=vec3(0.);').replace('vNormal=normalize(normalMatrix*rkN);',''))};dm.customProgramCacheKey=()=>k+'d';me.customDepthMaterial=dm;scene.add(me);veg.push(me)}}
/* kantstolpar */
{const g=new THREE.BoxGeometry(.11,1.5,.05);g.translate(0,.25,0);const n=Math.floor(roadLen/50)*2,m=new THREE.InstancedMesh(g,patch(new THREE.MeshStandardMaterial({color:'#d9dad6',roughness:.6}),{key:'pole',vp:'varying float vy;',v:'vy=position.y;',fp:'varying float vy;',f:'diffuseColor.rgb*=.75+.25*texture2D(uNoise,vW.xz+vW.y).g; if(vy>.66&&vy<.88)diffuseColor.rgb=vec3(.02);'}),n);const r=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,.13,.062).translate(0,.77,0),patch(new THREE.MeshStandardMaterial({color:'#ffcf80',roughness:.25,metalness:.2,emissive:'#ff9a30',emissiveIntensity:.05}),{key:'refl'}),n);const q=new THREE.Object3D();let i=0;for(let s=20;s<roadLen-20&&i<n;s+=50)for(const e of[-1,1]){const p=roadAt(s);q.position.set(p.x-p.tz*e*4.55,p.y-.12,p.z+p.tx*e*4.55);q.rotation.set((rnd()-.5)*.08,Math.atan2(p.tx,p.tz),(rnd()-.5)*.1);q.updateMatrix();m.setMatrixAt(i,q.matrix);r.setMatrixAt(i++,q.matrix)}m.count=r.count=i;m.castShadow=m.receiveShadow=true;m.frustumCulled=r.frustumCulled=false;scene.add(m,r);var reflMat=r.material}
/* skylt */
{let bi=0;for(let i=0;i<nR;i++)if(RY[i]>RY[bi])bi=i;const c=document.createElement('canvas');c.width=1024;c.height=320;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1024,320);x.fillStyle='#0b4ea2';x.beginPath();x.roundRect(14,14,996,292,34);x.fill();x.fillStyle='#fff';x.font='700 128px sans-serif';x.textAlign='center';x.fillText('Stekenjokk',512,150);x.font='600 92px sans-serif';x.fillText('876 m ö.h.',512,262);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 for(const e of[1,-1]){const p=roadAt(bi*RD),g=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(2.5,.78,.03),patch(new THREE.MeshStandardMaterial({map:t,roughness:.35}),{key:'sign'}));b.position.y=2.1;for(const a of[-.85,.85]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,3.2,10),patch(new THREE.MeshStandardMaterial({color:'#8d9296',metalness:.9,roughness:.45})));l.position.set(a,.9,-.05);l.castShadow=true;g.add(l)}b.castShadow=true;g.add(b);g.position.set(p.x-p.tz*e*5.6,p.y-.3,p.z+p.tx*e*5.6);g.rotation.y=Math.atan2(-p.tx*e,-p.tz*e);scene.add(g)}}
/* renar */
{const D={};propG.scene.traverse(o=>{const k=/deer\d/.exec(o.name)||(o.parent&&/deer\d/.exec(o.parent.name));if(k&&o.isMesh){o.material=patch(o.material.clone(),{key:'deer',f:'diffuseColor.rgb*=.45+.6*texture2D(uNoise,vW.xy*1.7+vW.z).g;'});(D[k[0]]??=[]).push(o)}});
 for(const[s,o,n]of[[620,16,5],[2480,-22,7],[4700,14,6],[6300,-13,4],[7900,30,8],[9900,-17,5],[11900,18,5]])for(let i=0;i<n;i++){const p=roadAt(s+(rnd()-.5)*46),d=o+(rnd()-.5)*Math.abs(o)*.9,x=p.x-p.tz*d,z=p.z+p.tx*d,g=new THREE.Group();for(const m of D[rnd()<.4?'deer1':'deer2']){const c=new THREE.Mesh(m.geometry,m.material);c.castShadow=true;g.add(c)}g.position.set(x,hN(x,z)+(nzS(x/41,z/41,0)-.5)*1.5+(nzS(x/9.3,z/9.3,1)-.5)*.34-.02,z);g.rotation.y=rnd()*6.28;g.scale.setScalar(.82+rnd()*.3);scene.add(g)}}

/* ===== motorcykel ===== */
const bike=new THREE.Group(),lean=new THREE.Group(),P={};bike.add(lean);scene.add(bike);
for(const n of['body','rider','steer','frontwheel','rearwheel']){const o=bikeG.scene.getObjectByName(n);P[n]=o}
for(const n in P){const g=new THREE.Group();g.position.copy(P[n].position);P[n].position.set(0,0,0);g.add(P[n]);lean.add(g);P[n]=g}
P.steer.attach(P.frontwheel);
const bm={};bike.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!bm[m.name]){let q=m;if(m.name==='paint'||m.name==='paint2'||m.name==='helmet'){q=new THREE.MeshPhysicalMaterial({color:m.color,roughness:m.roughness+.1,metalness:m.metalness,clearcoat:1,clearcoatRoughness:.06,vertexColors:true})}q.name=m.name;
   if(m.name==='chrome'||m.name==='alu'){q.envMapIntensity=1;if(m.name==='alu')q.roughness=.52}patch(q,{key:'b'+(m.name==='glass'?'g':q.type)+(m.name==='alu'?'a':'')+(/jacket|pants/.test(m.name)?'c':''),f:m.name==='alu'?'diffuseColor.rgb*=.86+.2*texture2D(uNoise,vViewPosition.xy*2.).g;':'',fr:'roughnessFactor=mix(roughnessFactor,roughnessFactor*.45,uWet*.8);'});
   if(m.name==='glass'){q.transparent=true;q.opacity=.22;q.depthWrite=false;q.side=THREE.DoubleSide}bm[m.name]=q}o.material=bm[m.name];o.castShadow=m.name!=='glass';o.receiveShadow=true;o.frustumCulled=false});
const spot=new THREE.SpotLight('#fff1da',0,150,.46,.75,1.35);spot.position.set(0,1.04,-.72);spot.target.position.set(0,-.2,-14);lean.add(spot,spot.target);

/* ===== regn och snö ===== */
const pg=new THREE.InstancedBufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));pg.setIndex([0,1,2,0,2,3]);const PN=TEST?3500:6000;pg.setAttribute('ir',new THREE.InstancedBufferAttribute(new Float32Array(PN*4).map(()=>rnd()),4));pg.instanceCount=PN;
const pM=new THREE.ShaderMaterial({uniforms:{...U,uFall:u(0),uIsSnow:u(0),uVel:u(new V3()),uLight:u(new THREE.Color())},transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`attribute vec4 ir; uniform float uTime,uFall,uIsSnow,uWind; uniform vec3 uVel; varying vec2 vq; varying float va; void main(){ vec3 B=vec3(34.,18.,34.); vec3 fv=mix(vec3(2.5+5.*uWind,-10.5-ir.w*2.,1.2+2.*uWind),vec3(1.2+3.*uWind,-1.5-ir.w*.5,.6+uWind),uIsSnow); vec3 p=ir.xyz*B+fv*uTime; if(uIsSnow>.5)p.xz+=sin(uTime*vec2(1.3,1.7)+ir.w*40.)*.35;
  p=cameraPosition+mod(p-cameraPosition,B)-B*.5; vec3 rel=fv-uVel; vec3 dir=normalize(rel); vec3 toC=normalize(cameraPosition-p); vec3 sd=normalize(cross(dir,toC)); float L=mix(clamp(length(rel)*.030,.25,1.1),.035+length(rel)*.0045,uIsSnow),Wd=mix(.0060,.017+.012*ir.w,uIsSnow); float d=distance(p,cameraPosition); Wd*=1.+d*.05;
  vq=vec2(position.x,position.y*2.-1.); va=step(ir.w,uFall)*smoothstep(.8,2.5,d)*smoothstep(17.,9.,d); gl_Position=projectionMatrix*viewMatrix*vec4(p+sd*position.x*Wd+dir*(position.y-.5)*L,1.); if(va<=0.)gl_Position=vec4(2.,2.,2.,1.); }`,
 fragmentShader:`varying vec2 vq; varying float va; uniform vec3 uLight; uniform float uIsSnow; void main(){ float a=mix((1.-abs(vq.x))*(1.-vq.y*vq.y)*.62,smoothstep(1.,.2,length(vq))*.85,uIsSnow); gl_FragColor=vec4(uLight,a*va); }`});
const prec=new THREE.Mesh(pg,pM);prec.frustumCulled=false;prec.renderOrder=5;scene.add(prec);

/* ===== himmel ===== */
const FSV='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',fsScene=new THREE.Scene(),fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),fsQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2));fsQ.frustumCulled=false;fsScene.add(fsQ);
const fsM=(f,un)=>new THREE.ShaderMaterial({vertexShader:FSV,fragmentShader:f,uniforms:un,depthTest:false,depthWrite:false});
const pass=(m,t)=>{fsQ.material=m;ren.setRenderTarget(t);ren.render(fsScene,fsCam)};
const panoM=fsM(COMMON.replaceAll('uniform highp','uniform')+PANO.replace('void main','/*A*/void main').replace('/*A*/',ATMO),{...U,uVol:u(volT),uSun:u(new V3()),uKeyC:u(new V3()),uAmb:u(new V3()),uTurb:u(1),uNight:u(0),uAur:u(0),uStorm:u(0)});
panoM.fragmentShader=PANO.slice(0,PANO.indexOf('float hash'))+COMMON+ATMO+PANO.slice(PANO.indexOf('float hash'));
const fogM=fsM(`varying vec2 vUv; uniform sampler2D tP; void main(){ vec3 c=vec3(0.); float v=max((vUv.y-.05)/.9,0.); float el=v*v; float y=sqrt(sqrt(1.)*asin(min(el,1.))/1.5707963); for(int j=0;j<4;j++)for(int i=-4;i<=4;i++)c+=min(texture2D(tP,vec2(vUv.x+float(i)*.011,clamp(y+.02+float(j)*.028,0.,1.))).rgb,vec3(30.)); gl_FragColor=vec4(c/36.,1.); }`,{tP:u(null)});
const shM=fsM(`precision highp float; varying vec2 vUv; uniform highp sampler2D uHF; uniform vec2 uFS; uniform vec3 uKeyDir; uniform vec4 uFB; float h(vec2 q){ q=clamp(q,vec2(0.),uFS-1.001); ivec2 i=ivec2(q); vec2 f=q-vec2(i); return mix(mix(texelFetch(uHF,i,0).r,texelFetch(uHF,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uHF,i+ivec2(0,1),0).r,texelFetch(uHF,i+ivec2(1,1),0).r,f.x),f.y); }
 void main(){ vec2 q=vUv*uFS-.5; float l=max(length(uKeyDir.xz),1e-3); vec2 d=uKeyDir.xz/l; float t=max(uKeyDir.y,.004)/l; float m=0.; float s=2.2; for(int i=0;i<70;i++){ m=max(m,h(q+d*s)-s*uFB.z*t); s*=1.066; } gl_FragColor=vec4(m,0.,0.,1.); }`,U);
const skyU={tA:u(null),tB:u(null),uMix:u(1),uSun:u(new V3()),uMoon:u(new V3()),uSunL:u(new V3()),uStar:u(0),uInv:u(new THREE.Matrix4()),uFlash:u(0),uBow:u(0),uRotA:u(0),uCine:u(0),...U};
const skyM=new THREE.ShaderMaterial({uniforms:skyU,depthWrite:false,depthTest:true,vertexShader:'varying vec4 vP; uniform mat4 uInv; void main(){ vP=uInv*vec4(position.xy,1.,1.); gl_Position=vec4(position.xy,1.,1.); }',
 fragmentShader:`varying vec4 vP; uniform sampler2D tA,tB,uFogT,uNoise; uniform float uMix,uStar,uFlash,uTime,uBow,uFogD,uFogY,uFogS,uRotA,uCine; uniform vec3 uSun,uMoon,uSunL; 
 float hs(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
 float stars(vec3 d,float s,float th){ vec3 p=d*s,c=floor(p); float o=0.; vec3 f=fract(p)-.5; float h=hs(c); if(h>th){ vec3 j=(vec3(hs(c+1.3),hs(c+2.7),hs(c+5.1))-.5)*.6; float r=length(f-j); o=smoothstep(.13,.0,r)*pow((h-th)/(1.-th),2.)*(.75+.25*sin(uTime*(3.+h*5.)+h*90.)); } return o; }
 void main(){ vec3 d=normalize(vP.xyz/vP.w-cameraPosition); float el=max(d.y,0.); vec2 q=vec2(atan(d.x,d.z)/6.2831853+.5,sqrt(asin(min(el,1.))/1.5707963)); q.y=clamp(q.y,.003,.997);
  vec4 c=mix(textureLod(tA,q,0.),textureLod(tB,q,0.),uMix); float mu=dot(d,uSun); float T=c.a*smoothstep(-.004,.006,d.y);
  c.rgb+=uSunL*T*(smoothstep(.99995,.999975,mu)*900.+pow(max(mu,0.),2600.)*14.+pow(max(mu,0.),220.)*.35);
  if(uStar>.001){ vec3 ax=vec3(0.,.9063,-.4226); float ca=cos(uRotA),sa=sin(uRotA); vec3 e=d*ca+cross(ax,d)*sa+ax*dot(ax,d)*(1.-ca);
   vec3 mn=normalize(vec3(.62,.30,.72)); float ml=dot(e,mn); vec2 mq=vec2(atan(dot(e,normalize(cross(mn,vec3(0.,1.,0.)))),dot(e,normalize(cross(mn,cross(mn,vec3(0.,1.,0.))))))/6.2831,ml);
   float n0=textureLod(uNoise,mq*vec2(3.,1.6),0.).r,n1=textureLod(uNoise,mq*vec2(9.,5.)+.3,0.).r,n2=textureLod(uNoise,mq*vec2(26.,15.)+.6,0.).g; float band=exp(-pow((ml+(n0-.5)*.22)/.13,2.)); float dust=smoothstep(.30,.62,n1*.65+n2*.35+exp(-pow((ml+(n0-.5)*.16)/.055,2.))*.30);
   vec3 mw=(vec3(.62,.66,.86)*band*(.35+.9*n1)+vec3(1.,.72,.48)*band*band*.35)*(1.-.80*dust*band);
   float dn=1.+band*1.8; vec3 st=vec3(.85,.92,1.)*(stars(e,95.,.978)*.50+stars(e.zxy,190.,.972)*.17*dn+stars(e.yzx,330.,.960)*.060*dn*(1.+uCine))+vec3(1.,.80,.60)*stars(e.xzy,70.,.989)*.55; st+=mw*(.0095-.002*uCine); st*=1.+.9*uCine;
   float m=dot(d,uMoon); vec3 mo=vec3(1.,.96,.88)*smoothstep(.99990,.99992,m)*.55*(.6+.6*textureLod(uNoise,(d.xy-uMoon.xy)*30.,0.).r); st*=1.-smoothstep(.9998,.99992,m);
   c.rgb+=(st+mo*(1.-uCine))*uStar*c.a*smoothstep(0.,.16,d.y); }
  if(uBow>.001){ float a=degrees(acos(clamp(dot(d,-uSun),-1.,1.))); vec3 w=vec3(exp(-pow((a-42.2)/.55,2.)),exp(-pow((a-41.4)/.55,2.)),exp(-pow((a-40.6)/.6,2.))); vec3 w2=vec3(exp(-pow((a-50.6)/.9,2.)),exp(-pow((a-51.9)/.9,2.)),exp(-pow((a-53.1)/.9,2.)))*.3; c.rgb+=(w+w2)*uBow*uSunL*.05; c.rgb*=1.+.08*uBow*step(a,40.5); }
  c.rgb*=1.+uFlash*(1.5+2.*textureLod(uNoise,q*1.3,0.).r); { float od=uFogD*exp(clamp(-(cameraPosition.y-uFogY)/uFogS,-20.,3.))*uFogS/max(d.y,.004); c.rgb=mix(textureLod(uFogT,vec2(q.x,sqrt(el)*.9+.05),0.).rgb*(1.+uFlash),c.rgb,exp(-min(od,30.))); } if(d.y<0.)c.rgb=mix(c.rgb,textureLod(uFogT,vec2(q.x,.05),0.).rgb,smoothstep(0.,-.01,d.y)); gl_FragColor=vec4(c.rgb,1.); }`});
const skyQ=new THREE.Mesh(new THREE.PlaneGeometry(2,2),skyM);skyQ.frustumCulled=false;skyQ.renderOrder=3;scene.add(skyQ);
const pmrem=new THREE.PMREMGenerator(ren),eqRT=rt(256,128,{colorSpace:THREE.LinearSRGBColorSpace});eqRT.texture.mapping=THREE.EquirectangularReflectionMapping;
const eqM=fsM(`varying vec2 vUv; uniform sampler2D tP; uniform vec3 uGr; void main(){ float el=(vUv.y-.5)*3.14159265,az=(vUv.x-.5)*6.2831853; vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)); float a=atan(d.x,d.z)/6.2831853+.5; vec3 s=min(textureLod(tP,vec2(a,sqrt(max(el,0.)/1.5707963)),0.).rgb,vec3(40.)); gl_FragColor=vec4(mix(uGr,s,smoothstep(-.05,.02,d.y)),1.); }`,{tP:u(null),uGr:u(new V3())});
let envOld=null;function env(t){eqM.uniforms.tP.value=t;pass(eqM,eqRT);const e=pmrem.fromEquirectangular(eqRT.texture);if(envOld)envOld.dispose();envOld=e;scene.environment=e.texture}

/* ===== tid, sol och väder ===== */
const WX={klart:{n:'Klart',i:'☀️',cov:.10,haze:.8,fog:0,rain:0,snow:0,wind:.25,wet:0,st:0},vaxl:{n:'Växlande',i:'🌤️',cov:.47,haze:1,fog:0,rain:0,snow:0,wind:.5,wet:0,st:0},mulet:{n:'Mulet',i:'☁️',cov:.86,haze:2.2,fog:.00004,rain:0,snow:0,wind:.5,wet:.1,st:.2},dimma:{n:'Dimma',i:'🌫️',cov:.50,haze:2.5,fog:.0135,rain:0,snow:0,wind:.08,wet:.4,st:0},
 regn:{n:'Regn',i:'🌧️',cov:.93,haze:9,fog:.00035,rain:.8,snow:0,wind:.6,wet:1,st:.5},skur:{n:'Regnbåge',i:'🌦️',cov:.44,haze:3,fog:.00008,rain:.4,snow:0,wind:.6,wet:.9,st:0},aska:{n:'Åska',i:'⛈️',cov:1.04,haze:10,fog:.0004,rain:1,snow:0,wind:1,wet:1,st:1},sno:{n:'Snö',i:'🌨️',cov:.90,haze:12,fog:.0021,rain:0,snow:.9,wind:.7,wet:.35,st:.2}};
const S={t:18.7,wx:'vaxl',autoT:true,autoW:false,cam:0,snd:true,run:false,w:{...WX.vaxl},cover:0,wet:0};
const sunDir=t=>{const la=65.1*Math.PI/180,de=8.2*Math.PI/180,H=(t-13.05)/12*Math.PI,sy=Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H),e=Math.cos(de)*-Math.sin(H),n=Math.cos(la)*Math.sin(de)-Math.sin(la)*Math.cos(de)*Math.cos(H);return new V3(e,sy,-n).normalize()};
const trans=(sy,alt,turb)=>{const RE=6360e3,o=[0,RE+alt],d=[Math.sqrt(1-sy*sy),sy],b=o[1]*sy,L=-b+Math.sqrt(Math.max(0,b*b-o[1]*o[1]+6420e3**2)),n=40;let r=0,m=0,z=0,hit=1;for(let i=0;i<n;i++){const a=(i/n)**2*L,c=((i+1)/n)**2*L,q=(a+c)/2,h=Math.hypot(d[0]*q,o[1]+d[1]*q)-RE,dt=c-a;hit=Math.min(hit,ss(-900,500,h));const hh=Math.max(0,h);r+=Math.exp(-hh/8e3)*dt;m+=Math.exp(-hh/1200)*dt;z+=Math.max(0,1-Math.abs(hh-25e3)/15e3)*dt}return[5.8,13.5,33.1].map((B,i)=>Math.exp(-(B*1e-6*r+4.6e-6*turb*m+[.65,1.881,.085][i]*1.3e-6*z))*hit)};
let sun=new V3(),moon=new V3(-.55,.42,-.72).normalize(),expo=1,elD=20,flash=0,nextFlash=5;
function light(){sun=sunDir(S.t);elD=Math.asin(sun.y)*57.3;const w=S.w,tb=.7+w.haze*.55,night=ss(-3,-9,elD),isN=elD<-5.2;const a=(S.t/24)*6.283;moon.set(Math.sin(a+3.6)*.8,.40,Math.cos(a+3.6)*.8).normalize();
  const k=isN?moon:sun;U.uKeyDir.value.copy(k);if(!isN)U.uKeyDir.value.y=Math.max(k.y,.004);const Tg=trans(sun.y,1500,tb),Tc=trans(Math.max(sun.y,-.045)+.012,3000,tb),mi=ss(-5.2,-9,elD);
  const c=isN?[.050*mi,.062*mi,.090*mi]:Tg.map(v=>v*20);key.color.setRGB(...c.map(v=>v/Math.max(...c,1e-6)));key.intensity=Math.max(...c)*(isN?1:.95);
  const pu=panoM.uniforms;pu.uSun.value.copy(sun);pu.uKeyC.value.set(...(isN?[.05*mi,.062*mi,.09*mi]:Tc.map(v=>v*20*ss(-5.2,-1.5,elD))));const day=ss(-7,12,elD),tw=ss(-14,-2,elD);
  pu.uAmb.value.set(mix(.0012,.62,day)*mix(1,1.0,tw)+.05*tw*(1-day),mix(.0018,.80,day)+.055*tw*(1-day),mix(.0036,1.12,day)+.09*tw*(1-day)).multiplyScalar(1-.28*ss(.7,1,w.cov));
  pu.uTurb.value=tb;pu.uNight.value=night;pu.uStorm.value=w.st;pu.uAur.value=ss(-8,-13,elD)*ss(.75,.3,w.cov);
  skyU.uSun.value.copy(sun);skyU.uMoon.value.copy(moon);skyU.uSunL.value.set(...Tg);skyU.uStar.value=night;skyU.uRotA.value=S.t/24*6.2832*1.0;skyU.uBow.value=S.wx==='skur'?ss(1,5,elD)*ss(41,33,elD)*clamp(w.rain*3):0;
  const L=[[-18,.0112],[-10,.0110],[-7,.016],[-4,.040],[-1,.125],[2,.32],[8,.85],[20,1.35],[40,1.7]];let l=L[0][1];for(let i=1;i<L.length;i++)if(elD>L[i-1][0])l=mix(L[i-1][1],L[i][1],clamp((elD-L[i-1][0])/(L[i][0]-L[i-1][0])));
  l*=1-.50*ss(.7,.95,w.cov)*tw*(1-.75*S.cover)+.12*S.cover;expo=.92/Math.pow(l,.90);
  const am=pu.uAmb.value;pM.uniforms.uLight.value.setRGB(am.x*.75+.004,am.y*.75+.004,am.z*.75+.005);
  const dark=clamp(1-l/.35);const on=Math.max(dark,ss(.4,.9,w.fog/.0135)*.6,w.rain*.5);spot.intensity=(S.camp?0:1)*mix(0,26,on)*mix(1.8,.55,clamp(dark*1.02));bm.lamp.emissive.set('#fff3dc');bm.lamp.emissiveIntensity=S.camp?0:mix(3,.22,dark);bm.tail.emissiveIntensity=(S.camp?0:1)*(brk>.1?3.2:1)*mix(1.3,.12,dark);reflMat.emissiveIntensity=.55*dark*.12+.02;
  if(bm.screen)bm.screen.emissiveIntensity=S.camp?0:mix(1.4,.03,dark);
  U.uCov.value=w.cov;U.uKeyDim.value=1-.86*ss(.74,.92,w.cov);U.uHaze.value=w.haze;U.uFogD.value=w.fog;U.uWind.value=w.wind;U.uRain.value=w.rain;U.uWet.value=S.wet;U.uSnowC.value=S.cover;pM.uniforms.uFall.value=Math.max(w.rain,w.snow);pM.uniforms.uIsSnow.value=w.snow>w.rain?1:0;prec.visible=pM.uniforms.uFall.value>.02}
// himlen räknas om bit för bit och tonas över
let pi_=0,slice=0,mixT=1,SL=96;
function skyAll(){light();pass(shM,shRT);ren.setScissorTest(false);panoM.uniforms.uTime.value=U.uTime.value;pass(panoM,pano[0]);pi_=0;skyU.tA.value=skyU.tB.value=pano[0].texture;mixT=1;slice=0;skyU.uMix.value=1;held=true;fin_(pano[0])}
function fin_(p){fogM.uniforms.tP.value=p.texture;pass(fogM,fogRT);const a=panoM.uniforms.uAmb.value;const c=ss(-3,15,elD)*(1-.8*ss(.5,.95,S.w.cov));eqM.uniforms.uGr.value.set((a.x*.22+c*.42)*.55,(a.y*.22+c*.36)*.5,(a.z*.22+c*.22)*.42).multiplyScalar(.75);env(p.texture);pass(shM,shRT)}
let frames=0,held=false;function skyStep(){const nx=pano[(pi_+1)%3],w=PW/SL;nx.scissorTest=true;nx.scissor.set(Math.floor(slice*w),0,Math.ceil(w)+1,PH);const ac=ren.autoClear;ren.autoClear=false;pass(panoM,nx);ren.autoClear=ac;nx.scissorTest=false;mixT=Math.min(1,(slice+1)/SL);if(!held)skyU.uMix.value=mixT;
  if(++slice>=SL){slice=0;held=false;const old=pano[pi_];pi_=(pi_+1)%3;skyU.tA.value=old.texture;skyU.tB.value=pano[pi_].texture;skyU.uMix.value=0;if((frames++%4)===0||fast>0)fin_(pano[pi_])}}
let fast=0;

/* ===== efterbehandling ===== */
let sRT,bl=[],dof=null,pr=1;
const dnM=fsM(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float th,ex; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); vec3 s=texture2D(t,vUv+o*px).rgb; if(th>0.){ s*=ex; float l=max(s.r,max(s.g,s.b)); s*=max(l-th,0.)/max(l,1e-4); s=min(s,vec3(24.)); s/=1.+max(s.r,max(s.g,s.b))*.06; } c+=s; } gl_FragColor=vec4(c*.25,1.); }`,{t:u(null),px:u(new THREE.Vector2()),th:u(0),ex:u(1)});
const upM=fsM(`varying vec2 vUv; uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); c+=texture2D(t,vUv+o*px).rgb*2.+texture2D(t,vUv+vec2(o.x*(i<2?1.4:0.),o.y*(i<2?0.:1.4))*px).rgb; } gl_FragColor=vec4(c/16.*.86+texture2D(b,vUv).rgb,1.); }`,{t:u(null),b:u(null),px:u(new THREE.Vector2())});
const outM=fsM(`varying vec2 vUv; uniform sampler2D t,b,uNoise,b0,d1,d2,d3; uniform highp sampler2D dz; uniform float uFoc,ex,uTime,uLens,asp,uSh,sat; uniform vec2 sp; uniform vec3 shc;
 vec3 aces(vec3 x){ mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(o*x,0.,1.); }
 void main(){ vec2 q=vUv; float lm=0.; if(uLens>.02){ for(int k=0;k<2;k++){ float s=k==0?7.:13.; vec2 g=vec2(q.x*asp,q.y)*s; g.y+=uTime*(k==0?.05:.0); vec2 c=floor(g),f=fract(g)-.5; vec4 h=textureLod(uNoise,(c+vec2(37.,91.)*float(k+1)+.5)/512.,0.); h.a=fract(h.a*3.7+h.b); float life=fract(h.b*7.+uTime*.10*(1.+h.a)); vec2 d=f-(h.ab-.5)*.6; d.y*=.8; float r=.035+.10*h.b; float m=(1.-smoothstep(r*.45,r,length(d)))*step(h.a,uLens*.42)*smoothstep(0.,.05,life)*smoothstep(1.,.6,life); q-=vec2(d.x/asp,d.y)*m*2.2/s; lm=max(lm,m); } }
  vec3 c=texture2D(t,q).rgb; if(uFoc>.01){ float z=texture2D(dz,q).r; z=.35*45000./(45000.-z*(45000.-.35)); float k=clamp(abs(1.-uFoc/z)*(z<uFoc?1.5:1.15)*smoothstep(4.,.7,uFoc)-.10,0.,1.); c=mix(c,texture2D(d1,q).rgb,clamp(k*4.,0.,1.)); c=mix(c,texture2D(d2,q).rgb,clamp(k*2.4-.5,0.,1.)); c=mix(c,texture2D(d3,q).rgb,clamp(k*1.6-.75,0.,1.)); } c*=ex; vec3 bb=texture2D(b,q).rgb; c=mix(c,bb,.045)+bb*.050; 
  if(uSh>.001){ vec2 d=(sp-vUv)/26.; vec2 p=vUv+d*texture2D(uNoise,gl_FragCoord.xy/512.).b; float s=0.,w=1.; for(int i=0;i<24;i++){ if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.)s+=min(texture2D(b0,p).g,3.)*w; w*=.955; p+=d; } c+=shc*s*.030*uSh; }
  c=aces(c*.98); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=mix(c,c*c*(3.-2.*c),.16); vec2 v=vUv-.5; c*=1.-dot(v,v)*.42; c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c+=(texture2D(uNoise,gl_FragCoord.xy/512.+fract(uTime*7.13)).b-.5)*.016; gl_FragColor=vec4(c,1.); }`,{t:u(null),b:u(null),b0:u(null),uNoise:U.uNoise,ex:u(1),uTime:U.uTime,uLens:u(0),asp:u(1),uSh:u(0),sp:u(new THREE.Vector2()),shc:u(new V3()),sat:u(1.08),d1:u(null),d2:u(null),d3:u(null),dz:u(null),uFoc:u(0)});
function size(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(pr);ren.setSize(w,h,false);cam.aspect=w/h;const W=Math.round(w*pr),H=Math.round(h*pr);sRT?.dispose();sRT=rt(W,H,{depthBuffer:true,samples:4});if(S.camp){const D=sRT.depthTexture=new THREE.DepthTexture(W,H);D.type=THREE.UnsignedIntType;D.minFilter=D.magFilter=THREE.NearestFilter}dof?.forEach(x=>x.dispose());dof=S.camp?[rt(W>>1,H>>1),rt(W>>2,H>>2),rt(W>>3,H>>3)]:null;bl.forEach(b=>b.dispose());bl=[];let a=W>>1,b=H>>1;for(let i=0;i<6&&a>4&&b>4;i++){bl.push([rt(a,b),rt(a,b)]);a>>=1;b>>=1}bl.forEach(x=>x.dispose=()=>x.forEach(y=>y.dispose()));outM.uniforms.asp.value=w/h}
const vv=new V3();
function render(){cam.updateMatrixWorld();skyU.uInv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();skyU.uFlash.value=flash;
  ren.setRenderTarget(sRT);ren.render(scene,cam);const ex=expo*(1+flash*.25);let src=sRT.texture;for(let i=0;i<bl.length;i++){const t=bl[i][0];dnM.uniforms.t.value=src;dnM.uniforms.px.value.set(.5/t.width,.5/t.height);dnM.uniforms.th.value=i?0:.85;dnM.uniforms.ex.value=ex;pass(dnM,t);src=t.texture}
  for(let i=bl.length-2;i>=0;i--){const t=bl[i][1],s=i===bl.length-2?bl[i+1][0]:bl[i+1][1];upM.uniforms.t.value=s.texture;upM.uniforms.b.value=bl[i][0].texture;upM.uniforms.px.value.set(1/s.width,1/s.height);pass(upM,t)}
  const o=outM.uniforms;o.uFoc.value=S.camp&&dof?camp.camO.foc:0;if(o.uFoc.value>0){let q=sRT.texture;for(const x of dof){dnM.uniforms.t.value=q;dnM.uniforms.px.value.set(.9/x.width,.9/x.height);dnM.uniforms.th.value=0;pass(dnM,x);q=x.texture}o.d1.value=dof[0].texture;o.d2.value=dof[1].texture;o.d3.value=dof[2].texture;o.dz.value=sRT.depthTexture}o.t.value=sRT.texture;o.b.value=bl[0][1].texture;o.b0.value=bl[1][0].texture;o.ex.value=ex;o.uLens.value=S.cam===2||S.camp?0:S.w.rain*.8;vv.copy(cam.position).addScaledVector(sun,5000).project(cam);const f=cam.getWorldDirection(new V3()).dot(sun);o.sp.value.set(vv.x*.5+.5,vv.y*.5+.5);o.uSh.value=f>0?ss(.2,.7,f)*ss(-3,0,elD):0;o.shc.value.set(1,.86,.68);o.sat.value=mix(mix(.92,1.10,ss(-2,6,elD)),.86,ss(-4,-12,elD));pass(outM,null)}

/* ===== fysik ===== */
const G=9.81,st={s:90,d:1.6,dir:1,v:0,psi:0,lean:0,leanV:0,pitch:0,pitchV:0,heave:0,wheel:0,thr:0,gear:1,rpm:1200,steer:0,free:false,x:0,y:0,z:0,h:0,g:0,near:{s:0,d:0,dist:0}};let gas=0,brk=0,inS=0,manual=0,cruise=true,auto=null,rev=0;
const top=[0,42,68,96,124,152,190];
const roadD=s=>{const r=roadAt(s);if(st.dir<0){r.tx=-r.tx;r.tz=-r.tz;r.k=-r.k;r.g=-r.g}return r};
const bodies=[...tarns.map(t=>[t[0],t[1],t[2]*1.7,t[3]]),...road.lakes];
function nearRoad(x,z,hint){let b=1e18,bi=0,a=0,e=nR;if(hint!=null){a=Math.max(0,hint-30);e=Math.min(nR,hint+31)}for(let i=a;i<e;i++){const q=(RX[i]-x)**2+(RZ[i]-z)**2;if(q<b){b=q;bi=i}}const dx=x-RX[bi],dz=z-RZ[bi],al=dx*TXx[bi]+dz*TZz[bi];return{i:bi,s:clamp(bi*RD+al,0,roadLen),d:dx*-TZz[bi]+dz*TXx[bi],dist:Math.sqrt(b)}}
const roadDist=(x,z)=>nearRoad(x,z).dist;
const rdA=(x,z)=>{const u=(x-bx0)/NC,v=(z-bz0)/NC;if(u<0||v<0||u>=NW-1||v>=NH-1)return 60;const i=u|0,j=v|0,f=u-i,g=v-j,o=j*NW+i;return Math.abs(mix(mix(RDs[o],RDs[o+1],f),mix(RDs[o+NW],RDs[o+NW+1],f),g))};
const tH=(x,z)=>hN(x,z)+((nzS(x/41,z/41,0)-.5)*1.5+(nzS(x/9.3,z/9.3,1)-.5)*.34)*ss(5,17,rdA(x,z));
const gT=(x,z)=>{const c=1.25,u=x/c,v=z/c,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;return mix(mix(tH(i*c,j*c),tH(i*c+c,j*c),f),mix(tH(i*c,j*c+c),tH(i*c+c,j*c+c),f),g)};
const PX=[0,1.7,3.4,4.6,6.2,8.5],PY=[.065,.04,0,-.10,-.42,-1.1];
const groundH=(x,z,hint)=>{const t=gT(x,z);if(rdA(x,z)>11)return t;const n=nearRoad(x,z,hint),a=Math.abs(n.d);if(a>=8.5)return t;let k=0;while(a>PX[k+1])k++;return Math.max(t,roadAt(n.s).y+mix(PY[k],PY[k+1],(a-PX[k])/(PX[k+1]-PX[k])))};
let rocks=[],rkX=1e9,rkZ=1e9;function findRocks(x,z){rkX=x;rkZ=z;rocks=[];const C=300;for(let i=0;i<rockI.length;i+=4){let X=rockI[i]*C-C/2-x,Z=rockI[i+1]*C-C/2-z;X=((X%C)+C*1.5)%C-C/2+x;Z=((Z%C)+C*1.5)%C-C/2+z;if(Math.hypot(X-x,Z-z)>45)continue;const w=rockI[i+3],sc=.45+1.7*w**5,rd=rdA(X,Z);if(rd<8.8+sc||rd<12)continue;const sx=(hN(X+NC,Z)-hN(X-NC,Z))/(2*NC),sz=(hN(X,Z+NC)-hN(X,Z-NC))/(2*NC);if(nzS(X/61,Z/61,0)+sx*sx+sz*sz<.50-rockI[i+2]*.12)continue;rocks.push([X,Z,sc*.85])}}
const lakeNear=(x,z,m)=>{let b=null,q=m;for(const w of bodies){if(w[2]>600)continue;const d=Math.hypot(x-w[0],z-w[1])-w[2]*.6;if(d<q){q=d;b=w}}return b&&{b,d:q}};
let hintAt=0;const nag=t=>{if(U.uTime.value>hintAt){hintAt=U.uTime.value+6;hint(t,3)}};
function goFree(){const r=roadD(st.s);st.free=true;st.x=r.x-r.tz*st.d;st.z=r.z+r.tx*st.d;st.y=groundH(st.x,st.z);st.g=r.g;st.h=Math.atan2(r.tx*Math.cos(st.psi)-r.tz*Math.sin(st.psi),r.tz*Math.cos(st.psi)+r.tx*Math.sin(st.psi));st.near=nearRoad(st.x,st.z);cruise=false}
function gears(dt){const kv=Math.abs(st.v)*3.6;let g=1;while(g<6&&kv>top[g]*.86)g++;if(g!==st.gear&&Math.abs(kv-top[Math.min(g,st.gear)]*.86)>3)st.gear=g;st.rpm=damp(st.rpm,1150+Math.max(0,(kv/top[st.gear])*7400)+(st.free?st.thr*900:0),9,dt);st.wheel+=st.v*dt/.34}
function physFree(dt){const n=st.near=nearRoad(st.x,st.z,st.near.i),on=Math.abs(n.d)<3.5,grip=mix(1,.62,S.wet)*mix(1,.5,S.cover);let th=gas,bk=brk,sIn=inS;
  if(gas||brk||Math.abs(inS)>.25)auto=null;
  if(auto){const a=auto;let tx=a.x,tz=a.z;const D=Math.hypot(tx-st.x,tz-st.z);if(a.road){const q=roadAt(clamp(n.s+st.dir*clamp(n.dist*.9,9,26),60,roadLen-60));tx=q.x-q.tz*st.dir*1.5;tz=q.z+q.tx*st.dir*1.5}
    let e=Math.atan2(tx-st.x,tz-st.z)-st.h;e=Math.atan2(Math.sin(e),Math.cos(e));for(const[rx,rz,rr]of rocks){const dx=rx-st.x,dz=rz-st.z,f=dx*Math.sin(st.h)+dz*Math.cos(st.h),q=dx*-Math.cos(st.h)+dz*Math.sin(st.h);if(f>0&&f<9&&Math.abs(q)<rr+.9)e+=(q>0?1:-1)*.7*(1-f/11)}
    sIn=clamp(-e*1.9,-1,1);const vt=Math.min(a.road?9:Math.min(9,.5+D*.32),mix(9,3,clamp(Math.abs(e)*1.3)));th=clamp((vt-st.v)*.6,0,.75);bk=st.v>vt+.6?clamp((st.v-vt)*.12,0,.6):0;if(!a.road&&D<1.6){auto=null;st.v*=.4}
    a.stuck=Math.abs(st.v)<.35?(a.stuck||0)+dt:0;if(a.stuck>.9&&!(a.back>0)){a.back=2.8;a.stuck=0;a.side=-(a.side||1);a.turn=5.2;a.n=(a.n||0)+1}if(a.back>0){a.back-=dt;sIn=Math.abs(e)>.6?clamp(e*1.9,-1,1):-a.side;th=0;bk=0}else if(a.turn>0){a.turn-=dt;if(a.turn>1&&Math.abs(e)<.9)sIn=a.side*.8}}
  st.thr=damp(st.thr,th,6,dt);const fx=Math.sin(st.h),fz=Math.cos(st.h),v=st.v,sg=Math.sign(v)||1;const hF=groundH(st.x+fx*.75,st.z+fz*.75,n.i),hB=groundH(st.x-fx*.75,st.z-fz*.75,n.i),gr=(hF-hB)/1.5;st.g=damp(st.g,gr,14,dt);
  let a=Math.min(50000*st.thr/Math.max(Math.abs(v),3)/320,5.0*grip)*(th>0||st.thr>.05?1:0)-gr*5.5*(Math.abs(v)>.2||th?1:0);const res=(on?.45:1.15)+(on?.0013:.021)*v*v+bk*(on?8:5.5)*grip;
  let nv=v+a*dt;nv=Math.abs(nv)<res*dt?0:nv-Math.sign(nv)*res*dt;if(brk&&Math.abs(nv)<.25){rev+=dt;if(rev>.35)nv=Math.max(-1.6,v-2.5*dt)}else if(!brk||nv>.3)rev=0;if(brk&&v<-.1&&rev>.35)nv=Math.max(-1.6,v-1.6*dt);
  if(auto&&auto.back>0)nv=Math.max(-1.9,v-2.5*dt);
  // hinder: vatten, sten och kartans kant
  const px=st.x+fx*1.25*sg,pz=st.z+fz*1.25*sg;for(const[bx,bz,br,lv]of bodies)if(Math.hypot(px-bx,pz-bz)<br&&groundH(px,pz,n.i)<lv-(auto&&auto.n>2?.9:.16)&&nv*sg>0){nv=0;if(sg>0){if(auto){if(!auto.road)auto=null}else nag('Här tar det stopp. Bromsa för att backa.')}}
  if(Math.hypot(st.x-rkX,st.z-rkZ)>12)findRocks(st.x,st.z);if(!(auto&&auto.n>2))for(const[rx,rz,rr]of rocks){const dx=st.x-rx,dz=st.z-rz,q=Math.hypot(dx,dz),m=rr+.5;if(q<m){st.x=rx+dx/q*m;st.z=rz+dz/q*m;nv*=.90}}
  const ed=Math.min(st.x-bx0,st.z-bz0,bx0+NW*NC-st.x,bz0+NH*NC-st.z);if(ed<430){const cx=bx0+NW*NC/2-st.x,cz=bz0+NH*NC/2-st.z;if(fx*cx+fz*cz<0){nv*=1-dt*4;nag('Fjället fortsätter, men inte spelet. Vänd om här.')}}
  const ac=(nv-v)/dt;st.v=nv;const smax=mix(.60,.13,clamp(Math.abs(nv)/20)),sv=clamp(sIn*smax,-.6,.6);st.steer=damp(st.steer,sv,Math.abs(nv)<4?5:8,dt);
  let yaw=nv*Math.tan(st.steer)/1.52;const yl=(on?7:4.8)*grip/Math.max(Math.abs(nv),1);yaw=clamp(yaw,-yl,yl);st.h-=yaw*dt;const tgt=Math.atan(nv*yaw/G);st.leanV+=((tgt-st.lean)*50-st.leanV*12)*dt;st.lean+=st.leanV*dt;
  st.x+=Math.sin(st.h)*nv*dt;st.z+=Math.cos(st.h)*nv*dt;st.y=damp(st.y,(hF+hB)/2,18,dt);const bu=(nzS(st.x/3.1,st.z/3.1,1)-.5)*clamp(Math.abs(nv)/7)*(on?.03:.16);st.heave=damp(st.heave,bu,20,dt);st.pitchV+=((-ac*.0085+(st.heave-bu)*.5-st.pitch)*120-st.pitchV*13)*dt;st.pitch+=st.pitchV*dt;gears(dt);
  // tillbaka på vägen: hjälpen tar över igen
  if((!auto||auto.road)&&Math.abs(n.d)<2.7&&nv>2.5&&n.s>70&&n.s<roadLen-170){const r=roadAt(n.s),dt_=fx*r.tx+fz*r.tz,dr=dt_>0?1:-1;const cr=(r.tx*dr)*fz-(r.tz*dr)*fx;if(Math.abs(dt_)>.90&&(Math.abs(inS)<.35||auto)){st.dir=dr;st.s=n.s;st.d=n.d*dr;st.psi=Math.asin(clamp(cr*1,-1,1));st.free=false;manual=0;if(auto){auto=null;cruise=true}}}}
function phys(dt){if(!S.run&&!st.demo){st.v=0;return}if(st.free)return physFree(dt);const r=roadD(st.s),k=r.k,ah=roadD(st.s+st.dir*(10+st.v*1.5));let kmax=0;for(let i=0;i<8;i++)kmax=Math.max(kmax,Math.abs(roadAt(st.s+st.dir*i*(6+st.v*.55)).k));
  if(gas>0||brk>0)cruise=false;const grip=mix(1,.62,S.wet)*mix(1,.5,S.cover);const vSafe=Math.min(cruise?21:60,Math.sqrt(4.6*grip/Math.max(kmax,1e-4)));
  let th=gas;if(cruise)th=clamp((vSafe-st.v)*.35,-.6,.7);let bk=brk;if(th<0){bk=-th;th=0}if(!cruise&&!gas&&!brk)bk=.03;st.thr=damp(st.thr,th,7,dt);
  const m=320,Pw=50000,Fd=.42*st.v*st.v+60+m*G*r.g,Fe=Math.min(Pw*st.thr/Math.max(st.v,3),m*5.2*grip);let a=(Fe-Fd)/m-bk*8.4*grip*(st.v>.1?1:0);if(Math.abs(st.d)>3.3)a-=1.6*(st.v>4?1:0);const v0=st.v;st.v=Math.max(0,st.v+a*dt);const ac=(st.v-v0)/dt;
  manual=damp(manual,Math.abs(inS)>.04?1:0,Math.abs(inS)>.04?9:1.1,dt);const goal=manual>.5?clamp(st.d,-2.6,2.6):1.6+.25*Math.sin(st.s/90),out=inS*st.d>.25;
  const kd=ah.k*.65+k*.35,ed=st.d-goal;const aRoad=st.v*st.v*kd,aFix=-(ed*.55+Math.sin(st.psi)*st.v*1.15)*clamp(st.v/4),edge=out?0:-Math.sign(st.d)*Math.max(0,Math.abs(st.d)-2.7)*3.2;
  let lat=aRoad+aFix*mix(1,.18,manual)+edge+inS*clamp(st.v/6)*mix(6,4.2,clamp((st.v-14)/25))*grip;lat=clamp(lat,-8.2*grip,8.2*grip);const tgt=Math.atan(lat/G);st.leanV+=((tgt-st.lean)*46-st.leanV*11)*dt;st.lean+=st.leanV*dt;
  const yaw=st.v>.5?G*Math.tan(st.lean)/Math.max(st.v,3.2):0;const ds=st.v*Math.cos(st.psi)/(1-st.d*k);st.s+=ds*dt*st.dir;st.d+=st.v*Math.sin(st.psi)*dt;st.psi+=(yaw-k*ds)*dt;st.psi=clamp(st.psi,-.9,.9);
  if(Math.abs(st.d)>3.45&&(out||Math.abs(st.d)>4)&&st.psi*st.d>0||(st.v<4&&Math.abs(inS)>.3&&S.run))return goFree();
  st.steer=damp(st.steer,clamp(yaw*1.5/Math.max(st.v,3),-.45,.45)-st.leanV*.03,10,dt);
  const bump=(nzS(st.s/57,st.d/40,1)-.5)*clamp(st.v/18)*(Math.abs(st.d)>3.2?.10:.028);st.pitchV+=((-ac*.0085-st.pitch)*120-st.pitchV*13)*dt;st.pitch+=st.pitchV*dt;st.heave=damp(st.heave,bump,16,dt);gears(dt);
  if(st.s>roadLen-160||st.s<60){st.s=st.dir>0?90:roadLen-190;st.psi=0;skipCam=true;fade()}}
let skipCam=true;const camP=new V3(),camT=new V3(),up=new V3(0,1,0),look={y:0,p:0,on:false,idle:0};
function rig(b){moveClip(cam.position);const L=U.uKeyDir.value,sx=b.clone(),q=52/2048*4;sx.x=Math.round(sx.x/q)*q;sx.z=Math.round(sx.z/q)*q;key.target.position.copy(sx);key.position.copy(sx).addScaledVector(L.y>.06?L:new V3(L.x,.06,L.z).normalize(),120);key.target.updateMatrixWorld()}
function poseBike(){let hd,g;if(st.free){bike.position.set(st.x,st.y+st.heave*.3,st.z);hd=st.h;g=st.g}else{const r=roadD(st.s),nx=-r.tz,nz_=r.tx,crown=.065*(1-Math.min(1,(st.d/3.4)**2));bike.position.set(r.x+nx*st.d,r.y+crown+st.heave*.3,r.z+nz_*st.d);hd=Math.atan2(r.tx*Math.cos(st.psi)+nx*Math.sin(st.psi),r.tz*Math.cos(st.psi)+nz_*Math.sin(st.psi));g=r.g}
  bike.rotation.set(0,hd+Math.PI,0,'YXZ');bike.rotateX(Math.atan(g));lean.rotation.set(-st.pitch,0,0);lean.rotation.z=S.camp?.17:-st.lean;lean.position.y=st.heave*.5;P.rider.rotation.z=-st.lean*.10;P.steer.rotation.y=S.camp?.35:-st.steer;P.frontwheel.rotation.x=-st.wheel;P.rearwheel.rotation.x=-st.wheel;U.uBike.value.copy(bike.position);return{hd,g}}
function pose(dt){const{hd,g}=poseBike();if(!look.on){look.idle+=dt;if(Math.abs(st.v)>2.5&&look.idle>.8){look.y=damp(look.y,0,2,dt);look.p=damp(look.p,0,2,dt)}}
  const f=new V3(Math.sin(hd),g*.8,Math.cos(hd)),sd=new V3(-f.z,0,f.x),b=bike.position;let p,t,fov=62;const port=cam.aspect<1;const T_=U.uTime.value;
  if(S.cam===0){const D=port?5.6:4.7;p=b.clone().addScaledVector(f,-D-Math.abs(st.v)*.018).addScaledVector(sd,-st.lean*1.1);p.y+=1.82;t=b.clone().addScaledVector(f,6+st.v*.12);t.y+=port?1.62:1.35;fov=(port?64:52)+Math.abs(st.v)*.34}
  else if(S.cam===1){p=b.clone().addScaledVector(f,port?-3.5:-2.9).addScaledVector(sd,1.5);p.y+=.72;t=b.clone().addScaledVector(f,port?.9:3.2);t.y+=port?1.0:1.05;fov=(port?74:58)+st.v*.3}
  else if(S.cam===2){lean.updateWorldMatrix(true,false);p=new V3(0,1.62,.10).applyMatrix4(lean.matrixWorld);t=p.clone().addScaledVector(f,10);t.y-=2.5;fov=port?86:72}
  else{const a=T_*.05+1;const R=15+5*Math.sin(T_*.07);p=b.clone().add(new V3(Math.cos(a)*R,3.4+2.4*Math.sin(T_*.09),Math.sin(a)*R));t=b.clone();t.y+=1.3;fov=port?52:40}
  if(look.y||look.p){const c=S.cam===2?p:b,Y=new V3(0,1,0);if(S.cam!==2){p.sub(c).applyAxisAngle(Y,look.y).add(c);p.y+=look.p*4}t.sub(c).applyAxisAngle(Y,look.y).add(c);t.y-=look.p*(S.cam===2?8:1.5)}
  P.rider.visible=S.cam!==2;if(S.cam!==2){let gy=gT(p.x,p.z)+(S.cam===1?.7:1.1);for(const w of bodies)if(Math.hypot(p.x-w[0],p.z-w[1])<w[2])gy=Math.max(gy,w[3]+.8);p.y=Math.max(p.y,gy)}
  const k=S.cam===2?1:1-Math.exp(-dt*(S.cam===3?3:look.on?20:st.free?6:9));if(skipCam){camP.copy(p);camT.copy(t);skipCam=false}else{const mv=b.clone().sub(lastB);camP.add(mv);camT.add(mv);camP.lerp(p,k);camT.lerp(t,k)}lastB.copy(b);
  const sh=Math.abs(st.v)*.00035*(S.cam===2?1.6:1)*(st.free?3:1);cam.position.copy(camP);cam.position.x+=Math.sin(T_*31)*sh;cam.position.y+=Math.sin(T_*37)*sh+st.heave*.4;up.set(0,1,0).addScaledVector(sd,(S.cam===2?.72:.16)*st.lean);cam.up.copy(up.normalize());cam.lookAt(camT);cam.fov=damp(cam.fov,fov,4,dt);cam.updateProjectionMatrix();
  const z=S.cam===3?0:1,cf=cam.getWorldDirection(new V3());U.uFocus.value.set(cam.position.x+cf.x*22*z,0,cam.position.z+cf.z*22*z);rig(b.clone().addScaledVector(f,z*9));U.uFogY.value=b.y-14;pM.uniforms.uVel.value.copy(f).multiplyScalar(st.v)}
/* ===== nattläger ===== */
let sizeW=null,keep=null;const veil=$('#veil');
const camp=makeCamp({THREE,scene,U,S,st,groundH:(x,z)=>groundH(x,z),bodies,patch,bike,roadDist,manG,campG,key,amb:()=>panoM.uniforms.uAmb.value,cut(s,jump){WX.lager.cov=s.night?.06:s.mist?.30:.40;WX.lager.fog=s.mist?.012:.00001;WX.lager.haze=s.mist?1.8:.9;S.t=s.t[0];if(jump){S.w={...WX.lager};S.wet=Math.min(S.wet,.15);skipDip=1;light();skyAll()}camCut=true}});
WX.lager={n:'Lugnt',i:'🏕️',cov:.4,haze:.9,fog:0,rain:0,snow:0,wind:.2,wet:0,st:0,hid:1};let skipDip=0,camCut=true;
const cineV=new V3();function cineStep(dt){if(!camp.step(dt))return endCamp();const c=camp.camO;cam.position.copy(c.p);cam.up.set(0,1,0);const T_=U.uTime.value;c.t.x+=Math.sin(T_*.5)*.004*c.p.distanceTo(c.t);c.t.y+=Math.sin(T_*.37)*.003*c.p.distanceTo(c.t);cam.lookAt(c.t);const a=cam.aspect;cam.fov=a<1?2*Math.atan(Math.tan(c.fov*Math.PI/360)/Math.pow(a,.62))*57.3:c.fov;cam.updateProjectionMatrix();poseBike();P.rider.visible=false;const d=cam.getWorldDirection(cineV);U.uFocus.value.set(cam.position.x+d.x*18,0,cam.position.z+d.z*18);rig(camp.C);U.uFogY.value=camp.C.y-5;U.uFogS.value=S.w.fog>.001?16:70;skyU.uCine.value=1;
  skipDip=Math.max(0,skipDip-dt*1.6);veil.style.opacity=Math.max(skipDip,c.end);const m=$('#say');if(m.textContent!==c.say&&c.say)m.textContent=c.say;m.style.opacity=c.say?1:0}
function beginCamp(){if(S.camp)return;veil.style.opacity=1;hud.hidden=true;keep={wx:S.wx,autoT:S.autoT,autoW:S.autoW};setTimeout(()=>{st.v=0;auto=null;S.camp=true;S.wx='lager';S.autoT=S.autoW=false;poseBike();if(!camp.start()){S.camp=false;S.wx=keep.wx;S.autoT=keep.autoT;S.autoW=keep.autoW;hud.hidden=false;veil.style.opacity=0;hint('Marken är för ojämn här. Rulla en bit till.',3);return}$('#cine').hidden=false;snd.camp(true);if(!TEST)size()},420)}
function endCamp(){if(!S.camp)return;veil.style.opacity=1;camp.stop();S.camp=false;S.wx='klart';S.autoT=true;S.autoW=keep?.autoW||false;S.t=6.8;S.w={...WX.klart,fog:.0004};U.uFogS.value=70;skyU.uCine.value=0;$('#cine').hidden=true;$('#say').style.opacity=0;hud.hidden=false;cruise=false;skipCam=true;snd.camp(false);if(!TEST)size();poseBike();light();skyAll();ui();acts();setTimeout(()=>veil.style.opacity=0,120);hint('Packat och klart. Gasa när du vill vidare.',5)}
const lastB=new V3();
function wx(dt){const w=S.w,q=WX[S.wx],k=1-Math.exp(-dt*(fast>0?1.6:.42));for(const n of['cov','haze','rain','snow','wind','st'])w[n]=mix(w[n],q[n],k);w.fog=Math.exp(mix(Math.log(w.fog+1e-6),Math.log(q.fog+1e-6),k))-1e-6;S.wet=damp(S.wet,q.wet,q.wet>S.wet?.28:.07,dt);S.cover=damp(S.cover,q.snow>0?1:0,q.snow>0?.10:.10,dt);U.uCloudOff.value.x-=dt*(9+w.wind*16);U.uCloudOff.value.y-=dt*(4+w.wind*6);
  flash=Math.max(0,flash-dt*5);if(S.wx==='aska'&&w.st>.7){nextFlash-=dt;if(nextFlash<0){flash=.7+rnd()*.8;nextFlash=rnd()<.35?.12:4+rnd()*8;snd.thunder(1+rnd()*3)}}}

/* ===== ljud ===== */
const snd={on:false,init(){if(this.x)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const x=this.x=new C(),sr=x.sampleRate;this.m=x.createGain();this.m.gain.value=0;const cp=x.createDynamicsCompressor();this.m.connect(cp).connect(x.destination);
  // tvåcylindrig radmotor: ojämna tändningar (180°/540°)
  const mk=(rpm,rough)=>{const cyc=120/rpm,N=24,len=Math.floor(sr*cyc*N),b=x.createBuffer(1,len,sr),d=b.getChannelData(0);for(let c=0;c<N;c++)for(const[ph,g]of[[0,1],[.25,.86]]){const o=Math.floor((c+ph)*cyc*sr),A=g*(.88+rnd()*.24);for(let i=0;i<sr*.075;i++){const t=i/sr,e=Math.exp(-t*(52+rough*20));d[(o+i)%len]+=A*e*(Math.sin(6.283*(74+rough*30)*t)*.9+Math.sin(6.283*(163+rough*40)*t+.6)*.55+Math.sin(6.283*318*t)*.22+(rnd()*2-1)*.30*Math.exp(-t*110))}}let mx=0;for(const v of d)mx=Math.max(mx,Math.abs(v));for(let i=0;i<len;i++)d[i]=Math.tanh(d[i]/mx*1.7)*.75;const s=x.createBufferSource();s.buffer=b;s.loop=true;const g=x.createGain();g.gain.value=0;s.connect(g);s.start();return{s,g,rpm}};
  this.lp=x.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=900;this.lp.connect(this.m);this.e=[mk(1500,0),mk(3600,1)];this.e.forEach(e=>e.g.connect(this.lp));
  const nb=x.createBuffer(1,sr*3,sr),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=rnd()*2-1;this.nb=nb;const ns=(t,f,q)=>{const s=x.createBufferSource();s.buffer=nb;s.loop=true;const fl=x.createBiquadFilter();fl.type=t;fl.frequency.value=f;fl.Q.value=q;const g=x.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(this.m);s.start(0,rnd()*2);return{g,fl}};this.wind=ns('bandpass',420,.5);this.rain=ns('highpass',2600,.3);this.tyre=ns('lowpass',210,.4);this.on=true},
 camp(o){this.cp=o;if(!this.x)return;o?this.music():this.mg?.gain.setTargetAtTime(0,this.x.currentTime,1.2)},music(){const x=this.x,t0=x.currentTime+.4;if(!S.snd)return;const g=this.mg=x.createGain();g.gain.value=0;g.gain.setTargetAtTime(.50,t0,3);const cv=x.createConvolver(),L=x.sampleRate*4,ir=x.createBuffer(2,L,x.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}cv.buffer=ir;const wet=x.createGain();wet.gain.value=.55;g.connect(this.m);g.connect(cv).connect(wet).connect(this.m);const lp=x.createBiquadFilter();lp.type='lowpass';lp.frequency.value=850;lp.connect(g);const hz=n=>440*Math.pow(2,(n-69)/12);const ch=[[38,57,62,66,69],[35,54,62,66,74],[43,55,59,66,71],[45,57,61,64,71],[38,57,62,66,76],[31,55,62,67,71],[40,55,59,66,71],[45,57,62,64,69]];const T=7.2;for(let b=0;b<16;b++){const c=ch[b%8],t=t0+b*T;for(const[i,n]of c.entries())for(const dt of[-4,5]){const o=x.createOscillator(),a=x.createGain();o.type=i?'triangle':'sine';o.frequency.value=hz(n);o.detune.value=dt;const v=i?.030:.075;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+2.6);a.gain.setValueAtTime(v,t+T-1);a.gain.linearRampToValueAtTime(0,t+T+2.4);o.connect(a).connect(lp);o.start(t);o.stop(t+T+2.6)}if(b)for(let k=0;k<4;k++){if(rnd()<.35)continue;const n=c[1+Math.floor(rnd()*4)]+12*(rnd()<.6?1:2),q=t+k*1.8+rnd()*.05,o=x.createOscillator(),o2=x.createOscillator(),a=x.createGain(),v=.05+rnd()*.05;o.frequency.value=hz(n);o2.frequency.value=hz(n)*2.003;o2.type='sine';a.gain.setValueAtTime(0,q);a.gain.linearRampToValueAtTime(v,q+.012);a.gain.exponentialRampToValueAtTime(.0004,q+3.4);const b2=x.createGain();b2.gain.value=.22;o.connect(a);o2.connect(b2).connect(a);a.connect(g);for(const z of[o,o2]){z.start(q);z.stop(q+3.5)}}}},up(){const x=this.x;if(!x)return;if(this.cp){const t=x.currentTime,s=(p,v)=>p.setTargetAtTime(v,t,.5);s(this.m.gain,S.snd?.8:0);for(const e of this.e)s(e.g.gain,0);s(this.wind.g.gain,.035);s(this.wind.fl.frequency,340);s(this.tyre.g.gain,.05+.03*Math.sin(U.uTime.value*.8));const i=camp.camO.si;s(this.rain.g.gain,i===4||i===5?.016:0);return}const t=x.currentTime,s=(p,v,c=.06)=>p.setTargetAtTime(v,t,c),r=st.rpm,b=ss(2000,3400,r);s(this.m.gain,S.snd&&S.run?.8:0,.2);for(const e of this.e)s(e.s.playbackRate,r/e.rpm,.04);const l=.16+.42*st.thr;s(this.e[0].g.gain,(1-b)*l);s(this.e[1].g.gain,b*l*.8);s(this.lp.frequency,500+st.thr*2300+r*.18);const v=st.v/33;s(this.wind.g.gain,.03+.05*S.w.wind+.30*v*v);s(this.wind.fl.frequency,300+900*v);s(this.rain.g.gain,S.w.rain*.10);s(this.tyre.g.gain,Math.abs(.35*v)+(st.free||Math.abs(st.d)>3.2?Math.min(.5,Math.abs(v)*1.6):0))},
 thunder(d){const x=this.x;if(!x||!S.snd)return;const s=x.createBufferSource();s.buffer=this.nb;s.playbackRate.value=.35;const f=x.createBiquadFilter();f.type='lowpass';f.frequency.value=150;const g=x.createGain(),t=x.currentTime+d;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.1,t+.05);g.gain.exponentialRampToValueAtTime(.35,t+.6);g.gain.linearRampToValueAtTime(.55,t+1);g.gain.exponentialRampToValueAtTime(.001,t+5);s.connect(f).connect(g).connect(this.m);s.start(t);s.stop(t+5.2)}};

/* ===== gränssnitt ===== */
const hud=$('#hud'),sheet=$('#sheet'),fade=()=>{const c=$('#c');c.style.transition='none';c.style.opacity=0;requestAnimationFrame(()=>{c.style.transition='opacity 1.2s';c.style.opacity=1})};
const store=()=>{try{localStorage.setItem('fjall-kor',JSON.stringify({snd:S.snd}))}catch{}};try{S.snd=JSON.parse(localStorage.getItem('fjall-kor')||'{}').snd??true}catch{}
const acts_=$('#acts');let actK='';function acts(){const o=[];if(S.run&&!S.camp){const p=bike.position,l=lakeNear(p.x,p.z,300),stp=Math.abs(st.v)<.6;if(auto)o.push(['x','Avbryt']);else{if(st.free&&stp&&roadDist(p.x,p.z)>10)o.push(['camp','🏕️ Slå läger här']);if(l&&!(st.free&&l.d<60))o.push(['lake','💧 Kör till sjön']);if(st.free&&st.near.dist>6)o.push(['road','↩ Till vägen'])}}const k=o.map(x=>x[0]).join();if(k!==actK){actK=k;acts_.innerHTML=o.map(x=>`<button data-a="${x[0]}">${x[1]}</button>`).join('')}}
function toLake(){const p=bike.position,l=lakeNear(p.x,p.z,1e9);if(!l)return;const[bx,bz,br,lv]=l.b,d=Math.hypot(bx-p.x,bz-p.z),ux=(bx-p.x)/d,uz=(bz-p.z)/d;let q=0;while(q<d){const x=p.x+ux*q,z=p.z+uz*q;if(Math.hypot(x-bx,z-bz)<br&&groundH(x,z)<lv+.05)break;q+=1}q=Math.max(0,q-5);if(!st.free)goFree();auto={x:p.x+ux*q,z:p.z+uz*q}}
acts_.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a==='camp')beginCamp();else if(a==='lake')toLake();else if(a==='road')auto={road:1};else if(a==='x')auto=null;actK='-';acts()};
const phase=()=>{const am=S.t<13;return elD<-10?'Natt':elD<-1?(am?'Gryning':'Skymning'):elD<6?(am?'Morgonljus':'Kvällssol'):am?'Förmiddag':'Eftermiddag'};
function ui(){$('#wx').innerHTML=Object.entries(WX).filter(e=>!e[1].hid).map(([k,v])=>`<button data-w="${k}" aria-pressed="${S.wx===k}">${v.i}<small>${v.n}</small></button>`).join('');$('#aT').setAttribute('aria-pressed',S.autoT);$('#aW').setAttribute('aria-pressed',S.autoW);$('#mSnd').textContent=S.snd?'Ljud: på':'Ljud: av';$('#bWx').innerHTML=`${WX[S.wx].i}<small>Väder</small>`}
function clock(){const h=Math.floor(S.t),m=Math.floor((S.t-h)*60);$('#clock').textContent=`${String(h%24).padStart(2,'0')}.${String(m).padStart(2,'0')}`;$('#phase').textContent=phase()}
let hintT=0;const hint=(t,s=4)=>{const h=$('#hint');h.textContent=t;h.style.opacity=1;hintT=s};
const open=o=>{sheet.hidden=!o;for(const i of['#gas','#brk','#steer'])$(i).hidden=o;if(o){$('#tod').value=S.t;clock()}};
$('#bWx').onclick=()=>open(sheet.hidden);$('#x').onclick=()=>open(false);$('#wx').onclick=e=>{const b=e.target.closest('[data-w]');if(b){S.wx=b.dataset.w;S.autoW=false;fast=5;if(S.wx==='skur'&&(elD<6||elD>30)){S.t=17.2;$('#tod').value=S.t}ui()}};
$('#tod').oninput=e=>{S.t=+e.target.value%24;S.autoT=false;fast=1.2;ui();light();clock()};$('#aT').onclick=()=>{S.autoT=!S.autoT;ui()};$('#aW').onclick=()=>{S.autoW=!S.autoW;ui()};
$('#bCam').onclick=()=>{S.cam=(S.cam+1)%4;skipCam=true;hint(['Bakom','Nära vägen','Från sadeln','Runt om'][S.cam],1.4)};$('#mSnd').onclick=()=>{S.snd=!S.snd;store();ui()};
$('#mFs').onclick=()=>{const d=document;(d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen())?.catch?.(()=>hint('Helskärm går inte här',1.6))};
const hold=(el,f)=>{el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('on');f(1)});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>{el.classList.remove('on');f(0)})};hold($('#gas'),v=>gas=v);hold($('#brk'),v=>brk=v);
{const s=$('#steer'),k=$('#knob');let id=null;const mv=e=>{const r=s.getBoundingClientRect(),x=clamp((e.clientX-r.left-r.width/2)/(r.width/2-31),-1,1);inS=Math.sign(x)*Math.pow(Math.abs(x),1.35);k.style.translate=x*43+'px 0'};s.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;s.setPointerCapture(id);mv(e)});s.addEventListener('pointermove',e=>e.pointerId===id&&mv(e));for(const n of['pointerup','pointercancel'])s.addEventListener(n,()=>{id=null;inS=0;k.style.translate='0 0'})}
const keys={};addEventListener('keydown',e=>{keys[e.key]=1;kb()});addEventListener('keyup',e=>{keys[e.key]=0;kb()});const kb=()=>{gas=keys.ArrowUp||keys.w?1:0;brk=keys.ArrowDown||keys.s?1:0;inS=(keys.ArrowRight||keys.d?.7:0)-(keys.ArrowLeft||keys.a?.7:0)};
let begun=false;const menu=o=>{$('#start').hidden=!o;hud.hidden=o||!begun;S.run=!o;if(o){open(false);$('#go').textContent=begun?'Fortsätt':'Kör';$('#mRe').hidden=!begun}};
const reset=()=>{auto=null;cruise=true;manual=0;Object.assign(st,{s:90,d:1.6,dir:1,v:12,psi:0,lean:0,leanV:0,free:false,steer:0});skipCam=true;look.y=look.p=0};
function begin(){const first=!begun;begun=true;st.demo=false;snd.init();snd.x?.resume();menu(false);S.cam=0;skipCam=true;look.y=look.p=0;ui();acts();if(first)hint('Hojen rullar själv. Styr ut från vägen när du vill utforska.',7)}
$('#go').onclick=begin;$('#mRe').onclick=()=>{reset();begin()};
$('#mLake').onclick=()=>{const t=tarns[0],n=nearRoad(t[0],t[1]);reset();const r=roadAt(n.s),dx=t[0]-r.x,dz=t[1]-r.z,d=Math.hypot(dx,dz);let q=20;while(q<d&&groundH(r.x+dx/d*q,r.z+dz/d*q)>t[3]+.05)q++;q-=9;Object.assign(st,{free:true,v:0,x:r.x+dx/d*q,z:r.z+dz/d*q,h:Math.atan2(dx,dz)});st.y=groundH(st.x,st.z);st.near=nearRoad(st.x,st.z);cruise=false;S.t=18.4;fast=2;begin();skyAll();hint('Dra med fingret för att se dig omkring.',6)};
$('#mHow').onclick=()=>{$('#how').hidden=!$('#how').hidden};$('#bMenu').onclick=()=>menu(true);$('#skip').onclick=endCamp;
{const c=$('#c');let id=null,lx,ly;c.addEventListener('pointerdown',e=>{if(!S.run||S.camp||id!==null)return;id=e.pointerId;lx=e.clientX;ly=e.clientY;look.on=true;c.setPointerCapture(id)});c.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;look.y-=(e.clientX-lx)*.006;look.p=clamp(look.p+(e.clientY-ly)*.004,-.3,1);lx=e.clientX;ly=e.clientY;look.idle=0});for(const n of['pointerup','pointercancel'])c.addEventListener(n,e=>{if(e.pointerId===id){id=null;look.on=false;look.idle=0}})}
addEventListener('resize',()=>size());document.addEventListener('visibilitychange',()=>{if(document.hidden)snd.x?.suspend();else snd.x?.resume()});

/* ===== start ===== */
pr=Math.min(devicePixelRatio,TEST?1:1.5);size();
let last=performance.now(),ema=16,qT=0,wT=40,uiT=0;
function tick(dt){U.uTime.value+=dt;fast=Math.max(0,fast-dt);if(S.autoT&&S.run)S.t=(S.t+dt*(elD<-11?.055:.022))%24;if(S.autoW){wT-=dt;if(wT<0){wT=45+rnd()*35;const k=Object.keys(WX).filter(q=>!WX[q].hid);S.wx=k[Math.floor(rnd()*k.length)];ui()}}
  if(S.camp)fast=.5;wx(dt);light();let n=Math.max(1,Math.ceil(dt/.012));if(S.camp)cineStep(dt);else{for(let i=0;i<n;i++)phys(dt/n);pose(dt)}}
function loop(now){const raw=now-last;last=now;const dt=Math.min(.05,raw/1000);ema=mix(ema,Math.min(raw,120),.04);tick(dt);SL=fast>0?24:96;if(slice>=SL)slice=0;skyStep();render();snd.up();
  qT+=dt;if(qT>2.2){qT=0;const mx=Math.min(devicePixelRatio,1.75);if(!S.camp&&ema>24&&pr>.62){pr=Math.max(.62,pr*.86);size();if(pr<.9)veg.forEach(m=>m.geometry.instanceCount=Math.max(m.geometry.userData.n*.45,m.geometry.instanceCount*.85|0))}else if(!S.camp&&ema<14&&pr<mx){pr=Math.min(mx,pr*1.08);size()}}
  uiT-=dt;if(uiT<0){uiT=.2;acts();$('#kmh').textContent=Math.round(Math.abs(st.v)*3.6);$('#pos').textContent=st.free&&st.near.dist>6?`${Math.round(st.near.dist)} m från vägen`:`${(st.s/1000).toFixed(1).replace('.',',')} km · ${Math.round(bike.position.y)} m ö.h.`;if(!sheet.hidden){clock();if(S.autoT&&document.activeElement!==$('#tod'))$('#tod').value=S.t}}if(hintT>0&&(hintT-=dt)<=0)$('#hint').style.opacity=0}
requestAnimationFrame(()=>veil.style.opacity=0);
st.demo=true;st.v=17;S.cam=TEST?0:3;ui();
if(TEST){window.DBG={S,st,U,cam,WX,shot(o){Object.assign(S,o);if(o.s)st.s=o.s;S.w={...WX[S.wx]};S.wet=WX[S.wx].wet;S.cover=WX[S.wx].snow>0?1:0;if(o.lean!=null)st.lean=o.lean;skipCam=true;U.uTime.value+=13;pose(.016);cam.fov=cam.aspect<1?68:58;cam.updateProjectionMatrix();skyAll();pose(.016);render()},tick,render,phys,camp,WXs:WX,goFree,toLake,tarns,nearRoad,groundH,beginCamp,endCamp,size,gas:v=>gas=v,setAuto:v=>auto=v,getAuto:()=>auto,cs(i,k){const s=camp.shots[i];camp.seek(i,s.d*k);S.t=mix(s.t[0],s.t[1],k);WX.lager.cov=s.night?.06:s.mist?.30:.40;WX.lager.fog=s.mist?.012:.00001;S.w={...WX.lager};S.wet=0;U.uTime.value+=3;light();cineStep(1e-4);skyAll();render()}}}
else{pose(.016);skyAll();ren.setAnimationLoop(loop)}
$('#go').disabled=false;$('#go').textContent='Kör';window.__ready=true;
