// Bilden: skuggor som bakas en gång för hela platsen (video-steg 6), skuggning i hörn och vrår, och färgton
import * as THREE from 'three';
const V3=THREE.Vector3;
/* så läser materialen den bakade skuggan: uGM = färdig skuggkarta på marken, uWS = djup sett från ljuset för sådant som sticker upp */
export const BAKAD=`
uniform sampler2D uGM; uniform highp sampler2D uWS; uniform mat4 uWM; uniform vec4 uGB;
float bakG(vec2 p){ if(uGB.w<.5) return 1.; vec2 q=(p-uGB.xy)/uGB.z; vec2 e=min(q,1.-q); float k=clamp(min(e.x,e.y)*9.,0.,1.); if(k<=0.) return 1.; return mix(1.,texture2D(uGM,q).r,k); }
float bakV(vec3 w,float b){ if(uGB.w<.5) return 1.; vec3 q=(uWM*vec4(w,1.)).xyz; vec2 e=min(q.xy,1.-q.xy); float k=clamp(min(e.x,e.y)*9.,0.,1.); if(k<=0.) return 1.; float z=q.z-b*.002,s=0.; const float d=1.1/2048.; s+=step(z,texture2D(uWS,q.xy+vec2(-d,-d*.4)).r)+step(z,texture2D(uWS,q.xy+vec2(d*.4,-d)).r)+step(z,texture2D(uWS,q.xy+vec2(d,d*.4)).r)+step(z,texture2D(uWS,q.xy+vec2(-d*.4,d)).r); return mix(1.,s*.25,k); }
`;
export function makeBild({U,scene,ren,pass,fsM,COMMON,land}){
 const R=128,N=2048,c=new THREE.OrthographicCamera(-R,R,R,-R,1,501);c.layers.set(3);c.up.set(0,1,0);
 const dt=new THREE.DepthTexture(N,N,THREE.UnsignedIntType);dt.minFilter=dt.magFilter=THREE.NearestFilter;const wr=new THREE.WebGLRenderTarget(N,N,{depthTexture:dt,depthBuffer:true,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});
 const mr=[0,1].map(()=>new THREE.WebGLRenderTarget(N,N,{depthBuffer:false,format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}));
 const om=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false}),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 U.uGM={value:mr[0].texture};U.uWS={value:dt};U.uWM={value:new THREE.Matrix4()};U.uGB={value:new THREE.Vector4(0,0,1,0)};
 // hur långt bort det som skuggar är avgör hur mjuk kanten blir: skarpt vid stammen, mjukt under kronan
 const gm=fsM('varying vec2 vUv; precision highp sampler2D; '+COMMON+'uniform highp sampler2D uWS; uniform mat4 uWM; uniform vec4 uGB; void main(){ vec2 p=uGB.xy+vUv*uGB.z; float y=terrH(p)+micro(p)*smoothstep(5.,17.,abs(surf(p).z)); vec3 q=(uWM*vec4(p.x,y+.10,p.y,1.)).xyz; float a=fract(sin(dot(vUv,vec2(12.9898,78.233)))*43758.5)*6.283,b=0.,n=0.; const float T=1./2048.; for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.)*7.*T,t=a+float(i)*2.39996; float d=texture2D(uWS,q.xy+vec2(cos(t),sin(t))*r).r; if(d<q.z-.0006){ b+=q.z-d; n+=1.; } } if(n<.5){ gl_FragColor=vec4(1.); return; } float w=clamp(b/n*500.*.055/.125,.9,6.)*T,s=0.; for(int i=0;i<24;i++){ float r=sqrt((float(i)+.5)/24.)*w,t=a+float(i)*2.39996; s+=step(q.z-.0006,texture2D(uWS,q.xy+vec2(cos(t),sin(t))*r).r); } gl_FragColor=vec4(vec3(s/24.),1.); }',{...U});
 const bl=fsM('varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ float c=0.,w=0.; for(int i=-2;i<=2;i++){ float k=exp(-float(i*i)*.45); c+=texture2D(t,vUv+d*float(i)).r*k; w+=k; } gl_FragColor=vec4(vec3(c/w),1.); }',{t:{value:null},d:{value:new THREE.Vector2()}});
 let lx=1e9,lz=1e9,ld=new V3(),n=0;const api={dirty:true,bakes:0,off:false};
 api.baka=(p,TIER)=>{const L=U.uKeyDir.value,L0=api._l??=new V3();const far=Math.hypot(p.x-lx,p.z-lz)>R*.22,vr=L.dot(ld)<.99985;if(api.off){U.uGB.value.w=0;return}if(!far&&!vr&&!api.dirty)return;if(!api.dirty&&vr&&!far&&++n<18)return;n=0;api.dirty=false;api.bakes++;lx=p.x;lz=p.z;ld.copy(L);
  const y=land.gy(p.x,p.z);land.kasta(p.x,p.z,R);c.position.set(p.x,y,p.z).addScaledVector(L,250);c.lookAt(p.x,y,p.z);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();c.updateProjectionMatrix();U.uWM.value.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const s=ren.shadowMap.autoUpdate,o=scene.overrideMaterial;ren.shadowMap.autoUpdate=false;scene.overrideMaterial=om;ren.setRenderTarget(wr);ren.clear();ren.render(scene,c);scene.overrideMaterial=o;ren.shadowMap.autoUpdate=s;
  U.uGB.value.set(p.x-R,p.z-R,R*2,1);pass(gm,mr[1]);bl.uniforms.t.value=mr[1].texture;bl.uniforms.d.value.set(1/N,0);pass(bl,mr[0]);bl.uniforms.t.value=mr[0].texture;bl.uniforms.d.value.set(0,1/N);pass(bl,mr[1]);U.uGM.value=mr[1].texture;mr.reverse()};
 /* ---- hörn och vrår blir mörkare (skärmbaserat, halv upplösning) ---- */
 const ao=fsM(`varying vec2 vUv; precision highp sampler2D; uniform highp sampler2D tD; uniform mat4 Pi; uniform vec2 px; uniform float K,rad; uniform int NT;
  vec3 vp(vec2 u){ float z=texture2D(tD,u).r; vec4 q=Pi*vec4(u*2.-1.,z*2.-1.,1.); return q.xyz/q.w; }
  void main(){ float z0=texture2D(tD,vUv).r; if(z0>=.99999){ gl_FragColor=vec4(1.,1.,1.,1.); return; } vec3 p=vp(vUv); float D=-p.z;
   vec3 a=vp(vUv+vec2(px.x,0.))-p,b=p-vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y))-p,d=p-vp(vUv-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
   float R=clamp(D*.075,.30,5.5)*rad,sr=R*K/D; float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831; float o=0.; const int N=11;
   for(int i=0;i<N;i++){ float r=(float(i)+.5)/float(N),t=ph+float(i)*2.4; vec2 u=vUv+vec2(cos(t),sin(t)*px.y/px.x)*sr*r; vec3 v=vp(u)-p; float l2=dot(v,v),h=dot(v,n)-.16*sqrt(l2)-.0015*D-.004; o+=max(h,0.)*pow(max(R*R-l2,0.)/(R*R),2.)/(l2+.012*R*R)*R; }
   float f=clamp(1.-o*2.7/float(N),0.,1.); f=mix(f,1.,smoothstep(160.,620.,D)); gl_FragColor=vec4(f,clamp(D/400.,0.,1.),0.,1.); }`,{tD:{value:null},Pi:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},K:{value:1},rad:{value:1},NT:{value:8}});
 const ab=fsM(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,vUv).rg; float s=0.,w=0.; for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){ vec2 q=texture2D(t,vUv+(vec2(i,j)+.5)*px).rg; float k=exp(-abs(q.g-c.g)*90./(c.g+.02)*.5); s+=q.r*k; w+=k; } gl_FragColor=vec4(vec3(s/max(w,1e-4)),1.); }`,{t:{value:null},px:{value:new THREE.Vector2()}});
 let a1,a2;api.size=(W,H)=>{for(const q of[a1,a2])q?.dispose();const o={depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false};a1=new THREE.WebGLRenderTarget(Math.max(2,W>>1),Math.max(2,H>>1),o);a2=a1.clone()};
 api.ao=(sRT,cam)=>{const u=ao.uniforms;u.tD.value=sRT.depthTexture;u.Pi.value.copy(cam.projectionMatrixInverse);u.px.value.set(1/a1.width,1/a1.height);u.K.value=.5*cam.projectionMatrix.elements[0];pass(ao,a1);ab.uniforms.t.value=a1.texture;ab.uniforms.px.value.copy(u.px.value);pass(ab,a2);return a2.texture};
 return api}
