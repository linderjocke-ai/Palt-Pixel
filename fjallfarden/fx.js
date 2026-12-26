// Damm, grus och däckspår
export function makeFx({THREE,scene,U,st,S,bike,groundH,patch,light}){
const N=190,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),R=(a,b)=>a+Math.random()*(b-a);
const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
const A=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),B=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);A.setUsage(THREE.DynamicDrawUsage);B.setUsage(THREE.DynamicDrawUsage);g.setAttribute('a',A);g.setAttribute('b',B);g.instanceCount=N;
const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uLight:light,uNoise:U.uNoise},
 vertexShader:'attribute vec4 a,b; varying vec2 q; varying vec4 vb; void main(){ q=position.xy; vb=b; vec4 v=viewMatrix*vec4(a.xyz,1.); float s=sin(b.w),c=cos(b.w); v.xy+=mat2(c,s,-s,c)*position.xy*a.w; gl_Position=projectionMatrix*v; }',
 fragmentShader:'varying vec2 q; varying vec4 vb; uniform vec3 uLight; uniform sampler2D uNoise; void main(){ float r=length(q); float k=floor(vb.x); vec3 c=k<.5?vec3(.62,.54,.43):k<1.5?vec3(.80,.80,.80):k<2.5?vec3(.20,.15,.10):vec3(.7,.78,.85); float n=texture2D(uNoise,q*.16+vb.w).g; float al=vb.z>.5?smoothstep(1.,.7,r):smoothstep(1.,.15,r+(n-.5)*.9); float L=dot(uLight,vec3(.3,.5,.2)); gl_FragColor=vec4(c*(mix(vec3(L)*vec3(1.12,1.,.86),uLight,.25)*1.9+.002),al*vb.y); }'});
