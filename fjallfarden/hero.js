// Föraren: rörelser ur Quaternius Universal Animation Library (CC0), plus grepp och markkontakt med invers kinematik
export function makeHero(THREE,gltf,patch){
const V3=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4,v3=(x,y,z)=>new V3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const g=new THREE.Group();g.add(gltf.scene);const B={},mesh={},mats={};
gltf.scene.traverse(o=>{if(o.isBone)B[o.name.replace('DEF-','')]=o;if(o.isMesh){let n=o;while(n&&!/^(body|head|beanie|helmet|pack)/.test(n.name))n=n.parent;const k=/^(body|head|beanie|helmet|pack)/.exec(n.name)[0];(mesh[k]??=[]).push(o);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;
  if(!mats[o.material.name]){const m=mats[o.material.name]=o.material;if(m.name==='helmet'){m.roughness=.22}const cl=/jacket|pants|reflect/.test(m.name);patch(m,{amb:1.3,key:'hero'+(cl?m.name:''),vp:cl?'varying vec3 vL;':'',v:cl?'vL=position;':'',fp:cl?`varying vec3 vL; float hq;
  float ln(float d,float w){ return smoothstep(w,w*.35,abs(d)); }
  float box2(vec2 p,vec2 b){ vec2 d=abs(p)-b; return max(d.x,d.y); }`:'',f:cl?`{ vec3 q=vL; float ax=abs(q.x),arm=smoothstep(.205,.235,ax)*step(1.05,q.y); vec2 uv=arm>.5?vec2(q.x*1.,atan(q.y-1.42,q.z)*.06):vec2(atan(q.x,q.z)*.16,q.y);
   float n0=texture2D(uNoise,uv*vec2(1.3,2.1)+.2).r,n1=texture2D(uNoise,arm>.5?uv*vec2(5.2,2.2):uv*vec2(1.7,5.6),2.).g,n2=texture2D(uNoise,uv*38.).g,n3=texture2D(uNoise,uv*9.,1.).g; hq=n1*.0060+(n3*.0012+n2*.00012)*(1.-smoothstep(.0008,.0032,fwidth(q.y)+fwidth(q.x)*.5)); float se=0.,st=0.;
   ${/jacket/.test(m.name)?`if(arm<.5){ float bk=step(q.z,0.); float d=ax-.112-.02*sin((q.y-.9)*4.); float a=ln(d,.0045)*step(q.y,1.30); se=max(se,a*bk); st=max(st,ln(abs(d)-.007,.0016)*step(q.y,1.30)*bk);
     se=max(se,ln(q.y-.885,.004)); st=max(st,ln(q.y-.893,.0016)); float P=box2(vec2(ax-.098,q.y-1.01),vec2(.060,.066)); float fl=box2(vec2(ax-.098,q.y-1.062),vec2(.064,.026)); float fr=1.-bk; se=max(se,max(ln(P,.004),ln(fl,.005))*fr); st=max(st,ln(P+.007,.0016)*fr); hq+=(smoothstep(.003,-.003,P)*.004+smoothstep(.002,-.002,fl)*.004)*fr;
     float B=box2(vec2(ax,q.y-.985),vec2(.150,.060)); float bf=box2(vec2(ax,q.y-1.035),vec2(.155,.022)); se=max(se,max(ln(B,.004),ln(bf,.005))*bk); st=max(st,ln(B+.007,.0016)*bk); hq+=(smoothstep(.003,-.003,B)*.004+smoothstep(.002,-.002,bf)*.0045)*bk; }
    else { se=max(se,ln(ax-.222,.005)); st=max(st,ln(ax-.231,.0016)); se=max(se,ln(ax-.700,.004)); float el=box2(vec2(ax-.465,(q.y-1.42)*1.),vec2(.062,.05))*step(q.z,0.); se=max(se,ln(el,.004)*step(q.z,0.)); st=max(st,ln(el+.007,.0016)*step(q.z,0.)); }
    se=max(se,ln(q.y-1.300,.004)*step(ax,.335));`:`float K=box2(vec2(ax-.105,q.y-.50),vec2(.055,.085)); float fr=step(0.,q.z); se=max(se,ln(K,.004)*fr); st=max(st,ln(K+.007,.0016)*fr); hq+=smoothstep(.003,-.003,K)*.003*fr; se=max(se,ln(q.z,.004)*step(.1,ax));`}
   float fd=1.-smoothstep(.0012,.0060,fwidth(q.y)+fwidth(q.x)*.5); hq-=se*.0022; hq*=mix(.8,1.,fd); diffuseColor.rgb*=1.12*(.80+.40*n0)*mix(1.,.80+.4*n2,fd)*(1.-.52*se); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.33,.31),st*step(.42,fract((q.y+q.x+q.z)*110.))*.55*fd); diffuseColor.rgb*=.86+.30*(1.-abs(n1-.5)*2.)*.8; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.175,.145),smoothstep(.55,.72,n3*.5+n0*.5)*.22); diffuseColor.rgb*=1.-.35*uWet; }`:'',fn:cl?'normal=bumpH(normal,-vViewPosition,hq);':'',fr:'roughnessFactor=mix(roughnessFactor,roughnessFactor*.5,uWet*.8);'})}o.material=mats[o.material.name]}});
g.updateMatrixWorld(true);
const W0={},L0={},P0={};for(const n in B){W0[n]=B[n].getWorldQuaternion(new Q());L0[n]=B[n].quaternion.clone();P0[n]=B[n].getWorldPosition(new V3())}
let res=v3(0,0,0);const errs={},F0={};const C0={};for(const n in B)C0[n]={q:B[n].quaternion.clone(),p:B[n].position.clone()};const mixer=new THREE.AnimationMixer(gltf.scene),act={};for(const c of gltf.animations){const a=act[c.name]=mixer.clipAction(c);a.play();a.paused=true;a.weight=0}
const dur=n=>act[n].getClip().duration;
// blanda rörelser: [['Walk_Loop', tid, vikt], …]
function pose(list){for(const k in act)act[k].weight=0;for(const[n,t,w]of list){const a=act[n],d=dur(n);a.time=/_Loop|Fixing/.test(n)?((t%d)+d)%d:clamp(t,0,d-.001);a.weight+=w}for(const n in B){B[n].quaternion.copy(C0[n].q);B[n].position.copy(C0[n].p)}mixer.update(0);for(const n in B){C0[n].q.copy(B[n].quaternion);C0[n].p.copy(B[n].position)}g.updateMatrixWorld(true);for(const e of['L','R'])F0[e]={p:wp('foot'+e),q:wq('foot'+e)}}
const wq=n=>B[n].getWorldQuaternion(new Q()),wp=n=>B[n].getWorldPosition(new V3());
const setQ=(n,q)=>{const b=B[n];b.quaternion.copy(b.parent.getWorldQuaternion(new Q()).invert().multiply(q));b.updateMatrixWorld(true)};
const turn=(n,ax,a)=>setQ(n,new Q().setFromAxisAngle(ax,a).multiply(wq(n)));
const gq=()=>g.getWorldQuaternion(new Q()),dir=(x,y,z)=>v3(x,y,z).applyQuaternion(gq()),at=(x,y,z)=>g.localToWorld(v3(x,y,z));
const moveHips=d=>{const b=B.hips,p=wp('hips').add(d);b.position.copy(b.parent.worldToLocal(p));b.updateMatrixWorld(true)};
const bend=(a,k=[.3,.35,.35])=>{const ax=dir(1,0,0);['spine.001','spine.002','spine.003'].forEach((n,i)=>turn(n.replace('.',''),ax,a*k[i]))};
const len=(a,b)=>P0[a].distanceTo(P0[b]);
function limb(u,l,e,t,pole,qe){const S=wp(u),l1=len(u,l),l2=len(l,e),n=t.clone().sub(S);let d=n.length();n.normalize();d=clamp(d,Math.abs(l1-l2)+.02,(l1+l2)*.997);const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),pp=pole.clone().addScaledVector(n,-pole.dot(n)).normalize(),mid=S.clone().addScaledVector(n,x).addScaledVector(pp,h),end=S.clone().addScaledVector(n,d);
  setQ(u,new Q().setFromUnitVectors(wp(l).sub(S).normalize(),mid.clone().sub(S).normalize()).multiply(wq(u)));setQ(l,new Q().setFromUnitVectors(wp(e).sub(wp(l)).normalize(),end.clone().sub(wp(l)).normalize()).multiply(wq(l)));if(qe)setQ(e,qe);res=t.clone().sub(end);return t.distanceTo(end)}
