// Till fots: kliva av och på, gå runt, kasta macka, sätta sig, och laga hojen steg för steg
export function makeFoot(X){
const {THREE,scene,U,S,st,P,lean,bike,groundH,wat,patch,hero:H,cam,look,I,snd,hint}=X,V3=THREE.Vector3,Q=THREE.Quaternion;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},v3=(x,y,z)=>new V3(x,y,z),damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt)),UP=v3(0,1,0),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const g=H.g,mt=(c,r=.5,m=0,e)=>patch(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...(e||{})}),{key:'prop'});
const steel=mt('#9aa0a4',.35,.9),dark=mt('#121314',.7),red=mt('#8e1408',.5),brown=mt('#2a160b',.9),cloth=mt('#1d2320',.95),brass=mt('#b08a3a',.4,.8),stone=mt('#56534e',.9);
const cyl=(r,l,m,r2=r,s=12)=>new THREE.Mesh(new THREE.CylinderGeometry(r,r2,l,s),m),box=(x,y,z,m)=>new THREE.Mesh(new THREE.BoxGeometry(x,y,z),m),grp=(...a)=>{const q=new THREE.Group();for(const m of a)q.add(m);q.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false}});q.visible=false;return q},mv=(m,x,y,z,rx=0,ry=0,rz=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,rz);return m};
/* ---- hjälmen vilar på sadeln, pannlampa ---- */
const lid=new THREE.Group();for(const m of H.mesh.helmet)if(m.material.name!=='buff'){const o=new THREE.Mesh(m.geometry,m.material);o.castShadow=true;lid.add(mv(o,0,-1.70,0))}lid.position.set(0,1.075,.42);lid.rotation.set(-.12,2.6,0);lid.visible=false;lean.add(lid);
const pl=grp(box(.034,.026,.022,dark),mv(cyl(.010,.004,mt('#fff',.3,0,{emissive:new THREE.Color('#fff2d8'),emissiveIntensity:1})),0,0,.013,Math.PI/2));scene.add(pl);const plE=pl.children[1].material;
function headlamp(w,ex){pl.visible=w>.01;if(!pl.visible)return;const q=H.wq('head').multiply(H.W0.head.clone().invert());pl.quaternion.copy(q);pl.position.copy(H.wp('head')).add(v3(0,.150,.112).applyQuaternion(q));plE.emissiveIntensity=2.2/ex}
/* ---- läge på hojen ---- */
let front=false;const Lw=(x,y,z)=>front?P.steer.localToWorld(v3(x,y,z).sub(P.steer.position)):lean.localToWorld(v3(x,y,z)),Dw=(x,y,z)=>v3(x,y,z).transformDirection(front?P.steer.matrixWorld:lean.matrixWorld);
const F={x:0,z:0,y:0,h:0,v:0,ph:0,cy:0,cp:.12,mode:'walk',t:0,seat:0,jy:0,jv:0,air:false,act:null,yaw:0};
const side=()=>{const p=Lw(-.80,0,.18);p.y=groundH(p.x,p.z);return p},bh=()=>bike.rotation.y+Math.PI;
const best=(()=>{try{return+localStorage.getItem('fjall-macka')||0}catch{return 0}});let rec=best();
const place=()=>{g.position.set(F.x,F.y+F.jy,F.z);g.rotation.set(0,F.h,0);g.updateMatrixWorld(true)};
function on(){ // kliv av
  S.foot=true;st.v=0;st.thr=0;const s=side();F.x=s.x;F.z=s.z;F.y=s.y;F.h=bh();F.v=0;F.mode='off';F.t=0;F.cy=bh();F.cp=.12;F.seat=0;F.jy=0;F.air=false;look.y=look.p=0;document.body.dataset.foot=1;F.then=false}
function off(){if(F.mode!=='walk'&&F.mode!=='sit')return;F.mode='go';F.t=0;F.from={x:F.x,z:F.z,h:F.h}}
function leave(){S.foot=false;lid.visible=false;pl.visible=false;delete document.body.dataset.foot;hideTools();F.mode='walk';X.back()}
const bez=(a,b,c,t)=>a.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
// k=0 sitter på hojen, k=1 står bredvid
function swing(k,t){const s=side();if(g.parent!==scene)scene.add(g);H.gloves(true);const e=ss(.12,.95,k);g.position.set(s.x,mix(bike.position.y,s.y,e),s.z);g.position.lerp(bike.position.clone().setY(g.position.y),1-e);g.rotation.set(0,bh(),0);g.updateMatrixWorld(true);H.vis(k<.9?{helmet:1}:{head:1,beanie:1});lid.visible=k>=.9;
  H.pose([['Sitting_Idle_Loop',t,1-e],['Idle_Loop',t,e]]);const hp=H.wp('hips'),a=Lw(0,.985,.285),b=v3(s.x,s.y+.93,s.z);H.moveHips(bez(a,a.clone().lerp(b,.5).add(v3(0,.34,0)),b,e).sub(hp));H.bend(.30*Math.sin(Math.PI*clamp(k)));
  const L0=Lw(-.38,0,.16);L0.y=groundH(L0.x,L0.z)+.104;const L1=Lw(-.70,0,.12);L1.y=groundH(L1.x,L1.z)+.104;const lu=ss(.70,.98,k),pl_=L0.lerp(L1,lu);pl_.y+=Math.sin(lu*Math.PI)*.05;H.foot('L',pl_,{out:.12,pole:Dw(-.3,.1,-1)});
  const r=ss(.08,.80,k),R1=Lw(-.93,0,.24);R1.y=groundH(R1.x,R1.z)+.104;const p1=Lw(.212,.512,.272),q1=Lw(.34,1.30,1.10),q2=Lw(-.55,1.32,1.12);const pr=r<.5?bez(p1,q1,Lw(-.02,1.27,1.06),r*2):bez(Lw(-.02,1.27,1.06),q2,R1,r*2-1);H.foot('R',pr,{out:.1,pitch:.5*Math.sin(r*Math.PI),pole:Dw(.4*(1-r),.3,-1)});
  const gp=(e_,x,w)=>{if(w<.02)return;const wv=(a_,b_,c_)=>P.steer.localToWorld(v3(a_,b_,c_)),c=wv(x*.365,.120,.138),i=wv(x*.310,.1248,.106).sub(c);const c1=H.wp('hand'+e_).lerp(c,w);H.grip(e_,c1,i,Dw(0,-.9,-.42),.0175,{reach:.084*w,curl:1.22*w,pole:Dw(x*.9,-.55,.35)})};gp('L',-1,1-ss(.72,.95,k));gp('R',1,1-ss(.20,.42,k))}
