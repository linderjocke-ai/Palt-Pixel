// Den målade stilen: egna ljusband, varma ljus och kalla skuggor, dis mot horisonten. Färgerna är skärmfärger rakt av.
import * as THREE from 'three';
export const V3=THREE.Vector3,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hsh=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hsh(i,j),hsh(i+1,j),f),mix(hsh(i,j+1),hsh(i+1,j+1),f),g)};
export const fbm=(x,y,o=4)=>{let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*noise(x,y);n+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/n};
const C=h=>new THREE.Color(h),c3=a=>new V3(...a);
// två stämningar: solnedgång och natt
export const MOOD={
 kvall:{dir:[-.85,.31,-.47],sun:[1.40,1.10,.80],sha:[.56,.51,.62],amb:[.76,.72,.86],fogA:'#d3a596',fogB:'#f6b584',fogD:.00034,mist:.74,top:'#486487',mid:'#a89a9e',low:'#efbb8d',glow:'#ffbf7c',night:0,cl:'#f8cb92',cd:'#cf9489',water:'#6f6f8c',exp:1},
 natt:{dir:[.35,.62,-.70],sun:[.74,.86,.92],sha:[.35,.39,.58],amb:[.48,.52,.72],fogA:'#2a3156',fogB:'#2c365c',fogD:.00042,mist:.55,top:'#080e26',mid:'#161e3e',low:'#2d3860',glow:'#2d3860',night:1,cl:'#4a4c7c',cd:'#262b52',water:'#1b5263',exp:1}};
export const U={uTime:{value:0},uWind:{value:1},uDir:{value:new V3(0,1,0)},uSun:{value:new V3},uSha:{value:new V3},uAmb:{value:new V3},uFogA:{value:C(0)},uFogB:{value:C(0)},uFogD:{value:0},uMist:{value:0},uTop:{value:C(0)},uMid:{value:C(0)},uLow:{value:C(0)},uGlow:{value:C(0)},uNight:{value:0},uCl:{value:C(0)},uCd:{value:C(0)},uWater:{value:C(0)},uLampP:{value:new V3(0,-99,0)},uLampC:{value:new V3},uHeadP:{value:new V3},uHeadD:{value:new V3(0,0,1)},uHead:{value:0},uSunP:{value:new V3(-.94,.105,-.33).normalize()},uClip:{value:-1e4},uPack:{value:new V3},uTex:{value:null},uMap:{value:null},uMapS:{value:1500},uFocus:{value:new V3}};
export function mood(k){const a=MOOD.kvall,b=MOOD.natt,m=n=>c3(a[n]).lerp(c3(b[n]),k),q=n=>C(a[n]).lerp(C(b[n]),k);U.uDir.value.copy(k<.5?c3(a.dir):c3(b.dir)).normalize();const dip=1-.55*Math.max(0,1-Math.abs(k-.5)*5);
 U.uSun.value.copy(m('sun')).multiplyScalar(dip);for(const[u,n]of[['uSha','sha'],['uAmb','amb']])U[u].value.copy(m(n));for(const[u,n]of[['uFogA','fogA'],['uFogB','fogB'],['uTop','top'],['uMid','mid'],['uLow','low'],['uGlow','glow'],['uCl','cl'],['uCd','cd'],['uWater','water']])U[u].value.copy(q(n));U.uFogD.value=mix(a.fogD,b.fogD,k);U.uMist.value=mix(a.mist,b.mist,k);U.uNight.value=k;U.uSunP.value.set(-.875,.180-.42*ss(0,.6,k),-.485).normalize()}