const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=6;scene.add(me);
const P=[];for(let i=0;i<N;i++)P.push({t:1,l:1});let ip=0,acc=0;
function spawn(x,y,z,vx,vy,vz,k,s,l,al,solid){const p=P[ip];ip=(ip+1)%N;Object.assign(p,{x,y,z,vx,vy,vz,k,s,l,al,solid:solid?1:0,t:0,r:R(0,6)})}
/* spår: ett band per hjul i en ringbuffert */
const M=700,pv=new Float32Array(M*2*3),pa=new Float32Array(M*2),tg=new THREE.BufferGeometry(),ix=[];for(let i=0;i<M-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);const ap=new THREE.BufferAttribute(pv,3),aa=new THREE.BufferAttribute(pa,1);ap.setUsage(THREE.DynamicDrawUsage);aa.setUsage(THREE.DynamicDrawUsage);tg.setAttribute('position',ap);tg.setAttribute('al',aa);tg.setIndex(ix);
const tm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide,uniforms:{uNoise:U.uNoise},vertexShader:'attribute float al; varying float v; varying vec3 w; void main(){ v=al; w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',fragmentShader:'varying float v; varying vec3 w; uniform sampler2D uNoise; void main(){ float n=texture2D(uNoise,w.xz*1.7).g; gl_FragColor=vec4(vec3(.012,.010,.008),v*(.45+.75*n)); }'});
const tr=new THREE.Mesh(tg,tm);tr.frustumCulled=false;tr.renderOrder=1;scene.add(tr);let ti=0,lx=1e9,lz=1e9,on=false;
function put(x,z,nx,nz,w,al){const y=groundH(x,z)+.022;for(const e of[-1,1]){const o=(ti*2+(e>0?1:0));pv[o*3]=x+nx*w*e;pv[o*3+1]=y;pv[o*3+2]=z+nz*w*e;pa[o]=al}ti=(ti+1)%M;for(const e of[0,1])pa[ti*2+e]=0;ap.needsUpdate=aa.needsUpdate=true}
const F=()=>[Math.sin(st.h),Math.cos(st.h)];
return{puff(x,y,z,vx,vy,vz,s){for(let i=0;i<2;i++)spawn(x,y,z,vx*R(.7,1.2)+R(-.05,.05),vy*R(.4,1.1)+.04,vz*R(.7,1.2)+R(-.05,.05),1,.035*s,R(1.0,1.5),.17)},burst(n,k){const f=F();for(let i=0;i<n;i++)spawn(bike.position.x+R(-.3,.3),bike.position.y+.1,bike.position.z+R(-.3,.3),R(-1.5,1.5),R(.4,1.6),R(-1.5,1.5),k===1?0:k,R(.2,.4),R(.6,1.2),.35)},
step(dt,surf){ // surf: 0 grus, 1 asfalt, 2 hed
 const f=F(),v=Math.hypot(st.v,st.vl),wet=S.wet>.4,active=st.free&&!S.foot&&!S.camp&&S.run,sl=active&&st.air<.05&&st.wh<.05?st.slip:0,rx=st.x-f[0]*.74,rz=st.z-f[1]*.74,gy=active?groundH(rx,rz):0;
 let rate=sl>.12?sl*(st.thr>.3?80:40)*(surf===1?.55:1):0;if(active&&surf!==1&&v>5&&!wet)rate+=clamp((v-5)/14)*22;if(active&&wet&&v>6)rate+=clamp((v-6)/16)*18;
 acc+=rate*dt;while(acc>1){acc--;const th=sl*(st.thr*5+1),bx=-f[0],bz=-f[1],sp=R(-.35,.35);if(!wet||surf===2&&sl>.3)spawn(rx+R(-.1,.1),gy+.08,rz+R(-.1,.1),bx*th*.45+bz*sp*2+R(-.5,.5),R(.3,1.1),bz*th*.45-bx*sp*2+R(-.5,.5),surf===1?1:surf===2?0:0,R(.12,.26),R(.8,1.9),surf===1?.20*sl+.04:.16+.24*sl);
   if((sl>.2&&surf!==1&&Math.random()<.75)||(wet&&Math.random()<.6))spawn(rx,gy+.06,rz,bx*th*R(.7,1.5)+bz*sp*4,R(1.2,3.6)*(sl>.2?1:.5),bz*th*R(.7,1.5)-bx*sp*4,wet?3:2,R(.012,.035)*(wet?.8:1),R(.5,.9),wet?.5:.95,1)}
 for(let i=0;i<N;i++){const p=P[i],o=i*4;if(p.t>=p.l){A.array[o+3]=0;B.array[o+1]=0;continue}p.t+=dt;const u=p.t/p.l;if(p.solid){p.vy-=9.8*dt}else{const d=Math.exp(-dt*1.8);p.vx=p.vx*d+U.uWind.value*1.4*dt;p.vz=p.vz*d+U.uWind.value*.7*dt;p.vy*=d;p.s+=dt*(.55+.5*st.slip)}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;A.array[o]=p.x;A.array[o+1]=p.y;A.array[o+2]=p.z;A.array[o+3]=p.s;B.array[o]=p.k+.1;B.array[o+1]=p.al*(p.solid?1:Math.min(1,u*6)*(1-u)*(1-u*.4));B.array[o+2]=p.solid;B.array[o+3]=p.r+(p.solid?0:p.t*.3)}
 A.needsUpdate=B.needsUpdate=true;
 const mark=active&&st.air<.05&&v>.3?(surf===1?ssm(sl)*.8:.20+.5*sl):0;const d=Math.hypot(rx-lx,rz-lz);if(mark>.05){if(d>.22){if(d>2.5||!on)put(rx,rz,f[1],-f[0],.055,0);put(rx,rz,f[1],-f[0],.055+.035*sl,mark);lx=rx;lz=rz;on=true}}else if(on){put(rx,rz,f[1],-f[0],.055,0);on=false;lx=1e9}
 return sl}};
function ssm(x){x=clamp((x-.15)/.4);return x*x*(3-2*x)}}