/* ---- stenen som studsar ---- */
const pebble=new THREE.Mesh(new THREE.SphereGeometry(.036,12,8).scale(1,.38,.85),stone);pebble.castShadow=true;pebble.visible=false;pebble.frustumCulled=false;scene.add(pebble);const pb={on:false,v:v3(0,0,0),n:0};
const rings=[...Array(14)].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.88,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#dfe9ee',transparent:true,opacity:0,depthWrite:false,toneMapped:false}));m.visible=false;m.frustumCulled=false;scene.add(m);return{m,t:9,s:1}});let ri=0;
const ring=(p,s)=>{for(let k=0;k<2;k++){const r=rings[ri++%14];r.t=-k*.22;r.s=s;r.m.position.set(p.x,p.y+.025,p.z);r.m.visible=true}};
const wet=(x,z)=>{const w=wat(x,z);return w&&groundH(x,z)<w.y?w:null};
function shore(){const l=X.lakeNear(F.x,F.z,30);if(!l)return null;const c=v3(0,0,0);let n=0;for(let i=0;i<20;i++){const a=i/20*6.283;for(const d of[4,9,16]){if(wet(F.x+Math.sin(a)*d,F.z+Math.cos(a)*d)){c.x+=Math.sin(a);c.z+=Math.cos(a);n++}}}const q=Math.hypot(c.x,c.z)||1;return n>5&&(wet(F.x+c.x/q*7,F.z+c.z/q*7)||wet(F.x+c.x/q*10,F.z+c.z/q*10))?Math.atan2(c.x,c.z):null}
let shT=0,shA=null;
function stepPebble(dt){for(const r of rings){if(!r.m.visible)continue;r.t+=dt;const k=clamp(r.t/2.2);if(k>=1){r.m.visible=false;continue}const q=.08+r.s*1.5*Math.sqrt(k);r.m.scale.set(q,1,q);r.m.material.opacity=r.t<0?0:.30*(1-k)*(1-k);r.m.material.color.setRGB(.87,.91,.93).multiplyScalar(X.lum())}
  if(!pb.on)return;const p=pebble.position;pb.v.y-=9.81*dt;p.addScaledVector(pb.v,dt);pebble.rotation.y+=dt*30;const w=wet(p.x,p.z),gy=groundH(p.x,p.z);
  if(w&&p.y<w.y+.012&&pb.v.y<0){p.y=w.y+.012;const sp=Math.hypot(pb.v.x,pb.v.z);ring(v3(p.x,w.y,p.z),clamp(sp/9,.35,1.2));snd.plop?.(clamp(sp/12,.2,1));if(sp>2.6&&pb.n<pb.max){pb.n++;const q=pb.keep;pb.v.x*=q;pb.v.z*=q;pb.v.y=Math.max(.45,-pb.v.y*.70)}else end()}
  else if(p.y<gy+.02){p.y=gy+.02;end(true)}
  function end(land){pb.on=false;if(!land)pebble.visible=false;const n=pb.n;if(n>rec){rec=n;try{localStorage.setItem('fjall-macka',n)}catch{}hint(`${n} studsar! Nytt rekord.`,3.5)}else hint(land?'Den tog i marken.':n===0?'Plums.':n===1?`1 studs. Rekord: ${rec}`:`${n} studsar. Rekord: ${rec}`,3)}}
/* ---- fel på hojen ---- */
const tools={nail:grp(mv(cyl(.0022,.055,steel),0,0,0),mv(cyl(.0062,.003,steel),0,.028,0)),reamer:grp(mv(cyl(.0095,.085,red),0,.085,0,0,0,Math.PI/2),cyl(.0028,.15,steel)),plug:grp(mv(cyl(.0095,.085,dark),0,.085,0,0,0,Math.PI/2),cyl(.0028,.15,steel),mv(cyl(.0055,.030,brown),0,-.07,0)),
 pump:grp(mv(cyl(.015,.19,dark),0,.0,0),mv(cyl(.006,.12,steel),0,.12,0),mv(cyl(.015,.075,red),0,.185,0)),gauge:grp(mv(cyl(.026,.016,steel),0,0,0,Math.PI/2),mv(cyl(.022,.018,mt('#f2f2ee',.4)),0,0,0,Math.PI/2),mv(cyl(.004,.07,brass),0,-.05,0)),
 wrench:grp(mv(box(.017,.19,.007,steel),0,0,0),mv(new THREE.Mesh(new THREE.TorusGeometry(.017,.0055,8,18),steel),0,-.105,0),mv(new THREE.Mesh(new THREE.TorusGeometry(.015,.0055,8,14,4.4),steel),0,.105,0,0,0,-.6)),fuseB:grp(box(.017,.014,.006,red),mv(box(.004,.012,.002,steel),-.004,-.012,0),mv(box(.004,.012,.002,steel),.004,-.012,0)),fuseN:grp(box(.017,.014,.006,mt('#c43414',.35)),mv(box(.004,.012,.002,steel),-.004,-.012,0),mv(box(.004,.012,.002,steel),.004,-.012,0)),
 roll:grp(mv(box(.44,.010,.20,cloth),0,.006,0),...[-.16,-.11,-.05,.0,.06,.12,.17].map((x,i)=>mv(cyl(.006+.002*(i%3),.13,i%2?steel:dark),x,.018,0,Math.PI/2)))};