const HF={L:v3(1,0,0),R:v3(-1,0,0)},bas=(x,y,z)=>new Q().setFromRotationMatrix(new M4().makeBasis(x,y,z));
const hb={};for(const s of['L','R']){const f=HF[s],p=v3(0,-1,0),th=v3(0,0,1),q0=W0['hand'+s];const rh=s==='L'?bas(f,p.clone().negate(),th):bas(f.clone().negate(),p.clone().negate(),th);hb[s]=rh.invert().multiply(q0)}
// handens läge: th = tumriktning (föremålets axel), palm = åt vilket håll handflatan vetter
function handQ(s,th,palm){th=th.clone().normalize();const p=palm.clone().addScaledVector(th,-palm.dot(th)).normalize();const f=s==='L'?th.clone().cross(p):p.clone().cross(th);const q=(s==='L'?bas(f,p.clone().negate(),th):bas(f.clone().negate(),p.clone().negate(),th)).multiply(hb[s]);return{q,f,p,th}}
function curl(s,a,o={}){const sg=s==='L'?-1:1,ax=v3(0,0,sg);for(const n of['f_index','f_middle','f_ring','f_pinky']){const k=o[n]??1;for(const[i,w]of[['01',.95],['02',1.15],['03',.8]]){const b=n+i+s;if(!B[b])continue;const pn=B[b].parent.name.replace('DEF-','');B[b].quaternion.copy(W0[pn]).invert().multiply(new Q().setFromAxisAngle(ax,a*w*k)).multiply(W0[b])}}
  const ta=o.thumb??a;for(const[i,x,y]of[['01',.55,.55],['02',.45,.35],['03',.5,.2]]){const b='thumb'+i+s,pn=B[b].parent.name.replace('DEF-','');const e=new Q().setFromAxisAngle(v3(0,1,0),(s==='L'?1:-1)*-ta*y).multiply(new Q().setFromAxisAngle(ax,ta*x));B[b].quaternion.copy(W0[pn]).invert().multiply(e).multiply(W0[b])}B['hand'+s].updateMatrixWorld(true)}
