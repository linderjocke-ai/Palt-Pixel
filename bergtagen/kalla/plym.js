/* Svart rök som väller upp ur en motor, ritad platt ovanpå en bild (1280 x 720).
   Allt räknas ut från klockan: samma tid ger alltid samma rök, så filmen och menyn kan dela den utan skarv. */
export function makePlym(){
 const rnd=n=>{let s=Math.imul(n^0x9e3779b9,0x85ebca6b);s^=s>>>13;s=Math.imul(s,0xc2b2ae35);s^=s>>>16;return(s>>>0)/4294967296};
 const V=[];const S=160;
 for(let v=0;v<7;v++){const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),d=x.createImageData(S,S),G=(i,j)=>rnd(v*7919+i*131+j*17+5);
  const nz=(X,Y)=>{const i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j,u=a*a*(3-2*a),w=b*b*(3-2*b);return(G(i,j)*(1-u)+G(i+1,j)*u)*(1-w)+(G(i,j+1)*(1-u)+G(i+1,j+1)*u)*w};
  const f=(X,Y)=>nz(X,Y)*.55+nz(X*2+9,Y*2+4)*.28+nz(X*4+3,Y*4+7)*.17;
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const X=i/S*2-1,Y=j/S*2-1,r=Math.hypot(X,Y),h=f(i/S*4+20,j/S*4+20),k=1-r-(1-h)*.55+.16,a=Math.max(0,Math.min(1,k*3.2)),lj=f(i/S*4+20-.35,j/S*4+20+.30)-h,q=(j*S+i)*4,b=Math.max(0,Math.min(1,.5+lj*2.6-Y*.22+X*.18));
   d.data[q]=16+b*44;d.data[q+1]=17+b*45;d.data[q+2]=20+b*48;d.data[q+3]=255*a*a*(3-2*a)}
  x.putImageData(d,0,0);V.push(c)}
 const N=64,L=6.4;
 /* x,y = motorn i bildens mått, s = skala, k = hur tät röken är (0-1), från = när den börjar */
 return(g,t,x,y,s=1,k=1,från=-1e9)=>{const P=[];for(let i=0;i<N;i++){const u=t/L+i/N,n=Math.floor(u);P.push([u-n,i*977+n*31])}P.sort((a,b)=>b[0]-a[0]);
  for(const[p,n]of P){if(t-p*L<från)continue;const a=rnd(n),b=rnd(n+1),c=rnd(n+2),e=rnd(n+3),up=440*Math.pow(p,.86),by=Math.sin(t*.55+p*4.2)*20*p+Math.sin(t*1.3+p*9+a)*7*p,r=(13+92*Math.pow(p,.82))*(.72+.55*c);
   const X=x+s*(26*p+118*Math.pow(p,1.9)+by+(a-.5)*(9+76*p)),Y=y-s*(up+(b-.5)*34*p),al=k*Math.min(1,p/.035)*(.80-.34*p)*(1-Math.pow(Math.max(0,(p-.24)/.76),1.05));if(al<.004)continue;
   g.save();g.globalAlpha=al;g.translate(X,Y);g.rotate((e-.5)*1.5+(a-.5)*p*2.2);const w=2*r*s;g.drawImage(V[(e*70|0)%7],-w/2,-w/2,w,w);g.restore()}}}