for(const k in tools)scene.add(tools[k]);const hideTools=()=>{for(const k in tools)if(k!=='nail')tools[k].visible=false};
// kedja och säkringsbox sitter på hojen
const CH=new THREE.Group(),chM=patch(new THREE.MeshStandardMaterial({color:'#77706a',roughness:.45,metalness:.85}),{key:'prop'});lean.add(CH);const cN=74,cI=new THREE.InstancedMesh(new THREE.BoxGeometry(.007,.0105,.0155),chM,cN);cI.frustumCulled=false;cI.castShadow=true;CH.add(cI);const oj=new THREE.Object3D();
function chain(offk,roll){const A=[.335,.74,.111],B=[.42,.21,.046],pt=[],n=44;const ang=Math.atan2(B[0]-A[0],B[1]-A[1]);const ar=(c,r,a0,a1,m)=>{for(let i=0;i<=m;i++){const a=mix(a0,a1,i/m);pt.push([c[0]+Math.sin(a)*r,c[1]+Math.cos(a)*r])}};
  const ra=A[2]*mix(1,.62,offk),dy=-.075*offk;ar([A[0]+dy*.6,A[1]-.03*offk],ra,ang+Math.PI/2,ang+Math.PI*1.5,16);const m=pt.length;for(let i=1;i<10;i++){const t=i/10,p=pt[m-1],q=[B[0]-Math.cos(ang)*B[2],B[1]+Math.sin(ang)*B[2]];pt.push([mix(p[0],q[0],t)-Math.sin(t*Math.PI)*(.010+.075*offk),mix(p[1],q[1],t)])}ar(B,B[2],ang-Math.PI/2,ang+Math.PI/2,8);{const p=pt[pt.length-1],q=pt[0];for(let i=1;i<10;i++){const t=i/10;pt.push([mix(p[0],q[0],t)-Math.sin(t*Math.PI)*(.004+.06*offk),mix(p[1],q[1],t)])}}
  let L=[0];for(let i=1;i<=pt.length;i++){const a=pt[i-1],b=pt[i%pt.length];L.push(L[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1]))}const T=L[L.length-1];for(let k=0;k<cN;k++){const d=(((k+roll)/cN)%1+1)%1*T;let i=1;while(L[i]<d)i++;const t=(d-L[i-1])/(L[i]-L[i-1]),a=pt[i-1],b=pt[i%pt.length];oj.position.set(-.090-.016*offk*(k%2?1:.4),mix(a[0],b[0],t),mix(a[1],b[1],t));oj.rotation.set(-Math.atan2(b[0]-a[0],b[1]-a[1]),0,0);oj.scale.set(k%2?1:.55,k%2?1:.8,1);oj.updateMatrix();cI.setMatrixAt(k,oj.matrix)}cI.instanceMatrix.needsUpdate=true}
const FB=[-.178,.715,.32],fb=new THREE.Group();fb.add(mv(box(.040,.062,.092,dark),0,0,0));const cap=new THREE.Group();cap.add(mv(box(.008,.066,.096,mt('#1b1d1f',.5)),-.004,-.033,0));cap.position.set(-.020,.033,0);fb.add(cap);for(let i=0;i<4;i++)fb.add(mv(box(.006,.013,.013,mt(['#b52a16','#1f58b0','#c99a12','#2f8a3c'][i],.4)),-.022,.010,-.030+i*.020));fb.position.set(...FB);fb.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});lean.add(fb);
let cx=null;const NA=.21; // hålets vinkel på däcket
const FAULT={
 flatR:{n:'Punktering på bakhjulet',s:'Bakdäcket känns mjukt. Du har fått punktering.',w:'rearwheel',c:[0,.335,.74],r:.333,dir:1},
 flatF:{n:'Punktering på framhjulet',s:'Styrningen blir tung. Framdäcket har punktering.',w:'frontwheel',c:[0,.345,-.80],r:.343,dir:-1},
 chain:{n:'Kedjan har hoppat av',s:'Motorn varvar men hojen drar inte. Kedjan har hoppat av.'},
 fuse:{n:'En säkring har gått',s:'Allt slocknade. En säkring har gått.'}};