export const GL_U=`float sst(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
uniform float uTime,uWind,uFogD,uMist,uNight,uHead,uClip,uMapS; uniform vec3 uDir,uSun,uSha,uAmb,uFogA,uFogB,uTop,uMid,uLow,uGlow,uCl,uCd,uWater,uLampP,uLampC,uHeadP,uHeadD,uSunP,uPack,uFocus; uniform sampler2D uTex,uMap;
`;
export const GL_SKY=`
vec3 fogC(vec3 v){ vec2 a=normalize(v.xz+1e-5),s=normalize(uSunP.xz); float k=max(dot(a,s),0.); return mix(uFogA,uFogB,k*k*k); }
vec3 skyC(vec3 d){ float h=max(d.y,0.); vec2 a=normalize(d.xz+1e-5),s=normalize(uSunP.xz); float k=max(dot(a,s)*.5+.5,0.);
  vec3 low=mix(uLow*.94,uGlow,k*k*k); vec3 c=mix(low,uMid,sst(.10,.36,h-.05*k)); c=mix(c,uTop,sst(.24,.62,h));
  float g=max(dot(d,uSunP),0.); c+=uGlow*(1.-uNight)*(pow(g,14.)*.10+pow(g,160.)*.16); c=mix(fogC(d),c,sst(-.02,.10,h)); return c; }
vec3 air(vec3 c,vec3 w){ vec3 d=w-cameraPosition; float L=length(d); vec3 f=fogC(d/L); float k=1.-exp(-pow(L*uFogD,1.15)*1.7);
  float m=uMist*(1.-exp(-max(L-90.,0.)*.0021))*exp(-max(w.y-6.,0.)*.0125); return mix(c,f,clamp(k+m*(1.-k),0.,1.)); }
`;
const VS=(o)=>`
#include <common>
#ifdef USE_COLOR
#endif
#include <color_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
${GL_U}
attribute float aM; varying vec3 vW,vN,vL; varying float vM; ${o.vp||''}
void main(){
 #include <color_vertex>
 #include <beginnormal_vertex>
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <defaultnormal_vertex>
 #include <begin_vertex>
 #include <skinning_vertex>
 vM=aM; vL=position; mat4 M=modelMatrix;
 #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
 #endif
 vec4 W=M*vec4(transformed,1.); vec3 wn=normalize(mat3(M)*objectNormal);
 if(aM>1.5&&aM<2.5){ vec3 o=M[3].xyz; float a=max(W.y-o.y,0.); float g=sin(uTime*1.1+o.x*.11+o.z*.07)*.5+.5; W.x+=a*a*.0016*uWind*(sin(uTime*1.7+o.x+o.z)+g); W.xyz+=.030*uWind*sin(uTime*vec3(2.3,2.9,2.1)+W.yzx*1.7)*step(.5,a); }
 if(aM>4.5&&aM<5.5) W.xyz+=uPack;
 ${o.v||''}
 vW=W.xyz; vN=wn; vec4 mvPosition=viewMatrix*W; gl_Position=projectionMatrix*mvPosition;
 vec4 worldPosition=W;
 #include <shadowmap_vertex>
}`;
const FS=(o)=>`
#include <common>
#include <packing>
#include <color_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${GL_U}${GL_SKY}
uniform vec3 uCol; varying vec3 vW,vN,vL; varying float vM; ${o.fp||''}
void main(){
 if(vW.y<uClip) discard;
 vec3 al=uCol;
 #ifdef USE_COLOR
  al*=vColor;
 #endif
 vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 V=normalize(cameraPosition-vW); vec3 nf=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(nf,V)<0.) nf=-nf;
 float flat_=0.,wrap=.10,soft=.30,em=0.,gl=0.; vec3 add=vec3(0.);
 if(vM>.5&&vM<1.5){ float r=texture2D(uTex,vec2(atan(vL.x,vL.z)*.11+vW.x*.03,vL.y*.55)).b,q=texture2D(uTex,vec2(atan(vL.x,vL.z)*.06+.3,vL.y*1.9)).a; al=mix(al,vec3(.13,.11,.11),sst(.70,.725,q*.72+r*.30)); }
 if(vM>1.5&&vM<2.5){ N=normalize(mix(N,nf,.55)); wrap=.34; soft=.42; }
 if(vM>2.5&&vM<3.5){ N=normalize(mix(N,nf,.86)); soft=.55; float t=texture2D(uTex,vW.xz*.23).b*.34+texture2D(uTex,vW.xz*1.1).a*.16; float k=sst(.845,.865,N.y*.62+t*1.25); al*=.93+.14*texture2D(uTex,vW.xz*.09+vW.y*.13).r; k*=sst(.42,.52,texture2D(uTex,vW.xz*.021+.4).b); al=mix(al,mix(vec3(.30,.335,.13),vec3(.36,.39,.16),texture2D(uTex,vW.xz*.4).r),k*uMoss(vW)); N=normalize(mix(N,vec3(0.,1.,0.),.35*k)); }
 if(vM>3.5&&vM<4.5){ vec3 R=reflect(-V,N); float y=R.y*.5+.5; float b=sst(.40,.46,y)*.55+sst(.70,.80,y)*.45; add=mix(uFogA*.18,mix(uLow,uMid,.35),b)*al*.95; gl=1.; }
 ${o.f||''}
 float sh=1.;
 #ifdef USE_SHADOWMAP
  sh=getShadowMask();
 #endif
 float l=dot(N,uDir),b=sst(-wrap,soft,l)*sh; vec3 am=mix(uSha,uAmb,clamp(N.y*.5+.5,0.,1.)); vec3 c=al*mix(am,uSun,b);
 float rim=pow(1.-max(dot(N,V),0.),2.4)*sst(-.35,.5,l)*mix(.35,1.,sh); c+=(al*.7+.05)*uSun*rim*.42*(1.-.55*uNight); if(vM>1.5&&vM<2.5) c+=al*uSun*pow(max(dot(-V,uSunP),0.),3.)*pow(1.-max(dot(N,V),0.),1.5)*.9*(1.-uNight);
 c=mix(c,add*mix(.75,1.15,b)+al*.12,gl*.85);
 vec3 q=uLampP-vW; float qd=length(q),la=max(dot(N,q/qd)*.7+.3,0.)/(2.1+qd*qd*.15)*sst(14.,2.,qd); c+=al*uLampC*la*${o.lamp??'1.'};
 if(uHead>.01){ vec3 h=vW-uHeadP; float hd=length(h); c+=al*vec3(1.,.90,.66)*uHead*sst(.80,.97,dot(h/hd,uHeadD))*(max(dot(N,-h/hd),0.)*.6+.4)/(1.+hd*.07)*sst(48.,8.,hd); }
 ${o.f2||''}
 gl_FragColor=vec4(air(c,vW)+em*al,1.);
}`.replace('void main(){',`float uMoss(vec3 w){ return ${o.moss??'1.'}; }\nvoid main(){`);
export function paint(o={}){const m=new THREE.ShaderMaterial({uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),...U,uCol:{value:C(o.color??0xffffff)},...(o.u||{})},vertexShader:VS(o),fragmentShader:FS(o),lights:true,vertexColors:o.vc!==false,side:o.side??THREE.FrontSide,...(o.m||{})});return m}
// hjälp för att bygga former: allt blir trianglar med färg och materialslag
export class Geo{constructor(){this.p=[];this.n=[];this.c=[];this.m=[]}
 tri(a,b,c,col,m=0,na,nb,nc){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);for(const[q,r]of[[a,na],[b,nb],[c,nc]]){this.p.push(...q);this.n.push(...(r||n));this.c.push(col.r,col.g,col.b);this.m.push(m)}}
 add(g,mat,col,m=0,f){g=g.index?g.toNonIndexed():g;const P=g.attributes.position,N=g.attributes.normal,v=new V3,w=new V3,nm=new THREE.Matrix3().getNormalMatrix(mat),c=new THREE.Color;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(mat);w.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();c.set(col);f&&f(v,w,c);this.p.push(v.x,v.y,v.z);this.n.push(w.x,w.y,w.z);this.c.push(c.r,c.g,c.b);this.m.push(m)}return this}
 done(){const g=new THREE.BufferGeometry();for(const[k,a,n]of[['position',this.p,3],['normal',this.n,3],['color',this.c,3],['aM',this.m,1]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));return g}}
