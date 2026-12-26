// Djurens kroppar: läser djur.bin och rör skelettet. Fötterna står still mot marken medan kroppen rör sig framåt.
// Allt räknas i djurets eget rum: fram är +z, vänster är +x.
export const loadDjur=u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
export function makeDjur(THREE,buf){
const V3=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4,v3=(x=0,y=0,z=0)=>new V3(x,y,z);
const n0=new DataView(buf).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n0))),B0=4+n0,ORD=H.ben,ID=Object.fromEntries(ORD.map((n,i)=>[n,i])),NB=ORD.length;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),fr=x=>x-Math.floor(x),TAU=Math.PI*2;
const SORT={};
for(const d of H.djur){const g=new THREE.BufferGeometry(),q=new Int16Array(buf.slice(B0+d.o[0],B0+d.o[0]+d.v*6)),p=new Float32Array(d.v*3),nn=new Int8Array(buf,B0+d.o[1],d.v*3),n=new Float32Array(d.v*3),c=new Uint8Array(buf,B0+d.o[2],d.v*3);for(let i=0;i<p.length;i++){p[i]=q[i]*d.s/32767;n[i]=nn[i]/127}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('tc',new THREE.BufferAttribute(c.slice(),3,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(buf,B0+d.o[3],d.v*4).slice(),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(buf,B0+d.o[4],d.v*4).slice(),4,true));SORT[d.n]={g,J:d.j.map(a=>v3(...a)),horn:d.horn,v:d.v}}
// färgvarianter delar allt utom färgen; kalvar ritas utan horn
function variant(k,f,calf){const s=SORT[k],g=new THREE.BufferGeometry();for(const n of['position','normal','skinIndex','skinWeight'])g.setAttribute(n,s.g.attributes[n]);const a=s.g.attributes.tc.array,c=new Uint8Array(a.length);for(let i=0;i<a.length;i+=3){const o=f(a[i],a[i+1],a[i+2]);c[i]=clamp(o[0],0,255);c[i+1]=clamp(o[1],0,255);c[i+2]=clamp(o[2],0,255)}g.setAttribute('tc',new THREE.BufferAttribute(c,3,true));if(calf&&s.horn)g.setDrawRange(0,s.horn);return g}
/* gångarter: steglängd, andel av steget i marken och ordning mellan benen (vänster bak, vänster fram, höger bak, höger fram) */
const ART={
 ren:{L:1.30,step:[1.30,2.5,4.3],v:[1.1,3.6,8.5],duty:[.63,.46,.30],lift:[.13,.15,.20],bob:[.012,.035,.075],roll:.028,yaw:.055,sway:.016,nod:.050,crouch:[.022,.04,.07],trackX:.82,flexF:1.15,flexH:-.35,kF:.85,kH:.95,toe:.062,neck:[0,-.10,-.02],turn:1.5,maxYaw:1.45,wH:2.4},
 bjorn:{L:1.30,step:[1.22,2.0,3.3],v:[1.05,2.6,8.],duty:[.66,.52,.36],lift:[.12,.14,.20],bob:[.018,.03,.085],roll:.075,yaw:.090,sway:.040,nod:.060,crouch:[.020,.04,.08],trackX:.92,flexF:.85,flexH:-.25,kF:.70,kH:.55,toe:.090,neck:[.10,.10,-.06],turn:1.1,maxYaw:1.0,wH:1.9},
 rav:{L:.42,step:[.60,.98,2.1],v:[.72,2.3,7.],duty:[.64,.48,.28],lift:[.050,.055,.075],bob:[.004,.011,.035],roll:.030,yaw:.075,sway:.005,nod:.020,crouch:[.022,.020,.030],trackX:.50,flexF:1.20,flexH:-.45,kF:.85,kH:.90,toe:.026,neck:[.22,.20,-.26],turn:2.6,maxYaw:1.35,wH:3.4}};