const holeP=(f,h=0)=>{const a=f.dir>0?NA:Math.PI-NA;return[f.c[0],f.c[1]+Math.sin(a)*(f.r+h),f.c[2]+Math.cos(a)*(f.r+h)]},holeD=f=>{const a=f.dir>0?NA:Math.PI-NA;return[0,Math.sin(a),Math.cos(a)]};
const wheelA=f=>{const a=f.dir>0?NA:Math.PI-NA;return a}; // spiken sitter på hjulvinkel 0
const tub='Ta fram verktygen ur väskan';
const STEPS={flat:[[tub,'bag',1.2],['Snurra hjulet och leta upp hålet','spin',2.8],['Dra ut spiken','pull',1.7],['Rensa hålet med rivaren','ream',2.2],['Tryck in pluggen','plug',2.0],['Pumpa upp däcket','pump',0,14],['Kolla trycket','gauge',1.4]],
 chain:[[tub,'bag',1.2],['Lossa bakaxeln','loose',2.2],['Lägg kedjan på drevet','lay',2.0],['Snurra hjulet så att kedjan hoppar på','crank',0,8],['Spänn kedjan','tens',1.8],['Dra åt bakaxeln','tight',2.2]],
 fuse:[['Ta fram en ny säkring ur väskan','bag',1.2],['Öppna säkringsboxen','open',1.0],['Dra ut den trasiga säkringen','fout',1.6],['Sätt i den nya','fin',1.6],['Stäng locket','close',.9],['Slå på tändningen','ign',1.0]]};
