// Renhorn i ljungen, ett dopp i sjön, djur som kommer fram när man sitter stilla, och att köra vilse
export function makeUpplev(X){const {THREE,scene,S,st,foot,hero:H,vilt,life,groundH,wat,roadDist,lakeNear,hint,cam,tick,patch,U}=X,F=foot.F,V3=THREE.Vector3;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},v3=(x,y,z)=>new V3(x,y,z),R=Math.random,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),UP=v3(0,1,0);
const job=j=>{F.mode='do';F.t=0;F.job=j;F.v=0;F.idle=2;X.acts()},wet=(x,z)=>{const w=wat(x,z);return w&&groundH(x,z)<w.y?w:null};
/* ---- hornet: en huvudstång med taggar. Rosenkransen (roten) ligger i origo ---- */
const horn=new THREE.Group();{const mat=patch(new THREE.MeshStandardMaterial({color:'#cdbb97',roughness:.75}),{key:'horn'}),rot=patch(new THREE.MeshStandardMaterial({color:'#8d7350',roughness:.85}),{key:'horn'});
 const tub=(p,r0,r1,n=14,m=mat)=>{const c=new THREE.CatmullRomCurve3(p.map(q=>v3(...q))),g=new THREE.TubeGeometry(c,n,1,6,false),P=g.attributes.position,s=7;for(let i=0;i<=n;i++){const o=c.getPointAt(i/n),r=mix(r0*1.75,r1*1.9,Math.pow(i/n,.8));for(let k=0;k<s;k++){const j=i*s+k;P.setXYZ(j,o.x+(P.getX(j)-o.x)*r,o.y+(P.getY(j)-o.y)*r,o.z+(P.getZ(j)-o.z)*r)}}g.computeVertexNormals();const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;horn.add(q)};
 tub([[0,0,0],[.05,.13,-.10],[.12,.30,-.19],[.13,.50,-.15],[.08,.68,-.02],[.02,.78,.10]],.017,.006,20);
 tub([[.02,.05,-.05],[.0,.10,.06],[-.02,.17,.15],[-.03,.26,.19]],.011,.004,10);tub([[-.02,.17,.15],[-.05,.19,.21],[-.06,.18,.26]],.007,.003,6);
 tub([[.10,.24,-.17],[.09,.32,-.07],[.05,.42,.02]],.010,.004,8);tub([[.13,.42,-.17],[.15,.49,-.26],[.13,.57,-.31]],.009,.003,8);
 tub([[.11,.60,-.09],[.12,.70,-.12],[.10,.79,-.12]],.008,.003,8);tub([[.06,.71,.02],[.0,.75,-.01],[-.05,.82,-.02]],.007,.003,8);
 const k=new THREE.Mesh(new THREE.SphereGeometry(.040,8,6).scale(1,.55,1),rot);horn.add(k);horn.visible=false;horn.traverse(m=>m.frustumCulled=false);scene.add(horn)}
let hp=null,ga=0,nast=38,sagt=0;const ligg=new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.25,.4,.5));
function lagg(tv){for(let k=0;k<30;k++){const a=F.cy+(R()-.5)*(tv?.4:1.5),q=tv||11+R()*9,x=F.x+Math.sin(a)*q,z=F.z+Math.cos(a)*q;if(!tv&&roadDist(x,z)<14||wet(x,z)||X.solid?.(x,z,.7))continue;const y=groundH(x,z);if(Math.hypot(groundH(x+.8,z)-y,groundH(x,z+.8)-y)>.4)continue;hp={x,y,z};horn.position.set(x,y+.10,z);horn.quaternion.setFromAxisAngle(UP,R()*6.28).multiply(ligg);horn.scale.setScalar(1);horn.visible=true;sagt=0;return true}return false}
const nara=()=>hp&&Math.hypot(hp.x-F.x,hp.z-F.z)<1.9;
function ta(){const ta_=Math.atan2(hp.x-F.x,hp.z-F.z),q0=horn.quaternion.clone(),p0=horn.position.clone();job({d:4.6,cy(){return F.h+2.5},cp:.10,z:1.1,step(T,dt,t){const a=ss(0,.6,T)*(1-ss(1.15,1.9,T)),up=ss(1.0,1.9,T),bort=ss(4.0,4.6,T);F.h+=wrap(ta_-F.h)*(1-Math.exp(-7*dt));foot.place();H.pose([['Idle_Loop',t,1-a],['Crouch_Idle_Loop',t,a]]);H.bend(.6*a);H.plant(groundH);
  const vis=H.at(-.10,1.18,.40),c=p0.clone().lerp(vis,up),g=ss(.45,.95,T)*(1-bort);H.grip('R',H.wp('handR').lerp(c,g),H.dir(0,.9,.3),H.dir(.6,0,.2),.016,{curl:.9,pole:H.dir(-1,-.4,-.4)});H.look(c,.85*(1-bort));const qv=H.g.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.1,-1.0-.8*Math.sin(Math.max(0,T-1.9)*1.1),-.12)));horn.quaternion.copy(q0).slerp(qv,up);if(up>0)horn.position.copy(c);else horn.position.copy(p0);if(T>1&&!this.p){this.p=1;tick('twig')}horn.scale.setScalar(mix(1,.72,up)*(1-bort*.98))},
  clean(){if(hp){horn.scale.setScalar(1);horn.position.copy(p0);horn.quaternion.copy(q0)}},done(){horn.visible=false;hp=null;ga=0;nast=420;const i=life.inv;i.horn=(i.horn||0)+1;life.save();hint(i.horn>1?`Renhorn nummer ${i.horn} i ryggsäcken.`:'Hornet får följa med hem.',3.5);X.log('horn','Hittade ett renhorn.');X.klar('horn');X.tanke('horn',i.horn)}})}