const OFF=[[0,.25,.5,.75],[0,.5,.5,0],[0,.46,.13,.60]];
const X1=v3(1,0,0),Y1=v3(0,1,0),Z1=v3(0,0,1),a_=v3(),b_=v3(),c_=v3(),d_=v3(),q_=new Q,q2=new Q,m_=new M4,one=v3(1,1,1),sc=v3();
const LEG=['L','R'].flatMap(S=>[['h',S],['f',S]]);
function rig(kind,o={}){
 const A=ART[kind],{J}=SORT[kind],size=o.scale||1,geo=o.geo||SORT[kind].g,rnd=o.rnd||Math.random;
 const GC=kind==='ren'?.74:kind==='bjorn'?.35:.55,inv=Array.from({length:NB},()=>new M4),sk=new THREE.Skeleton(Array.from({length:NB},()=>new THREE.Bone),inv);sk.computeBoneTexture();const BM=sk.boneMatrices;let dirty=true;sk.update=()=>{if(dirty){sk.boneTexture.needsUpdate=true;dirty=false}};
 const mesh=new THREE.SkinnedMesh(geo,o.mat);mesh.bindMode='detached';mesh.bind(sk,new M4);mesh.boundingSphere=new THREE.Sphere(v3(0,A.L*.55,0),A.L*1.25);mesh.scale.setScalar(size);mesh.castShadow=mesh.receiveShadow=true;
 const P=Array.from({length:NB},()=>v3()),R=Array.from({length:NB},()=>new Q),set=(i,s)=>{const j=J[i];m_.compose(P[i],R[i],s||one);const e=m_.elements;e[12]-=e[0]*j.x+e[4]*j.y+e[8]*j.z;e[13]-=e[1]*j.x+e[5]*j.y+e[9]*j.z;e[14]-=e[2]*j.x+e[6]*j.y+e[10]*j.z;m_.toArray(BM,i*16)};
 const fk=(i,p)=>{P[i].copy(J[i]).sub(J[p]).applyQuaternion(R[p]).add(P[p])};
 const L=LEG.map(([w,S],k)=>{const i=['u_','l_','c_','h_'].map(b=>ID[w+b+S]),p=i.map(x=>J[x]);const u=p[2].clone().sub(p[3]);return{k,w,S,i,p,l1:p[0].distanceTo(p[1]),l2:p[1].distanceTo(p[2]),l3:u.length(),c0:Math.atan2(u.z,u.y),x3:u.x,lam0:Math.atan2(p[3].z-p[0].z,p[0].y-p[3].y),r1:p[1].clone().sub(p[0]).normalize(),r2:p[2].clone().sub(p[1]).normalize(),r3:p[3].clone().sub(p[2]).normalize(),bend:w==='f'?-1:1,
  foot:v3(),from:v3(),up:false,u:0,u0:0,hy:0,pit:0,gy:0,st:0}});
 const T={pos:v3(),h:0,v:0,vt:0,ht:0,ph:rnd(),wr:0,yF:0,yH:0,yM:0,rolT:0,g:0,off:OFF[0].slice(),t:rnd()*50,look:null,graze:0,grazeT:0,alert:0,alertT:0,low:0,lowT:1,hy:0,hp:0,vy:0,vp:0,earL:0,earR:0,eT:0,eK:0,tail:[0,0,0],tv:[0,0,0],lastH:0,br:rnd()*TAU,brT:0,init:false,near:9,shift:0};
 const rot=(x,z,h)=>[x*Math.cos(h)+z*Math.sin(h),-x*Math.sin(h)+z*Math.cos(h)];// eget rum -> världen
 const rest=(l,h,px,pz,fw,tr)=>{const[x,z]=rot(l.p[3].x*size*tr,l.p[3].z*size+fw,h);return[px+x,pz+z]};
 function place(x,y,z,h,gh){T.pos.set(x,y,z);T.h=T.ht=T.lastH=h;T.v=0;for(const l of L){const[a,b]=rest(l,h,x,z,0,1);l.foot.set(a,gh?gh(a,b):y,b);l.up=false;l.gy=l.foot.y}T.yF=(L[1].gy+L[3].gy)/2;T.yH=(L[0].gy+L[2].gy)/2;T.init=true}
 function step(dt,gh){
  if(!T.init)place(T.pos.x,gh(T.pos.x,T.pos.z),T.pos.z,T.h,gh);dt=Math.min(dt,.1);T.t+=dt;
  /* fart och riktning */
  const acc=T.vt>T.v?(T.vt>A.v[1]?3.2:1.6):2.6;T.v+=(T.vt-T.v)*(1-Math.exp(-acc*dt));if(T.vt===0&&T.v<.06*A.L)T.v=0;
  const dh=wrap(T.ht-T.h),tr=A.turn*(T.v>A.v[1]?1.5:T.v>.05?1:.55);T.wr+=(clamp(dh*2.2,-tr,tr)-T.wr)*(1-Math.exp(-5*dt));if(T.v<.02&&Math.abs(dh)<.12)T.wr*=Math.exp(-8*dt);T.h+=T.wr*dt;
  const vv=T.v,s=vv/size;T.pos.x+=Math.sin(T.h)*vv*dt;T.pos.z+=Math.cos(T.h)*vv*dt;
  /* gångart: 0 gång, 1 trav, 2 språng */
  const gT=s<mix(A.v[0],A.v[1],.5)?0:s<mix(A.v[1],A.v[2],.42)?1:2;T.g+=clamp(gT-T.g,-2.4*dt,2.4*dt);const gi=Math.min(1,Math.floor(T.g)),gf=T.g-gi,pick=a=>mix(a[gi],a[gi+1],gf);
  for(let k=0;k<4;k++){const w=OFF[gT][k];T.off[k]=fr(T.off[k]+wrap((w-T.off[k])*TAU)/TAU*(1-Math.exp(-6*dt)))}
  const duty=pick(A.duty),v0=pick(A.v),stride=pick(A.step)*Math.pow(clamp(s/v0,.16,1.6),.55),moving=s>.05*A.L||Math.abs(T.wr)>.22,fq=Math.max(s/stride,moving?.42/Math.sqrt(A.L):0);if(moving)T.ph=fr(T.ph+fq*dt);const mv=clamp(s/(v0*.5));T.mv=mix(T.mv||0,moving?Math.max(mv,.35):0,1-Math.exp(-4*dt));
  /* fötter */
  const Ts=duty/Math.max(fq,.2),Tw=(1-duty)/Math.max(fq,.2);let busy=L.some(l=>l.up);
  for(const l of L){const x=fr(T.ph-T.off[l.k]);
   if(moving){if(x>=duty){const u=(x-duty)/(1-duty);if(!l.up){l.up=true;l.from.copy(l.foot);l.u0=u>.7?.7:u;l.free=false}l.u=l.free?Math.min(1,l.u+dt/Tw):clamp((u-l.u0)/(1-l.u0));const rem=(1-l.u)*Tw,hh=T.h+T.wr*(rem+Ts*.5),[a,b]=rest(l,hh,T.pos.x+Math.sin(T.h+T.wr*rem*.5)*vv*rem,T.pos.z+Math.cos(T.h+T.wr*rem*.5)*vv*rem,vv*Ts*.5,mix(1,A.trackX,clamp(T.mv)));l.to=[a,b]}else if(l.up){if(l.u<.92&&l.free!==2){l.u+=dt/.12}if(l.u>=.92||l.free){l.up=false;l.u=1;if(l.to)l.foot.set(l.to[0],gh(l.to[0],l.to[1]),l.to[1])}}}
   else{const[a,b]=rest(l,T.h,T.pos.x,T.pos.z,0,1);if(!l.up&&!busy&&Math.hypot(a-l.foot.x,b-l.foot.z)>.055*A.L*size){l.up=true;l.free=true;l.u=0;l.from.copy(l.foot);busy=true}if(l.up){l.to=[a,b];l.free=true;l.u+=dt/(.34*Math.sqrt(A.L)+.08);if(l.u>=1){l.up=false;l.free=false;l.u=1;l.foot.set(a,gh(a,b),b)}}}
   if(l.up&&l.to){const u=l.u,e=ss(.04,.98,u)*.75+u*.25,tx=mix(l.from.x,l.to[0],e),tz=mix(l.from.z,l.to[1],e),gt=gh(tx,tz);l.foot.x=tx;l.foot.z=tz;l.gy=gt;l.st=Math.sin(Math.PI*Math.pow(u,.80));const lf=moving?pick(A.lift)*mix(.55,1,clamp(s/A.v[0])):A.lift[0]*.40;l.foot.y=Math.max(gt,mix(l.from.y,gh(l.to[0],l.to[1]),e))+lf*size*l.st}else{l.st=0;l.gy=l.foot.y}
   /* hovens lutning: hälen lyfter mot slutet av steget och tårna släpar när foten lämnar marken */
   const back=((T.pos.x-l.foot.x)*Math.sin(T.h)+(T.pos.z-l.foot.z)*Math.cos(T.h)+l.p[3].z*size)/(A.L*size);const w=l.up?(l.free?.35:.95)*Math.sin(Math.PI*Math.pow(clamp(l.u),.62))*(1-.35*l.u)+.5*ss(.35,0,l.u)*(l.free?0:1):ss(.13,.34,back)*.62;l.pit+=(w-l.pit)*(1-Math.exp(-26*dt))}
  /* bålens höjd och lutning */
  const k1=1-Math.exp(-(6+vv*1.4)*dt),gF=gh(...rest({p:[0,0,0,{x:0,z:L[1].p[3].z}]},T.h,T.pos.x,T.pos.z,0,1)),gH=gh(...rest({p:[0,0,0,{x:0,z:L[0].p[3].z}]},T.h,T.pos.x,T.pos.z,0,1));T.yF+=(gF-T.yF)*k1;T.yH+=(gH-T.yH)*k1;
  const span=(L[1].p[3].z-L[0].p[3].z)*size,[rx,rz]=rot(.16*A.L*size,0,T.h),rl=Math.atan2(gh(T.pos.x+rx,T.pos.z+rz)-gh(T.pos.x-rx,T.pos.z-rz),.32*A.L*size);T.rolT+=(rl*.35-T.rolT)*k1;
  T.pos.y=T.yH+(T.yF-T.yH)*(-L[0].p[3].z*size/span);mesh.position.copy(T.pos);mesh.rotation.y=T.h;
  const ph=T.ph*TAU,W=1-ss(.6,1.4,T.g),G=ss(1.05,1.9,T.g),mm=T.mv,bobw=Math.cos(2*ph+.7)*W+Math.cos(2*ph)*(1-W)*(1-G)+Math.sin(ph-.5)*G,idle=1-mm;
  const slope=-Math.atan2(T.yF-T.yH,span),y0=(T.yH-T.pos.y)/size;T.shift+=((T.sT||0)-T.shift)*(1-Math.exp(-1.6*dt));if(!(T.sN>T.t)){T.sN=T.t+5+rnd()*8;T.sT=(rnd()-.5)*.045*A.L}
  T.br+=dt*TAU*(moving?mix(.45,1.7,clamp(s/A.v[2]))/Math.pow(A.L,.35):.24/Math.pow(A.L,.4));const breath=Math.sin(T.br);
  const cr=(moving||mm>.1?pick(A.crouch)*mm:0)+T.alert*-.004+T.graze*.040*A.L,rock=G*.115*Math.sin(ph+1.1),flex=G*.20*Math.sin(ph+2.5);
  P[0].copy(J[0]);P[0].y+=y0*Math.cos(slope)-cr+pick(A.bob)*bobw*mm;P[0].x+=A.sway*Math.sin(ph+.6)*mm*W+T.shift*idle;
  R[0].setFromAxisAngle(Y1,A.yaw*Math.sin(ph+.35)*mm*W).multiply(q_.setFromAxisAngle(X1,slope+rock-flex*.6)).multiply(q_.setFromAxisAngle(Z1,A.roll*Math.sin(ph-.5)*mm*W+T.rolT-T.wr*vv*.018));
  const turnK=clamp(T.wr*.10,-.16,.16);fk(1,0);R[1].copy(R[0]).multiply(q_.setFromAxisAngle(X1,flex*.8+T.graze*.08)).multiply(q_.setFromAxisAngle(Y1,turnK-A.yaw*.9*Math.sin(ph+.35)*mm*W));
  fk(2,1);R[2].copy(R[1]).multiply(q_.setFromAxisAngle(X1,flex*.5+T.graze*.22)).multiply(q_.setFromAxisAngle(Y1,turnK-A.yaw*.8*Math.sin(ph+.35)*mm*W)).multiply(q_.setFromAxisAngle(Z1,-A.roll*1.7*Math.sin(ph-.5)*mm*W-T.shift*.6*idle));
  /* huvud och hals: blick, bete, vaksam, låg */
  T.graze+=(T.grazeT-T.graze)*(1-Math.exp(-1.7*dt));T.alert+=(T.alertT-T.alert)*(1-Math.exp(-3.5*dt));T.low+=(T.lowT-T.low)*(1-Math.exp(-2*dt));
  let wy=0,wp=0;if(T.look){const e=J[ID.head];const[ex,ez]=rot(0,e.z*size*.6,T.h);const dx=T.look.x-T.pos.x-ex,dz=T.look.z-T.pos.z-ez,q=Math.hypot(dx,dz);wy=clamp(wrap(Math.atan2(dx,dz)-T.h),-A.maxYaw,A.maxYaw);wp=clamp(-Math.atan2(T.look.y-T.pos.y-e.y*size,q),-.5,.6)}else if(T.idleLook){wy=T.idleLook[0];wp=T.idleLook[1]}
  if(kind==='bjorn'&&moving)wy+=.20*Math.sin(ph*.5*2+1.2)*W;const wn=A.wH*(1+T.alert*.8);for(const[a,b,w]of[['hy','vy',wy*(1-.8*T.graze)],['hp','vp',wp*(1-T.graze)]]){T[b]+=((w-T[a])*wn*wn-2*wn*T[b])*dt;T[a]+=T[b]*dt}
  const nod=A.nod*Math.sin(2*ph+2.0)*mm*W+G*.10*Math.sin(ph+.2),lw=T.low*mm*(1-G*.4),br=breath*.010*idle;
  let n1=A.neck[0]*lw+nod*.6+br,n2=A.neck[1]*lw+nod*.4,n3=A.neck[2]*lw-nod*.8-br*1.4;const al=T.alert*(1-T.graze);n1-=.10*al;n2-=.08*al;n3+=.13*al;n1-=slope*.5;n3-=rock*.6;
  const hy=T.hy,hp=T.hp;n1+=hp*.22;n2+=hp*.25;n3+=hp*.53;
  if(T.graze>.01){/* nosen ner till marken */const nz=J[ID.head].clone().add(kind==='bjorn'?v3(0,-.12,.34):kind==='rav'?v3(0,-.02,.145):v3(0,-.145,.29));const ang=k=>{const a=k,b=k*.20,c=-k*GC;let y=J[3].y,z=J[3].z,t=.30*T.graze+a,ry=J[4].y-J[3].y,rz=J[4].z-J[3].z;y+=ry*Math.cos(t)-rz*Math.sin(t);t+=b;ry=J[5].y-J[4].y;rz=J[5].z-J[4].z;y+=ry*Math.cos(t)-rz*Math.sin(t);t+=c;ry=nz.y-J[5].y;rz=nz.z-J[5].z;y+=ry*Math.cos(t)-rz*Math.sin(t);return y};let lo=0,hi=1.75;for(let i=0;i<9;i++){const k=(lo+hi)/2;ang(k)>.035*A.L+Math.sin(T.t*1.7)*.012?lo=k:hi=k}const k=lo*ss(0,1,T.graze),tug=Math.sin(T.t*5.1)*.035*T.graze*(Math.sin(T.t*.9)>0?1:.2);n1+=k;n2+=k*.20;n3+=-k*GC+tug}
  fk(3,2);R[3].copy(R[2]).multiply(q_.setFromAxisAngle(Y1,hy*.30)).multiply(q_.setFromAxisAngle(X1,n1));fk(4,3);R[4].copy(R[3]).multiply(q_.setFromAxisAngle(Y1,hy*.32)).multiply(q_.setFromAxisAngle(X1,n2));
  fk(5,4);R[5].copy(R[4]).multiply(q_.setFromAxisAngle(Y1,hy*.38)).multiply(q_.setFromAxisAngle(X1,n3)).multiply(q_.setFromAxisAngle(Z1,(T.tilt||0)-A.roll*.5*Math.sin(ph-.5)*mm*W));
  /* öron */
  if(T.t>T.eT){T.eT=T.t+.6+rnd()*(idle>.5?2.6:4);T.eK=rnd()<.5?1:2;T.eA=(rnd()-.35)*.75}const eg=1-Math.exp(-13*dt);T.earL+=((T.eK===1?T.eA:.10*T.alert)-T.earL)*eg;T.earR+=((T.eK===2?T.eA:.10*T.alert)-T.earR)*eg;const eb=G*.55;
  for(const[i,e,w]of[[ID.earL,1,T.earL],[ID.earR,-1,T.earR]]){fk(i,5);R[i].copy(R[5]).multiply(q_.setFromAxisAngle(Y1,-e*w)).multiply(q_.setFromAxisAngle(X1,-eb))}
  /* svans: följer efter i svängar */
  const yr=wrap(T.h-T.lastH)/Math.max(dt,.001);T.lastH=T.h;const tl=kind==='rav'?3:1;for(let i=0;i<tl;i++){const w=kind==='rav'?-clamp(yr*.22,-.5,.5)+(.10+.05*i)*Math.sin(ph-1.1-i*.9)*mm*(1-G)+.10*Math.sin(T.t*.8-i*.8)*idle:.12*Math.sin(T.t*1.1)*(Math.sin(T.t*.31)>.7?Math.sin(T.t*17)*2:.3);const o=9-i*2;T.tv[i]+=((w-T.tail[i])*o*o-1.3*o*T.tv[i])*dt;T.tail[i]+=T.tv[i]*dt}
  for(let i=0;i<3;i++){const b=6+i;fk(b,i?b-1:0);const up=kind==='rav'?(-.10-.05*Math.sin(2*ph-i)*mm*W)*(i?.6:1)-(G*.42+T.alert*.10+slope*.5)*(i===0?1:0)-.06*Math.sin(ph-i)*G:-G*.6;R[b].copy(R[b-1<6?0:b-1]);if(i===0)R[b].copy(R[0]);R[b].multiply(q_.setFromAxisAngle(Y1,(T.tail[i]||0))).multiply(q_.setFromAxisAngle(X1,-up*(kind==='rav'?1:-1)))}
  /* ben */
  const ch=Math.cos(T.h),sh=Math.sin(T.h);
  for(const l of L){const par=l.w==='f'?2:0,[i0,i1,i2,i3]=l.i,p0=P[i0];fk(i0,par);
   const wx=(l.foot.x-T.pos.x)/size,wz=(l.foot.z-T.pos.z)/size,fx=wx*ch-wz*sh,fz=wx*sh+wz*ch,fy=(l.foot.y-T.pos.y)/size;
   /* bogen glider med foten: skulderbladet är inte fast i skelettet */
   const dz=fz-l.p[3].z;if(l.w==='f'){p0.z+=clamp(dz*.24,-.09*A.L,.09*A.L);p0.y+=(l.up?-.004:.016*W*(kind==='bjorn'?1.9:1))*mm*A.L}else p0.z+=clamp(dz*.06,-.03*A.L,.03*A.L);
   const pit=l.pit,toe=A.toe,hy_=l.p[3].y,cp=Math.cos(pit),sp=Math.sin(pit);const ax=fx+(l.p[3].x-l.p[3].x),ay=fy+toe*sp+hy_*cp,az=fz+toe-toe*cp+hy_*sp;const E=P[i3].set(ax,ay,az);
   const lam=Math.atan2(az-p0.z,p0.y-ay),f=l.up?l.st:0,flex=(l.w==='f'?A.flexF:A.flexH)*Math.pow(f,1.2)*(l.free?.6:1);let c=l.c0-(l.w==='f'?A.kF:A.kH)*(lam-l.lam0)+flex+(l.w==='f'?0:pit*.28*(kind==='bjorn'?1.6:1));const max=(l.l1+l.l2)*.997;
   const tgt=Math.atan2(p0.z-az,p0.y-ay);let K=P[i2],ok=false;for(let n=0;n<9;n++){const y=ay+Math.cos(c)*l.l3,z=az+Math.sin(c)*l.l3,x=mix(ax,p0.x,l.l3/Math.max(.01,p0.y-ay));K.set(x,y,z);if(K.distanceTo(p0)<max){ok=true;break}c+=(tgt-c)*.35}
   if(!ok){a_.copy(K).sub(p0);const D=a_.length(),ex=D-max;a_.multiplyScalar(1/D);const g=Math.min(ex,.07*A.L);p0.addScaledVector(a_,g);const r=ex-g;if(r>0){K.addScaledVector(a_,-r);E.addScaledVector(a_,-r)}}
   /* två ben mot en punkt */
   a_.copy(K).sub(p0);const D=clamp(a_.length(),Math.abs(l.l1-l.l2)+.001,max),ca=clamp((l.l1*l.l1+D*D-l.l2*l.l2)/(2*l.l1*D),-1,1);a_.normalize();b_.set(0,0,l.bend).addScaledVector(a_,-a_.z*l.bend).normalize();P[i1].copy(p0).addScaledVector(a_,l.l1*ca).addScaledVector(b_,l.l1*Math.sqrt(1-ca*ca));
   R[i0].setFromUnitVectors(l.r1,c_.copy(P[i1]).sub(p0).normalize());R[i1].setFromUnitVectors(l.r2,c_.copy(K).sub(P[i1]).normalize());R[i2].setFromUnitVectors(l.r3,c_.copy(E).sub(K).normalize());R[i3].setFromAxisAngle(X1,pit)}
  const bs=1+.013*breath*idle;for(let i=0;i<NB;i++)set(i,i===2||i===1?sc.set(bs,1+(bs-1)*.6,1):null);dirty=true;
  T.puff=false;const bc=Math.floor(T.br/TAU-.25);if(bc!==T.brT){T.brT=bc;T.puff=true}}
 const NOS=kind==='bjorn'?v3(0,.80,1.27):kind==='rav'?v3(0,.428,.436):v3(0,1.20,1.13);
 const nose=(t=v3())=>t.copy(NOS).sub(J[5]).applyQuaternion(R[5]).add(P[5]).multiplyScalar(size).applyAxisAngle(Y1,T.h).add(T.pos),face=(t=v3())=>t.set(0,-.25,1).applyQuaternion(R[5]).applyAxisAngle(Y1,T.h).normalize(),head=(t=v3())=>t.copy(P[5]).multiplyScalar(size).applyAxisAngle(Y1,T.h).add(T.pos);
 return{kind,mesh,T,L,P,place,step,nose,face,head,size,A,dispose(){sk.dispose()}}}
return{SORT,ART,rig,variant}}