const R={i:0,p:0,n:0,hold:false,wh0:0,sp:0,k:0,yaw:0,pit:0};
const steps=()=>STEPS[S.fix.id.startsWith('flat')?'flat':S.fix.id];
function startFix(){if(!S.fix)return;if(!S.foot){on();F.then=true;return}F.then=false;H.vis({head:1,beanie:1});lid.visible=true;H.gloves(false);F.mode='fix';F.t=0;R.i=0;R.p=0;R.n=0;R.hold=false;R.yaw=R.pit=0;R.wh0=st.wheel;const f=FAULT[S.fix.id];if(f.w)R.wt=st.wheel+12.56637+wrapP(wheelA(f)-st.wheel);H.gloves(false);X.ui('fix',steps(),f);tools.roll.visible=false}
const wrapP=a=>((a%6.28318)+6.28318)%6.28318;
// hjulets rotation.x = -st.wheel; spiken ligger i hjulets +z. Punkt efter vridning: (0, -sin(rx), cos(rx))·r
function stopFix(){F.mode='walk';F.t=0;hideTools();X.ui('')}
function doneFix(){const id=S.fix.id;S.fix=null;stopFix();hint(id==='fuse'?'Den lever igen!':'Klart. Hojen är hel igen.',4);tools.nail.visible=false;cap.rotation.z=0;X.fixed?.()}
function press(d){if(F.mode!=='fix')return;const s=steps()[R.i];if(!s)return;if(s[3]){if(d){R.n++;R.k=1;R.p=R.n/s[3];snd.tick?.(s[1]==='pump'?'pump':'crank');if(R.n>=s[3])next()}}else R.hold=!!d}
function next(){snd.tick?.('ok');R.i++;R.p=0;R.n=0;R.hold=false;if(R.i>=steps().length)return doneFix();X.ui('step',R.i)}
const bar=()=>S.fix&&S.fix.id.startsWith('flat')?(steps()[R.i]?.[1]==='pump'&&F.mode==='fix'?mix(.2,2.4,R.p):F.mode==='fix'&&R.i>5?2.4:.2):2.4;
const flatK=()=>1-clamp((bar()-.2)/2.2);
const W=a=>Lw(a[0],a[1],a[2]);
function fixStep(dt,t){front=S.fix.id==='flatF'&&steps()[R.i][1]!=='bag';const f=FAULT[S.fix.id],s=steps()[R.i],op=s[1],timed=!s[3];if(timed){if(R.hold)R.p+=dt/s[2];if(R.p>=1){next();front=false;if(!S.fix||F.mode!=='fix')return;return fixStep(0,t)}}R.k=Math.max(0,R.k-dt*4.5);X.ui('p',R.p,op==='pump'?`${bar().toFixed(1).replace('.',',')} bar`:'');
  const w=R.hold||R.k>0?1:0;R.sp=damp(R.sp,w,8,dt);const tw=R.sp;hideTools();
  // var man står
  let hp,fd,tg;if(op==='bag'){hp=[-.92,0,.66];fd=[1,0,0];tg=[-.42,.80,.66]}else if(f.w){const q=holeP(f);hp=[-.10,0,q[2]+f.dir*.63];fd=[.06,0,-f.dir];tg=q}else if(S.fix.id==='chain'){hp=[-.70,0,.20];fd=[1,0,.42];tg=[-.12,.34,.60]}else{hp=[-.70,0,.40];fd=[1,0,-.10];tg=FB}
  const hw=W(hp);hw.y=groundH(hw.x,hw.z);const fw=Dw(...fd).setY(0).normalize();const kd=op==='bag'?0:1;F.x=damp(F.x,hw.x,9,dt);F.z=damp(F.z,hw.z,9,dt);F.y=groundH(F.x,F.z);F.h+=wrap(Math.atan2(fw.x,fw.z)-F.h)*(1-Math.exp(-9*dt));place();F.kn=damp(F.kn??0,kd,5,dt);
  H.pose([['Idle_Loop',t,1-F.kn],['Fixing_Kneeling',1.35+.25*Math.sin(t*.8),F.kn]]);if(op==='bag')H.bend(.42);else H.bend(-.26*F.kn);H.plant(groundH);const T=W(tg);H.look(T,.9);
  const rp=W([hp[0]-.02,0,hp[2]+(f.w?0:-.42)]);if(R.i>0){const r=f.w?W([.42,0,hp[2]-f.dir*.05]):W([-.62,0,S.fix.id==='chain'?-.34:.98]);r.y=groundH(r.x,r.z)+.004;tools.roll.visible=true;tools.roll.position.copy(r);tools.roll.quaternion.copy(bike.quaternion)}
  const hs=[];const push=(e,p,ax,pd,r=.009,o={})=>hs.push([e,p,ax,pd,r,o]);const fwd=H.dir(0,0,1),rt=H.dir(-1,0,0);
  if(f.w){const hd=Dw(...holeD(f)),h0=W(holeP(f)),acr=Dw(1,0,0),tan=hd.clone().cross(acr).normalize(),nail=tools.nail;
    const q0=new Q().setFromUnitVectors(UP,hd);
    if(op==='spin'){st.wheel=mix(R.wh0,R.wt,ss(0,1,R.p));const a=W([-.10,f.c[1]+f.r*.55,f.c[2]+f.dir*f.r*.95]);push('R',a.clone().add(Dw(0,Math.sin(t*5)*.05*tw,0)),Dw(0,1,0),fwd.clone(),.02,{curl:.5});push('L',W([.0,f.c[1]+f.r*.92,f.c[2]+f.dir*f.r*.62]),acr,Dw(0,-.6,-f.dir*.6),.02,{curl:.5})}
    else st.wheel=R.wt;
    const pullk=op==='pull'?ss(.15,1,R.p):R.i>2?1:0;nail.visible=R.i<3;if(nail.visible){const ang=st.wheel;const loc=[0,Math.sin(ang),Math.cos(ang)],D=Dw(...loc),ps=W([f.c[0]+.012,f.c[1]+loc[1]*(f.r-.022+pullk*.055),f.c[2]+loc[2]*(f.r-.022+pullk*.055)]);nail.position.copy(ps);nail.quaternion.setFromUnitVectors(UP,D)}
    if(op==='pull'){const p=h0.clone().addScaledVector(hd,.012+pullk*.05).add(Dw(.012,0,0));push('R',p.clone().addScaledVector(rt,Math.sin(t*14)*.003*tw),hd,rt.clone().negate(),.006,{reach:.10});push('L',W([-.075,f.c[1]+.10,f.c[2]+f.dir*f.r*.93]),Dw(0,1,0),Dw(1,0,0),.012,{curl:.6})}
    if(op==='ream'||op==='plug'){const o=tools[op==='ream'?'reamer':'plug'];o.visible=true;const d=op==='ream'?.035+.030*(.5+.5*Math.sin(t*7*tw)):mix(.085,.030,ss(0,.8,R.p))+(R.p>.85?.10*(R.p-.85)/.15:0);o.position.copy(h0).addScaledVector(hd,d).add(Dw(.012,0,0));o.quaternion.copy(new Q().setFromAxisAngle(hd,op==='ream'?t*3*tw:Math.sin(t*4)*.25*tw)).multiply(q0);const hc=o.position.clone().addScaledVector(hd,.085);push('R',hc,acr.clone().negate(),hd.clone().negate(),.0095);push('L',W([-.075,f.c[1]+.14,f.c[2]+f.dir*f.r*.90]),Dw(0,1,0),Dw(1,0,0),.012,{curl:.6})}
    if(op==='pump'||op==='gauge'){const o=tools[op];o.visible=true;const c=W([-.10,f.c[1]-.02,f.c[2]+f.dir*.20]),dr=Dw(-.62,.35,f.dir*.62).normalize();const base=c.clone().addScaledVector(dr,op==='pump'?.13:.06);o.position.copy(base);o.quaternion.setFromUnitVectors(UP,dr);if(op==='pump'){const s_=.045*(1-R.k);o.children[2].position.y=.150+s_;push('L',base.clone().addScaledVector(dr,-.02),dr,Dw(1,0,0),.015);push('R',base.clone().addScaledVector(dr,.150+s_),dr,rt.clone().negate(),.015)}else push('R',base,dr,rt.clone().negate(),.02)}
  }else if(S.fix.id==='chain'){const ax=[-.125,.335,.74],A=W(ax);const lay=R.i>2?1:op==='lay'?ss(0,1,R.p)*.55:0;const ofk=op==='crank'?mix(.45,0,R.p):op==='bag'||op==='loose'?1:op==='lay'?mix(1,.45,ss(0,1,R.p)):op==='tens'?0:0;if(op==='crank')st.wheel+=R.k*dt*5;chain(ofk,-st.wheel*3.3);
    if(op==='loose'||op==='tight'){const a=(op==='loose'?1:-1)*(.35+.55*((R.p*3)%1)),o=tools.wrench;o.visible=true;const dr=Dw(-.05,Math.sin(a*.8-.35),-Math.cos(a*.8-.35)).normalize();o.position.copy(A).add(Dw(-.012,0,0)).addScaledVector(dr,.105);const z=Dw(1,0,0),x_=dr.clone().cross(z).normalize();o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x_,dr,z));push('R',A.clone().add(Dw(-.02,0,0)).addScaledVector(dr,.18),dr,Dw(1,0,0),.009);push('L',W([-.135,.405,.36]),Dw(0,.1,1),Dw(.6,-.8,0),.022,{curl:.6})}
    else if(op==='lay'||op==='tens'){const j=Math.sin(t*6)*.008*tw;push('L',W([-.115,.435+j,.60]),Dw(0,0,1),Dw(1,-.5,0),.010);push('R',W([-.115,.235-j,.52]),Dw(0,0,1),Dw(1,.6,0),.010)}
    else if(op==='crank'){const a=R.n*.8+(1-R.k)*.5;const u_=(1-R.k)*.22;push('R',W([-.075,.30+u_,.74-Math.sqrt(.105-(u_-.035)**2)]),Dw(0,1,0),Dw(1,0,.5),.02,{curl:.6});push('L',W([-.115,.235,.46]),Dw(0,0,1),Dw(1,.4,0),.010)}
  }else{const c=W(FB);const op_=op==='open'?ss(.2,1,R.p):op==='close'?1-ss(0,.8,R.p):R.i>=2&&R.i<4?1:0;cap.rotation.z=-op_*2.3;const slot=W([FB[0]-.030,FB[1]+.010,FB[2]-.030]);const o=tools[op==='fout'?'fuseB':'fuseN'];if(op==='fout'||op==='fin'){o.visible=true;const d=(op==='fout'?ss(.3,1,R.p):1-ss(0,.7,R.p))*.09;o.position.copy(slot).add(Dw(-d,0,0));o.quaternion.copy(lean.getWorldQuaternion(new Q())).multiply(new Q().setFromAxisAngle(v3(0,0,1),-Math.PI/2));push('R',o.position.clone().add(Dw(-.012,0,0)),Dw(0,.3,-1),Dw(1,-.2,0),.006,{reach:.10})}
    else if(op!=='bag'&&op!=='ign')push('R',W([FB[0]-.03-.02*op_,FB[1]+mix(-.025,.04,op_),FB[2]]),Dw(0,0,-1),Dw(1,0,0),.008,{reach:.10});else if(op==='ign')push('R',W([-.02,1.13,-.30]),Dw(0,1,0),Dw(1,0,-.3),.012,{curl:.9});push('L',W([-.20,.60,.12]),Dw(0,1,0),Dw(1,0,0),.02,{curl:.5})}
  if(op==='bag'){const u=Math.sin(R.p*Math.PI);push('R',W([-.36,.895-u*.06,.58]),Dw(0,0,-1),Dw(.2,-1,0),.012,{curl:.5});push('L',W([-.38,.895,.80]),Dw(0,0,1),Dw(.2,-1,0),.012,{curl:.5})}
  if(hs.length)H.reach(hs,{max:op==='bag'?.4:.20});
  // närbild
  const port=cam.aspect<1,dist=op==='bag'?2.3:port?1.55:1.45,b=op==='bag'?[-.75,.40,.85]:f.w?[-1,.26,-f.dir*.12]:op==='ign'?[-.35,.75,1]:S.fix.id==='chain'?[-.88,.0,.62]:[-.34,.52,-.80];const d=Dw(...b).normalize().applyAxisAngle(UP,R.yaw),C=T.clone().lerp(H.wp('spine003'),f.w?.40:S.fix.id==='chain'?.12:.30);const p=C.clone().addScaledVector(d,dist);p.y+=R.pit*1.2;p.y=Math.max(p.y,groundH(p.x,p.z)+.22);front=false;return[p,C,port?50:40]}
