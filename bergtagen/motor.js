// Motorljudet: 27 slingor från en simulerad 649 cc tvåcylindrig motor (180 graders vevaxel) och en inspelad start.
// Alla slingor startar vid samma vevaxelvinkel och går i takt, så varvtalen glider i varandra utan att låta som två motorer.
const TAB={"av":[[1300,0.13,1.753846],[1900,2.083855,1.768421],[2600,4.05229,1.753846],[3400,6.006145,1.764706],[4300,7.970862,1.75814],[5300,9.929002,1.743396],[6400,11.872404,1.74375],[7700,13.816168,1.745455],[9200,15.761633,1.747826]],"drag":[[1300,17.709478,1.753846],[1900,19.663333,1.768421],[2600,21.631769,1.753846],[3400,23.585624,1.764706],[4300,25.55034,1.75814],[5300,27.508481,1.743396],[6400,29.451882,1.74375],[7700,31.395646,1.745455],[9200,33.341111,1.747826]],"full":[[1300,35.288957,1.753846],[1900,37.242812,1.768421],[2600,39.211247,1.753846],[3400,41.165102,1.764706],[4300,43.129819,1.75814],[5300,45.087959,1.743396],[6400,47.031361,1.74375],[7700,48.975125,1.745455],[9200,50.92059,1.747826]],"start":[52.788435,6.68],"go":[59.568435,3.65]};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
let ready=null;
export const loadMotor=u=>ready??=fetch(u).then(r=>r.arrayBuffer()).then(b=>{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;return new O(1,1,44100).decodeAudioData(b)}).catch(()=>null);
export function makeMotor(x,buf,dest){
  const eq=x.createBiquadFilter();eq.type='lowpass';eq.frequency.value=9000;eq.Q.value=.3;const out=x.createGain();out.gain.value=0;eq.connect(out).connect(dest);const t0=x.currentTime+.05,L=[];
  for(const k of['av','drag','full'])TAB[k].forEach(([rpm,a,d],i)=>{const s=x.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=a;s.loopEnd=a+d;const g=x.createGain();g.gain.value=0;s.connect(g).connect(eq);s.playbackRate.value=1300/rpm;s.start(t0,a);L.push({k,i,rpm,s,g})});
  const R=TAB.full.map(e=>e[0]),clip=(n,v)=>{const s=x.createBufferSource();s.buffer=buf;const g=x.createGain();g.gain.value=v;s.connect(g).connect(dest);s.start(x.currentTime,TAB[n][0],TAB[n][1]);return{s,g,t:x.currentTime,cut(d=.35){const t=x.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,d/3);try{s.stop(t+d*2)}catch{}}}};
  let on=false,st=null,go=null,goT=-9,stT=-9,gear=1,cutT=-9,thr=0,moved=false;
  return{out,
    start(){st?.cut(.1);st=clip('start',1);stT=x.currentTime;moved=false},
    stop(){st?.cut(.2);go?.cut(.2);st=go=null;stT=goT=-9},
    // rpm, gas 0-1, fart m/s, växel, om motorn går, volym
    up(rpm,gas,v,g,run,vol=1){const t=x.currentTime,p=(q,y,c)=>q.setTargetAtTime(y,t,c);
      if(!run){if(on){on=false;this.stop()}p(out.gain,0,.08);return}on=true;
      if(g!==gear){if(v>1.5)cutT=t;gear=g}const sh=t-cutT<.13;thr+=((sh?0:gas)-thr)*.35;
      // riktig inspelning när hojen drar iväg från stillastående
      if(v<.3&&t-stT>2)moved=false;if(!moved&&v>.8){moved=true;if(gas>.05&&t-goT>6&&v<6){go=clip('go',.9);goT=t}if(st&&t-stT<7)st.cut(.6)}
      const tS=t-stT,tG=t-goT;let k=1;if(tS<7)k=moved?sm(0,.5,tS-1.5):sm(4.2,6.4,tS);if(tG<3.6)k=Math.min(k,.30+.70*sm(.9,2.8,tG));
      p(out.gain,vol*k,sh?.03:.07);
      const wA=1-sm(.02,.16,thr),wF=sm(.30,.90,thr),W={av:wA,full:wF,drag:Math.max(0,1-wA-wF)};
      const r=cl(rpm*(1+.0035*Math.sin(t*2.1)+.003*Math.sin(t*5.3+1)+(rpm<1700?.012*Math.sin(t*3.7):0)),1050,10400);let i=0;while(i<R.length-2&&r>R[i+1])i++;const f=cl(Math.log(r/R[i])/Math.log(R[i+1]/R[i]));
      for(const l of L){p(l.s.playbackRate,r/l.rpm,.03);const a=l.i===i?1-f:l.i===i+1?f:0;p(l.g.gain,a*W[l.k],.035)}
      p(eq.frequency,3600+thr*7000+r*.25,.08)}}}
