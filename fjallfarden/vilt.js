// Vilda djur längs vägen: renhjordar som betar och vandrar, en björn och en räv som dyker upp ibland
import {makeDjur} from './djur.js?v=19';
export function makeVilt(X){
const {THREE,scene,U,S,st,foot,bike,patch,road,roadAt,roadLen,rdA,roadDist,gT,wat,land,cam,hint}=X,V3=THREE.Vector3,F=foot.F,R=Math.random;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rb=(a,b)=>a+R()*(b-a);
const Dj=makeDjur(THREE,X.buf),mat=patch(new THREE.MeshStandardMaterial({color:'#fff'}),{key:'djur',vp:'attribute vec3 tc; varying vec3 vT;',v:'vT=tc;',pp:'varying vec3 vT;',p:'al=vT*.90; al=mix(vec3(dot(al,vec3(.33,.5,.17))),al,.90); wrap=.16; soft=.30;'});
const G={ren:Dj.variant('ren',(a,b,c)=>[a,b,c]),mork:Dj.variant('ren',(a,b,c)=>[a*.80,b*.78,c*.80]),gra:Dj.variant('ren',(a,b,c)=>{const l=(a+b+c)/3;return[mix(a,l*1.05,.35)*1.12,mix(b,l,.35)*1.14,mix(c,l,.35)*1.16]}),vit:Dj.variant('ren',(a,b,c)=>{const l=(a+b+c)/3,k=l<46?0:.74;return[mix(a,226,k),mix(b,216,k),mix(c,203,k)]}),kalv:Dj.variant('ren',(a,b,c)=>[a*1.10,b*1.02,c*.96],true)};
const wet=(x,z)=>{const w=wat(x,z);return!!w&&gT(x,z)<w.y+.10},gh=(x,z)=>gT(x,z)-.015,ok=(x,z,m=7)=>!wet(x,z)&&rdA(x,z)>m&&!foot.edge?.(x,z)&&!solid(x,z,.6);
function solid(x,z,r){let h=null;land.blocks(x,z,r+3.2,t=>{const q=Math.hypot(t.x-x,t.z-z);if(q<t.s*.95+r)h=t});if(!h)land.hitTrees(x,z,r+.25,t=>h=t);return h}
const all=[],DS=[];
function make(kind,x,z,h,o={}){const g=new THREE.Group(),r=Dj.rig(kind,{mat,geo:o.geo,scale:o.scale,rnd:R});r.mesh.layers.enable(1);scene.add(r.mesh);r.place(x,gh(x,z),z,h,gh);r.step(.02,gh);const d={kind,r,g:r.mesh,T:r.T,st:'look',t:rb(1,6),home:[x,z],run:0,acc:0,q:999,see:0,k:o.k||0,...o};all.push(d);if(kind==='ren')DS.push(d);return d}
/* hjordar */
const H=[];for(const[s,o,n]of[[300,15,5],[1150,-18,4],[2480,-22,7],[4700,18,6],[6300,-19,5],[7900,30,8],[9900,-20,5],[11900,22,5]])if(road.ren&&s<roadLen-100){const h=[];let adult=null;for(let i=0;i<n;i++){let x,z,g=false;for(let k=0;k<24&&!g;k++){const p=roadAt(s+rb(-16,16)-k*2),d=o*rb(.75,1.5)+Math.sign(o)*k*.7;x=p.x-p.tz*d;z=p.z+p.tx*d;g=ok(x,z,8)&&h.every(e=>Math.hypot(e.T.pos.x-x,e.T.pos.z-z)>3)}if(!g)continue;const calf=adult&&(i===2||i===5),c=calf?'kalv':['ren','mork','gra','ren','mork','gra','vit'][(i+H.length*2)%7],sc=calf?rb(.60,.68):i===0?1.10:rb(.86,1.02);
  const d=make('ren',x,z,R()*6.28,{geo:G[c],scale:sc,herd:h,calf,mom:calf?adult:null});d.st=R()<.6?'graze':'look';d.t=rb(2,10);h.push(d);if(!calf&&(i===1||i===4))adult=d}if(h.length)H.push(h)}
/* björn och räv: en av varje, flyttas fram längs vägen */
const solo=[];{const p=roadAt(40);for(const k of['rav','bjorn']){const d=make(k,p.x,p.z,0,k==='bjorn'?{scale:1.04}:{});d.st='borta';d.g.visible=false;solo.push(d)}}
const [rav,bjorn]=solo;let odo0=S.odo,nxt={rav:420,bjorn:1250},footT=0,seen={};const EV=[];
function spawn(d,far){const onF=S.foot,px=onF?F.x:bike.position.x,pz=onF?F.z:bike.position.z;for(let k=0;k<26;k++){let x,z,hh;const e=R()<.5?-1:1;if(!onF&&!st.free){const s=st.s+(far||rb(120,170))-k*1.5;if(s<60||s>roadLen-60)return false;const p=roadAt(s),o=e*(d===bjorn?rb(15,27):rb(10,18));x=p.x-p.tz*o;z=p.z+p.tx*o;hh=Math.atan2(p.tx,p.tz)+(R()<.5?0:Math.PI)+rb(-.35,.35)-0}else{const a=onF?F.cy+rb(-.7,.7):st.h+rb(-.5,.5),q=onF?(d===bjorn?rb(60,85):rb(30,48)):rb(90,140);x=px+Math.sin(a)*q;z=pz+Math.cos(a)*q;hh=a+e*Math.PI/2+rb(-.3,.3)}
  if(!ok(x,z,d===bjorn?9:7)||Math.abs(gT(x+1,z)-gT(x-1,z))>1.1||Math.abs(gT(x,z+1)-gT(x,z-1))>1.1)continue;d.r.place(x,gh(x,z),z,hh,gh);d.home=[x,z];d.st='walk';d.dir=hh;d.t=rb(14,26);d.see=0;d.told=false;d.g.visible=true;d.T.grazeT=d.T.graze=0;return true}return false}
const eye=new V3();let puffs=0;
function calm(d,t){/* vad djuret gör när det är ostört */const T=d.T;d.t-=d.dtA;
 if(d.st==='graze'){T.vt=0;T.grazeT=1;T.idleLook=null;if(d.t<0){d.t=rb(3,8);d.st=R()<.45?'look':'walk';if(d.st==='walk')goal(d)}}
 else if(d.st==='walk'){T.grazeT=0;T.lowT=1;if(d.kind==='ren'){if(!d.goal&&!goal(d)){d.st='graze';d.t=rb(5,12);return}const dx=d.goal[0]-T.pos.x,dz=d.goal[1]-T.pos.z,q=Math.hypot(dx,dz);T.vt=q<.8?0:mix(.75,1.15,d.pace??=R())*d.r.size;T.ht=Math.atan2(dx,dz);if(q<.8||d.t<-22){d.goal=null;d.st=R()<.75?'graze':'look';d.t=rb(6,18)}}
  else{T.vt=d.kind==='bjorn'?1.05:.80;d.dir+=Math.sin(t*.23+d.home[0])*.05*d.dtA;T.ht=d.dir;if(d.t<0){d.st=d.kind==='rav'&&R()<.6?'graze':'look';d.t=rb(2.5,5)}}}
 else{T.vt=0;T.grazeT=0;if(d.t<0){d.st=d.kind==='ren'?R()<.6?'graze':'walk':'walk';d.t=d.kind==='ren'?rb(6,16):rb(12,24);if(d.st==='walk'&&d.kind==='ren')goal(d)}}
 if(!(d.lk>t)){d.lk=t+rb(2.2,5);T.idleLook=d.st==='graze'?null:d.st==='look'?[rb(-1.1,1.1),rb(-.18,.34)]:R()<.5?[rb(-.5,.5),0]:null}}
function goal(d){for(let k=0;k<10;k++){const a=R()*6.28,q=rb(3,9),b=d.mom?[d.mom.T.pos.x,d.mom.T.pos.z]:d.home,x=b[0]+Math.sin(a)*(d.mom?rb(1.6,3):q),z=b[1]+Math.cos(a)*(d.mom?rb(1.6,3):q);if(ok(x,z,7.5)){d.goal=[x,z];return true}}d.goal=null;return false}
function flee(d,px,pz,fast=1){const T=d.T;d.st='flee';d.fast=fast;d.run=d.kind==='ren'?rb(3.4,6):d.kind==='rav'?rb(5,8):rb(5,8);d.sg=R()<.5?-1:1;d.ha=Math.atan2(T.pos.x-px,T.pos.z-pz)+rb(-.35,.35);T.grazeT=0;T.alertT=0;T.lowT=.4;T.look=null;T.idleLook=null}
function steer(d){const T=d.T,sp=Math.max(T.v,.6),a=1.2+sp*.9,x=T.pos.x+Math.sin(T.h)*a,z=T.pos.z+Math.cos(T.h)*a;let o=0;if(wet(x,z)||rdA(x,z)<4.8&&d.st!=='flee'||foot.edge?.(x,z))o=1.3;else{const s=solid(x,z,.45*d.r.A.L);if(s){const e=wrap(Math.atan2(s.x-T.pos.x,s.z-T.pos.z)-T.h);o=.9;d.av=e>0?-1:1}}
 if(d.kind!=='ren'||d.st==='flee')for(const e of all){}for(const e of d.herd||[]){if(e===d)continue;const dx=T.pos.x-e.T.pos.x,dz=T.pos.z-e.T.pos.z,q=Math.hypot(dx,dz),m=1.35*(d.r.size+e.r.size)*.62;if(q<m&&q>.01){const p=(m-q)*Math.min(1,d.dtA*1.6);if(T.v>.15){T.pos.x+=dx/q*p;T.pos.z+=dz/q*p}}}
 if(o){d.av??=d.sg||1;d.turnT=.8}else if((d.turnT=(d.turnT||0)-d.dtA)<0)d.av=undefined;if(d.turnT>0){T.ht=T.h+(d.av||1)*1.2;if(d.kind!=='ren'&&d.st!=='flee')d.dir=T.ht;if(d.st==='flee')d.ha=T.h+(d.av||1)*.6}}
function step(dt,t){let mn=99;const onF=S.foot,px=onF?F.x:bike.position.x,pz=onF?F.z:bike.position.z,py=onF?F.y:bike.position.y,v=onF?F.v:Math.abs(st.v),cr=onF&&(F.sneak||F.mode==='do'||F.mode==='sit'||v<.15);eye.set(px,py+1.5,pz);
 /* björn och räv dyker upp */
 if(!S.run&&dt===0)return mn;const od=S.odo-odo0;for(const d of solo){const T=d.T,far=Math.hypot(T.pos.x-px,T.pos.z-pz);if(d.st!=='borta'&&far>(onF?170:240)&&(d.see||far>330)){d.st='borta';d.g.visible=false}if(d.st==='borta'&&!onF&&od>nxt[d.kind]&&v>2&&!S.camp){if(spawn(d))nxt[d.kind]=od+(d===rav?rb(1500,2900):rb(2400,4200));else nxt[d.kind]=od+60}}
 if(onF){footT+=dt;if(footT>(X.fjarr||55)){footT=0;const d=R()<.68?rav:bjorn;if(d.st==='borta')spawn(d)}}else footT=Math.min(footT,20);
 for(const d of all){if(d.st==='borta')continue;const T=d.T,p=T.pos,dx=p.x-px,dz=p.z-pz,q=Math.hypot(dx,dz);d.q=q;const cq=Math.hypot(p.x-cam.position.x,p.z-cam.position.z);d.g.visible=cq<620;if(!d.g.visible&&d.st!=='flee')continue;d.g.castShadow=cq<60;d.acc+=dt;const every=cq<55?0:cq<120?.032:cq<240?.065:.5;if(d.acc<every)continue;d.dtA=Math.min(d.acc,.1);d.acc=0;if(every===.5&&d.st!=='flee')continue;
  const ren=d.kind==='ren';if(ren)mn=Math.min(mn,q);
  const see=ren?(onF?(S.stilla?6:cr?10:v>2.4?34:20):st.free?36:26):d.kind==='rav'?(onF?(S.stilla?6.5:cr?16:34):60):(onF?(cr?24:48):75),fl=ren?(onF?(cr?2.6:v>2.4?17:8.5):st.free&&v>2?15:v>8?6:0):d.kind==='rav'?(onF?(S.stilla?2:cr?5:v>2.4?20:12):st.free&&v>2?22:v>6?11:5):(onF?(cr?9:v>2.4?24:14):st.free&&v>2?26:v>6?13:7);
  if(d.st==='flee'){d.run-=d.dtA;const V=ren?8.2:d.kind==='rav'?6.6:6.8;T.vt=d.run>0?V*d.fast:d.run>-2.2?(ren?3.2:d.kind==='rav'?2.2:2.2):0;T.ht=d.ha;d.ha+=wrap(Math.atan2(dx,dz)-d.ha)*.25*d.dtA;if(q<fl*.8)d.run=Math.max(d.run,1.4);if(d.run<-2.2&&T.v<.5){d.st='look';d.t=rb(3,6);d.home=[p.x,p.z];d.goal=null;d.dir=d.ha;T.lowT=1}}
  else if(q<fl){flee(d,px,pz);if(d.herd)for(const e of d.herd)if(e!==d&&e.st!=='flee'&&Math.hypot(e.T.pos.x-p.x,e.T.pos.z-p.z)<26&&!(cr&&q>1.6&&R()<.5))setTimeout(()=>{if(e.st!=='flee')flee(e,px,pz,rb(.75,1))},rb(80,700))}
  else if(q<see){/* stannar upp och tittar på dig */const T0=d.watch||(d.watch=t);T.look=eye;T.alertT=1;T.grazeT=0;T.idleLook=null;if(ren){d.st='look';d.t=rb(2,4);T.vt=0;const e=wrap(Math.atan2(-dx,-dz)-T.h);if(Math.abs(e)>1.25&&q<20)T.ht=T.h+clamp(e,-.8,.8);else if(Math.abs(e)<.9)T.ht=T.h}
    else{const w=t-T0;if(w<(d.kind==='rav'?2.6:3.4)){T.vt=0;T.ht=T.h;d.st='look';d.t=1}else{T.alertT=0;d.st='walk';d.t=8;const aw=Math.atan2(dx,dz);d.dir=d.dir+wrap(aw+(d.sd??=R()<.5?.7:-.7)-d.dir)*Math.min(1,d.dtA*.8);T.ht=d.dir;T.vt=d.kind==='rav'?(q<see*.6?2.2:.85):1.12;if(w>5.5)T.look=null;if(w>13)d.watch=t}}}
  else{d.watch=0;T.look=null;T.alertT=0;calm(d,t)}
  steer(d);d.r.step(d.dtA,gh);
  /* andedräkt */if(T.puff&&cq<26&&X.puff&&(X.cold?.()??1)>0){d.r.nose(eye);const f=d.r.face(new V3());X.puff(eye.x,eye.y,eye.z,f.x*.55,f.y*.35,f.z*.55,d.r.A.L*d.r.size);eye.set(px,py+1.5,pz)}
  /* första mötet */if(!ren&&!d.told&&cq<(d.kind==='rav'?60:95)&&q<110){const s=p.clone().project(cam);if(s.z<1&&Math.abs(s.x)<.9){d.told=true;d.see=1;EV.push(d.kind);X.met?.(d.kind,!seen[d.kind]);seen[d.kind]=1}}}
 return mn}
const near=(k,m)=>all.filter(d=>d.kind===k&&d.st!=='borta'&&Math.hypot(d.T.pos.x-cam.position.x,d.T.pos.z-cam.position.z)<m);
/* vilka djur syns i bilden */
const inPic=()=>{const o={};for(const d of all){if(d.st==='borta'||!d.g.visible)continue;const q=d.T.pos.clone().setY(d.T.pos.y+d.r.A.L*.4),m=q.distanceTo(cam.position);if(m>(d.kind==='rav'?70:150)*(50/Math.max(12,cam.fov)))continue;q.project(cam);if(q.z<1&&Math.abs(q.x)<.92&&Math.abs(q.y)<.95)o[d.kind]=(o[d.kind]||0)+1}return o};
return{DS,all,solo,rav,bjorn,H,step,spawn,near,inPic,Dj,flee,mat,nxt}}