/* ---- varje bildruta ---- */
const cP=v3(0,0,0),cT=v3(0,0,0);let cInit=false;
function step(dt,t){if(g.parent!==scene)scene.add(g);stepPebble(dt);F.t+=dt;const b=bike.position;let P_,T_,fov;const port=cam.aspect<1;
  const chase=()=>{const D=port?3.7:3.3,c=Math.cos(F.cp),hd=v3(Math.sin(F.cy),0,Math.cos(F.cy)),rg=v3(-hd.z,0,hd.x);T_=v3(F.x,F.y+F.jy+mix(1.52,.95,F.seat),F.z).addScaledVector(rg,port?.16:.42);const DD=D+F.seat*mix(2.2,7,ss(4,26,F.sT||0));P_=T_.clone().addScaledVector(hd,-DD*c);P_.y+=Math.sin(F.cp)*DD+.18+F.seat*.5*ss(4,26,F.sT||0);const w=wat(P_.x,P_.z);P_.y=Math.max(P_.y,groundH(P_.x,P_.z)+.35,w?w.y+.35:-1e9);fov=(port?62:52)+F.v*1.6};
  if(F.mode==='off'){const k=clamp(F.t/1.75);swing(k,t);if(k>=1){F.mode='walk';F.t=0;X.acts();if(F.then)startFix()}chase()}
  else if(F.mode==='go'){const w=clamp(F.t/.55);if(w<1&&!F.near){const s=side();const k=ss(0,1,w);F.x=mix(F.from.x,s.x,k);F.z=mix(F.from.z,s.z,k);F.y=groundH(F.x,F.z);F.h=F.from.h+wrap(bh()-F.from.h)*k;F.seat=damp(F.seat,0,9,dt);place();H.pose([['Walk_Loop',F.t*1.2,Math.sin(w*Math.PI)],['Idle_Loop',t,1-Math.sin(w*Math.PI)]]);H.plant(groundH)}else{const k=clamp((F.t-.55)/1.55);swing(1-k,t);if(k>=1){leave();return}}F.cy+=wrap(bh()-F.cy)*(1-Math.exp(-3*dt));chase()}
  else if(F.mode==='fix'){const r=fixStep(dt,t);if(r){[P_,T_,fov]=r}else chase()}
  else if(F.mode==='throw'){const k=F.t/1.5;F.v=0;F.h+=wrap(F.ta-F.h)*(1-Math.exp(-8*dt));place();const pick=ss(0,.22,k)*(1-ss(.25,.45,k)),wd=ss(.42,.60,k)*(1-ss(.62,.70,k)),fl=ss(.62,.72,k)*(1-ss(.82,1,k));H.pose([['Idle_Loop',t,1-pick],['Crouch_Idle_Loop',t,pick]]);H.bend(.55*pick+.10*wd+.24*fl);H.turn('spine002',UP,-.62*wd+.55*fl);H.plant(groundH);
    const lo=H.at(-.22,.10,.34);lo.y=groundH(lo.x,lo.z)+.04;const c0=H.at(-.30,.95,.12),bk=H.at(-.62,.92,-.36),fr=H.at(.02,1.02,.62);const c=c0.clone().lerp(lo,pick).lerp(bk,wd).lerp(fr,fl);H.grip('R',c,H.dir(0,.25,1),H.dir(.4,-.9,0),.030,{curl:.95,pole:H.dir(-1,-.3,-.7)});if(k>.18&&k<.665){pebble.visible=true;pebble.position.copy(c)}
    if(k>=.665&&!F.rel){F.rel=true;const q=Math.random(),sp=10.5+q*5.5,a=F.h+(Math.random()-.5)*.10;pebble.position.copy(H.at(-.05,.80,.60));pb.v.set(Math.sin(a)*sp,.55+Math.random()*.7,Math.cos(a)*sp);pb.n=0;pb.max=Math.random()<.10?1:2+Math.floor(Math.pow(Math.random(),1.35)*11);pb.keep=.80+.10*q;pb.on=true;snd.tick?.('throw')}
    if(k>=1){F.mode='walk';F.t=0;X.acts()}chase()}
  else{ // gå, springa, hoppa, sitta
    const jx=clamp(I.f[0],-1,1),jy=clamp(I.f[1],-1,1);let m=Math.min(1,Math.hypot(jx,jy));const run=I.f[2];
    if(F.mode==='sit'&&m>.25){F.mode='walk';F.t=0;X.acts()}const sit=F.mode==='sit';F.seat=damp(F.seat,sit?1:0,3.2,dt);F.sT=sit?(F.sT||0)+dt:0;if(F.seat>.25)m=0;
    const want=m<.08?0:run?5.0:m>.86&&!I.f[3]?3.3:mix(.7,1.65,clamp((m-.08)/.6));let dirA=F.h;if(m>=.08){dirA=F.cy+Math.atan2(-jx,-jy)}F.dirA=dirA;
    if(m>=.08)F.h+=wrap(dirA-F.h)*(1-Math.exp(-(9-F.v)*dt));let sp=damp(F.v,want*(m>=.08?clamp(Math.cos(wrap(dirA-F.h)),.25,1):0),want>F.v?5:9,dt);
    const fx=Math.sin(F.h),fz=Math.cos(F.h),sl=(groundH(F.x+fx*.6,F.z+fz*.6)-groundH(F.x-fx*.2,F.z-fz*.2))/.8;const wL=wat(F.x+fx*.4,F.z+fz*.4),dep=wL?wL.y-groundH(F.x+fx*.4,F.z+fz*.4):0;if(dep>.12)sp=Math.min(sp,mix(2.2,.8,clamp(dep/.5)));if(dep>.52&&!F.air)sp=0;if(sl>.9)sp*=clamp(1-(sl-.9)*2.2);F.v=sp;
    let nx=F.x+fx*sp*dt,nz=F.z+fz*sp*dt;for(const[rx,rz,rr]of X.rocks(nx,nz)){const dx=nx-rx,dz=nz-rz,q=Math.hypot(dx,dz)||1,mm=rr*.8+.28;if(q<mm){nx=rx+dx/q*mm;nz=rz+dz/q*mm}}
    {const bf=v3(Math.sin(bh()),0,Math.cos(bh()));for(const o of[-.75,-.25,.25,.75]){const cx_=b.x+bf.x*o,cz_=b.z+bf.z*o,dx=nx-cx_,dz=nz-cz_,q=Math.hypot(dx,dz)||1;if(q<.62){nx=cx_+dx/q*.62;nz=cz_+dz/q*.62}}}
    const E=X.edge(nx,nz);if(E){nx=F.x;nz=F.z;F.v=0;X.nag('Fjället fortsätter, men inte spelet. Vänd om här.')}
    const mvd=Math.hypot(nx-F.x,nz-F.z);F.x=nx;F.z=nz;const gy=groundH(nx,nz);F.y=damp(F.y,gy,F.air?30:22,dt);if(F.air){F.jv-=9.81*dt;F.jy+=F.jv*dt;if(F.jy<=0){F.jy=0;F.air=false;F.land=.28;snd.tick?.('land')}}F.land=Math.max(0,(F.land||0)-dt);
    const v=F.v,wW=v<1.7?ss(0,.7,v):1-ss(1.7,2.6,v),wI=1-ss(0,.7,v),wJ=ss(1.7,2.6,v)*(1-ss(3.7,4.6,v)),wS=ss(3.7,4.6,v),A=F.air?ss(0,.12,F.t):0,Ld=clamp(F.land/.28);
    const cyc=v<2.1?H.sWalk*H.dur('Walk_Loop'):v<4.1?H.sJog*H.dur('Jog_Fwd_Loop'):H.sSprint*H.dur('Sprint_Loop');const p0=F.ph;F.ph+=mvd/Math.max(.4,cyc);if(Math.floor(p0*2)!==Math.floor(F.ph*2)&&!F.air&&v>.3)snd.foot?.(clamp(v/4,.35,1),dep>.02,X.onRoad(F.x,F.z));
    place();const tm=n=>F.ph*H.dur(n),z=1-A;H.pose([['Idle_Loop',t,wI*z],['Walk_Loop',tm('Walk_Loop'),wW*z],['Jog_Fwd_Loop',tm('Jog_Fwd_Loop'),wJ*z],['Sprint_Loop',tm('Sprint_Loop'),wS*z],['Jump_Loop',t,A]]);if(Ld>0)H.moveHips(v3(0,-.13*Math.sin(Ld*Math.PI),0));
    if(!F.air)H.plant(groundH);
    if(F.seat>.01){const k=F.seat,hw=H.wp('hips'),s0=H.at(0,.22,-.05);s0.y=groundH(s0.x,s0.z)+.20;const f0={L:H.wp('footL'),R:H.wp('footR')};H.moveHips(s0.sub(hw).multiplyScalar(k));H.turn('hips',H.dir(1,0,0),-.30*k);H.bend(.42*k+.012*Math.sin(t*1.3));for(const[e,x,zz]of[['L',.17,.52],['R',-.16,.60]]){const q=H.at(x,0,zz);q.y=groundH(q.x,q.z)+.104;H.foot(e,f0[e].lerp(q,k),{out:.2,pole:H.dir(e==='L'?.25:-.25,1,.35)})}if(k>.6)for(const e of['L','R']){const kn=H.wp('shin'+e).add(v3(0,.045,0)),c=H.wp('hand'+e).lerp(kn,ss(.6,1,k));H.grip(e,c,H.dir(e==='L'?-.8:.8,0,.5),H.dir(0,-1,-.25),.02,{curl:.5,pole:H.dir(e==='L'?1:-1,-.2,-.2)})}
      const lk=v3(F.x,F.y+1.2,F.z).add(v3(Math.sin(F.h+.25*Math.sin(t*.23))*20,1.5,Math.cos(F.h+.25*Math.sin(t*.23))*20));H.look(lk,k)}
    else{const lk=v3(F.x+Math.sin(F.cy)*20,F.y+1.6-Math.sin(F.cp)*10,F.z+Math.cos(F.cy)*20);if(Math.abs(wrap(F.cy-F.h))<1.5)H.look(lk,.55,.8)}
    if(!look.on&&v>1&&F.idle>1.2)F.cy+=wrap(F.h-F.cy)*(1-Math.exp(-.7*dt));F.idle=(F.idle||0)+dt;chase()}
  if(!cInit||X.cutCam()){cP.copy(P_);cT.copy(T_);cInit=true}const kk=F.mode==='fix'?4:F.mode==='off'||F.mode==='go'?4.5:look.on?22:11;cP.lerp(P_,1-Math.exp(-kk*dt));cT.lerp(T_,1-Math.exp(-(kk+3)*dt));{const gy=groundH(cP.x,cP.z)+.2;if(cP.y<gy)cP.y=gy}
  cam.position.copy(cP);cam.up.set(0,1,0);cam.lookAt(cT);cam.fov=damp(cam.fov,fov,5,dt);cam.updateProjectionMatrix()}