/* grepp: c = föremålets mitt vid handen, r = radie */
function grip(s,c,th,palm,r=.012,o={}){const h=handQ(s,th,palm);const wr=c.clone().addScaledVector(h.f,-(o.reach??.088)).addScaledVector(h.p,-(r+.016));const pole=o.pole||dir(s==='L'?.8:-.8,-.7,-.35);const err=limb('upper_arm'+s,'forearm'+s,'hand'+s,wr,pole,null);
  // låt underarmen följa med halva handledens vridning
  const fa=wq('forearm'+s),ax=wp('hand'+s).sub(wp('forearm'+s)).normalize();const want=h.q,neutral=fa.clone().multiply(W0['forearm'+s].clone().invert()).multiply(W0['hand'+s]),d=want.clone().multiply(neutral.invert()),pr=v3(d.x,d.y,d.z).dot(ax);let tw=2*Math.atan2(pr,d.w);tw=Math.atan2(Math.sin(tw),Math.cos(tw));turn('forearm'+s,ax,tw*.55);setQ('hand'+s,h.q);errs[s]=err;curl(s,o.curl??clamp(1.42-r*13,.25,1.45),o.fingers);return err}
function foot(s,p,o={}){const q=o.q||g.getWorldQuaternion(new Q()).multiply(new Q().setFromAxisAngle(v3(0,1,0),(s==='L'?1:-1)*(o.out??.12))).multiply(new Q().setFromAxisAngle(v3(1,0,0),o.pitch||0)).multiply(W0['foot'+s]);limb('thigh'+s,'shin'+s,'foot'+s,p,o.pole||dir(s==='L'?.18:-.18,.1,1),q)}
// anpassa fötterna efter marken där figuren står
const foots=()=>{for(const e of['L','R'])limb('thigh'+e,'shin'+e,'foot'+e,F0[e].p,dir(e==='L'?.15:-.15,.1,1),F0[e].q)};
function plant(ground){const y0=g.getWorldPosition(new V3()).y;let lo=0;for(const e of['L','R']){const f=F0[e],dy=ground(f.p.x,f.p.z)-y0;f.p.y+=dy;lo=Math.min(lo,dy)}if(lo<0)moveHips(v3(0,lo,0));foots()}
/* sträcker sig: flyttar höften och böjer ryggen tills båda händerna når, med fötterna kvar på marken */
function reach(list,o={}){let tot=0;const mx=o.max??.42;for(let n=0;n<7;n++){let D=v3(0,0,0),c=0,m=0;for(const a of list){const e=grip(...a);if(e>.004){D.add(res);c++;m=Math.max(m,e)}}if(!c||tot>mx)break;D.multiplyScalar(1/c);const q=Math.min(D.length()*.62,mx-tot+.001);tot+=q;moveHips(D.clone().normalize().multiplyScalar(q));bend(Math.min(.16,m*.7));foots()}}
function look(p,w=1,mx=1.1){const n=wp('head'),q=wq('head'),fwd=v3(0,0,1).applyQuaternion(q.clone().multiply(W0.head.clone().invert())),t=p.clone().sub(n).normalize();const a=Math.min(fwd.angleTo(t),mx)*w;if(a<.001)return;const ax=fwd.clone().cross(t).normalize();turn('neck',ax,a*.4);turn('head',ax,a*.6)}
const mouth=()=>v3(0,.088,.118).applyQuaternion(wq('head').multiply(W0.head.clone().invert())).add(wp('head'));
const straight=l=>{for(const n of l)B[n].quaternion.copy(L0[n]);g.updateMatrixWorld(true)};
// naturlig gångfart mätt på fotens rörelse mot marken
function speed(n){let s=0,c=0,last=null;const N=48,d=dur(n);for(let i=0;i<=N;i++){pose([[n,i/N*d*.999,1]]);const p=g.worldToLocal(wp('footL'));if(last&&p.y<.125&&p.z<last.z){s+=last.z-p.z;c+=d/N}last=p}return c?s/c:1}
const vis=o=>{for(const k in mesh)for(const m of mesh[k])m.visible=k==='body'?o.body!==false:!!o[k]};
const gloves=on=>{mats.hands.color.set(on?'#070708':'#b48a74');mats.hands.roughness=on?.55:.6};
const sWalk=speed('Walk_Loop'),sCrouch=speed('Crouch_Fwd_Loop'),sJog=speed('Jog_Fwd_Loop'),sSprint=speed('Sprint_Loop');
return{errs,g,B,W0,P0,pose,dur,wq,wp,setQ,turn,dir,at,moveHips,bend,limb,grip,curl,foot,plant,reach,look,mouth,straight,vis,gloves,sWalk,sCrouch,sJog,sSprint,mats,mesh}}