/* ---- doppet: allt syns med hans egna ögon, strax ovanför vattnet ---- */
function vattnet(){const h=foot.shore();if(h===null)return null;let b=null,m=.10;for(let q=5;q<32;q+=.5){const x=F.x+Math.sin(h)*q,z=F.z+Math.cos(h)*q,w=wet(x,z);if(!w||!wet(x+Math.sin(h)*6,z+Math.cos(h)*6)||!wet(x+Math.sin(h)*3,z+Math.cos(h)*3))continue;const d=w.y-groundH(x,z);if(d>m){m=d;b={h,x,z,y:w.y};if(d>.8)break}}return b}
function bada(){const w=vattnet();if(!w){hint('Det är för grunt här. Prova en bit bort.',3);return}const dv=v3(Math.sin(w.h),0,Math.cos(w.h)),sd=v3(dv.z,0,-dv.x);let r=0,bild=0;
 job({d:15.2,cancel(){X.veil(0);foot.endJob()},clean(){X.veil(0);H.vis({head:1,beanie:1,pack:1})},step(T,dt,t){foot.place();H.pose([['Idle_Loop',t,1]]);H.plant(groundH);
  if(T<.7){X.veil(1);return}if(T>14.6){X.veil(1)}else if(T>.95)X.veil(0);if(T>14.95){H.vis({head:1,beanie:1,pack:1});return}
  H.vis({body:false});const u=T-.7,sv=clamp(u/9),yaw=w.h+.55*Math.sin(u*.34)*ss(1.5,5,u);const p=v3(w.x,w.y,w.z).addScaledVector(dv,sv*5).addScaledVector(sd,.25*Math.sin(u*.9));const fv=cam.aspect<1?72:60;p.y=w.y+cam.near*Math.tan(fv*.00873)+.12+.040*Math.sin(u*1.7)+.015*Math.sin(u*4.1)+ss(0,.25,.25-u)*.4;
  if((r-=dt)<0){r=.75+R()*.35;X.ring(v3(p.x+dv.x*1.7+sd.x*(R()-.5)*1.4,w.y,p.z+dv.z*1.7+sd.z*(R()-.5)*1.4),.7);X.plop(u<1?1:.25)}
  if(u>5&&!bild){bild=1;X.klar('bada',1200)}S.warm=Math.max(42,S.warm-dt*6);
  return[p,p.clone().add(v3(Math.sin(yaw)*10,1.0+.25*Math.sin(u*.8),Math.cos(yaw)*10)),fv,u<.1]},
  done(){hint('Iskallt, och alldeles underbart. En eld vore skönt nu.',4.5);X.log('bad','Badade i en fjällsjö.');X.tanke('bada')}})}
/* ---- sitta stilla: det som finns i närheten kommer sakta närmare ---- */
let sT=0,rop=0;function stilla(dt){if(!(S.foot&&F.mode==='sit')){sT=0;S.stilla=0;return}sT+=dt;S.stilla=sT>14?1:0;if(sT<16||(rop-=dt)>0)return;rop=1.6;let b=null,m=150;for(const d of vilt.all){if(d.st==='borta'||d.st==='flee')continue;const q=Math.hypot(d.T.pos.x-F.x,d.T.pos.z-F.z);if(q<m){m=q;b=d}}
 if((!b||m>70||sT>70&&m>24)&&vilt.rav.st==='borta'){vilt.spawn(vilt.rav);return}if(!b)return;
 if(m<(b.kind==='bjorn'?26:8.5)&&sT>22){if(!X.har('stilla')){X.klar('stilla');X.tanke('stilla')}return}
 for(const d of b.herd||[b]){if(d.st==='flee')continue;const p=d.T.pos,q=Math.hypot(p.x-F.x,p.z-F.z),a=Math.atan2(F.x-p.x,F.z-p.z)+(R()-.5)*(q>20?.5:.15);if(q<(d.kind==='bjorn'?24:d.kind==='rav'?6.3:5.8))continue;const s=Math.min(6,q-5);d.home=[p.x+Math.sin(a)*s,p.z+Math.cos(a)*s];if(d.kind==='ren'){d.goal=[...d.home];d.pace=1}else d.dir=a;d.st='walk';d.t=8}}
let kt=0;function koll(dt){if((kt-=dt)>0)return;kt=.5;
 if(S.foot){if(!X.har('ren')&&F.mode!=='do'){for(const d of vilt.all)if(d.kind==='ren'&&d.st!=='flee'&&d.st!=='borta'&&Math.hypot(d.T.pos.x-F.x,d.T.pos.z-F.z)<6){if((nR+=.5)>=1.5)X.klar('ren');return}nR=0}}
 else if(!X.har('vilse')&&st.free&&roadDist(st.x,st.z)>X.vilse)X.klar('vilse')}let nR=0;
function step(dt){stilla(dt);koll(dt);if(S.foot){if(F.mode==='walk')ga+=F.v*dt;if(hp){const d=Math.hypot(hp.x-F.x,hp.z-F.z);if(d<10&&!sagt){sagt=1;hint('Något ljust ligger i ljungen.',3)}if(d>120){hp=null;horn.visible=false;ga=0;nast=60}}else if(ga>nast&&lagg())ga=0}}
return{step,horn,lagg,nara,ta,bada,vattnet,get hp(){return hp},get sT(){return sT}}}