const seed=(p,t)=>{cP.copy(p);cT.copy(t);cInit=true};
// vad som går att göra just nu
function options(){const o=[],d=Math.hypot(F.x-bike.position.x,F.z-bike.position.z),near=d<2.3;if(F.mode==='sit')return[['up','Res dig']];if(F.mode!=='walk')return o;if(near){if(S.fix)o.push(['fix','🔧 Laga hojen']);else if(X.roadDist(bike.position.x,bike.position.z)>10)o.push(['camp','🏕️ Slå läger här'])}
  if(F.v<.4){const s=shore();shA=s;if(s!==null&&!near)o.push(['skip','🪨 Kasta macka'])}if(!near&&F.v<.4)o.push(['sit','Sätt dig']);if(near)o.push(['on','🏍️ Kliv på']);return o}
function doAct(a){if(a==='fix')startFix();else if(a==='on')off();else if(a==='skip'&&shA!==null&&F.mode==='walk'){F.mode='throw';F.t=0;F.rel=false;F.ta=shA}else if(a==='sit'){F.mode='sit';F.t=0;F.sT=0}else if(a==='up'){F.mode='walk'}X.acts()}
function jump(){if(F.mode==='walk'&&!F.air&&F.seat<.1){F.air=true;F.jv=3.6;F.jy=.01;F.t=0}}
const drag=(dx,dy)=>{if(F.mode==='fix'){R.yaw=clamp(R.yaw-dx,-1.1,1.1);R.pit=clamp(R.pit+dy,-.4,1.2)}else{F.cy-=dx;F.cp=clamp(F.cp+dy,-.45,1.1);F.idle=0}};
function parts(){ // läge på det som sitter på hojen när man kör
  const id=S.fix?.id;if(F.mode!=='fix'||!S.foot){chain(id==='chain'?1:0,-st.wheel*3.3);const f=id&&FAULT[id];tools.nail.visible=!!(f&&f.w);if(tools.nail.visible){front=id==='flatF';const loc=[0,Math.sin(st.wheel),Math.cos(st.wheel)];const D=Dw(0,loc[1],loc[2]);tools.nail.position.copy(W([.012,f.c[1]+loc[1]*(f.r-.022),f.c[2]+loc[2]*(f.r-.022)]));tools.nail.quaternion.setFromUnitVectors(UP,D);front=false}}}
const kinds=Object.keys(FAULT);let kq=0;
function breakIt(id){if(S.fix)return;id=id||(st.free?(Math.random()<.6?'flatR':'flatF'):kinds[Math.floor(Math.random()*4)]);S.fix={id,n:FAULT[id].n};snd.tick?.(id.startsWith('flat')?'pff':id==='chain'?'clank':'zap');hint(FAULT[id].s,6);X.ui('fault',FAULT[id].n);return id}
return{F,R,on,off,leave,step,options,doAct,drag,jump,press,stopFix,startFix,breakIt,parts,headlamp,flatK,seed,kinds,FAULT,steps,next,side,rings,get rec(){return rec},lid,tools,shore,pb}}