// en liten kaklad textur: R fasettons ton, G avstånd till kant, B mjukt brus, A finare brus
export function makeTex(N=512){const r=rng(7),K=16,pt=[];for(let i=0;i<K*K;i++)pt.push([r(),r(),r()]);const pn=(x,y,k)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const h=(a,b)=>hsh(((a%k)+k)%k+k*31,((b%k)+k)%k+k*17);return mix(mix(h(i,j),h(i+1,j),f),mix(h(i,j+1),h(i+1,j+1),f),g)};const d=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*K,v=y/N*K,i=Math.floor(u),j=Math.floor(v);let a=9,b=9,t=0;for(let q=-1;q<2;q++)for(let w=-1;w<2;w++){const p=pt[((j+q+K)%K)*K+(i+w+K)%K],e=(i+w+p[0]-u)**2+(j+q+p[1]-v)**2;if(e<a){b=a;a=e;t=p[2]}else if(e<b)b=e}
  const s=x/N,z=y/N,n=(pn(s*8,z*8,8)*.55+pn(s*16,z*16,16)*.28+pn(s*32,z*32,32)*.17),f=(pn(s*32,z*32,32)*.5+pn(s*64,z*64,64)*.32+pn(s*128,z*128,128)*.18),o=(y*N+x)*4;d[o]=t*255;d[o+1]=clamp((Math.sqrt(b)-Math.sqrt(a))*1.4)*255;d[o+2]=clamp((n-.5)*1.5+.5)*255;d[o+3]=clamp((f-.5)*1.6+.5)*255}
 const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
