# Jackan: skulpterad i samma stil, med vikter lånade från den gamla modellen
import sys,os;sys.path.insert(0,'/home/claude/mc/berg');os.chdir('/home/claude/mc/berg')
import numpy as np,base64
from glb import *
from skimage import measure
import fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates
from scipy.interpolate import RegularGridInterpolator as RG
S=.004;xs=np.arange(-.80,.801,S);ys=np.arange(.765,1.655,S);zs=np.arange(-.235,.225,S)
X,Y,Z=[a.astype(np.float32) for a in np.meshgrid(xs,ys,zs,indexing='ij')];A=np.abs(X)
def U(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def cap(a,b,ra,rb):
    a=np.array(a,float);d=np.array(b,float)-a;x=A-a[0];y=Y-a[1];z=Z-a[2];t=np.clip((x*d[0]+y*d[1]+z*d[2])/(d@d),0,1);return np.sqrt((x-d[0]*t)**2+(y-d[1]*t)**2+(z-d[2]*t)**2)-(ra+(rb-ra)*t)
rng=np.random.default_rng(12)
def brus(f,o,g3=(1,1,1)):
    g=rng.random((34,34,34)).astype(np.float32);p=np.stack([(X*f*g3[0]+16+o)%32,(Y*f*g3[1]+3+o)%32,(Z*f*g3[2]+9)%32]);return map_coordinates(g,p,order=1)-.5
K=np.array([# y, halv bredd, framkant, bakkant
[.76,.212,.156,-.160],[.80,.211,.156,-.160],[.86,.208,.156,-.162],[.92,.203,.156,-.163],[1.0,.190,.156,-.158],[1.08,.176,.158,-.146],[1.16,.180,.160,-.142],[1.24,.190,.156,-.152],[1.32,.203,.152,-.172],[1.40,.210,.145,-.183],[1.46,.196,.124,-.182],[1.51,.150,.098,-.168],[1.55,.100,.070,-.120],[1.60,.060,.050,-.07],[1.66,.03,.03,-.03]])
I=lambda c:np.interp(Y.ravel(),K[:,0],K[:,c]).reshape(Y.shape).astype(np.float32)
a=I(1);f=I(2);bk=I(3);zc=(f+bk)/2;b=(f-bk)/2;n=2.45
k=((A/a)**n+(np.abs(Z-zc)/b)**n)**(1/n);tor=(k-1)*np.minimum(a,b)*.92
arm=U(cap((.205,1.443,-.060),(.466,1.437,-.066),.0715,.0590),cap((.466,1.437,-.066),(.742,1.439,-.063),.0590,.0455),.018)
veck=.0050*np.sin((A-.466)*118+Z*22)*np.exp(-((A-.466)/.060)**2)+.0042*np.sin((A-.650)*105+Y*30)*np.exp(-((A-.665)/.050)**2)+.0035*np.sin((A-.27)*80)*np.exp(-((A-.285)/.05)**2)
arm=arm+veck
axel=cap((.075,1.476,-.046),(.205,1.447,-.060),.070,.0730)
d=U(U(tor,axel,.035),arm,.030)
d=d+brus(11,1)*.0125+brus(24,4)*.0040
# muddar, fåll och söm
mudd=np.maximum(np.sqrt((Y-1.439)**2+(Z+.063)**2)-.0510,np.abs(A-.737)-.019);d=U(d,mudd,.004)
fall=np.maximum(tor-.0055,np.abs(Y-.803)-.022);d=U(d,fall,.004)
d=np.maximum(d,.806-Y)
# krage: hög, står ut från halsen
ky=Y+.24*(Z+.01)*ss(-.02,.10,Z)*1.0
kr=np.sqrt((A/1.0)**2+((Z-.003)/1.12)**2);R=.0800-.030*(ky-1.52);kk=np.abs(kr-R)-.0075;kk=np.maximum(kk,np.maximum(1.475-Y,ky-1.604+.010*np.sin(np.arctan2(X,Z)*5)))
halsh=np.maximum(np.sqrt(A**2+((Z-.003)/1.12)**2)-.0715,1.485-Y)
krage=kk;d=np.minimum(U(d,np.maximum(kr-.078,np.maximum(1.45-Y,Y-1.515)),.02),krage)
hals=np.maximum(np.sqrt(A**2+((Z-.003)/1.12)**2)-(.0725-.030*(ky-1.52)),1.505-Y);d=np.maximum(d,-hals)
# framkant: slå och dragkedja
fz=np.maximum(np.maximum(A-.0165,np.abs(Y-1.19)-.385),-Z)
d2=d
zip_=np.maximum(np.maximum(d-.0085,A-.0062),np.maximum(np.abs(Y-1.18)-.365,-Z+.02))
drag=np.maximum(np.maximum(d-.0165,A-.0062),np.maximum(np.abs(Y-1.527)-.017,-Z+.02))
# axelok: en extra tyglapp över axlarna
ok=np.maximum(d-.0050,np.maximum(1.388+.10*np.clip(A-.12,0,1)-Y,A-.232))
ok=np.maximum(ok,np.where(Z>0,1.418-Y,-1))
band=np.maximum(d-.0042,np.abs(A-.375)-.014);band2=np.maximum(d-.0042,np.abs(A-.420)-.0075)
fick=np.maximum(d-.0060,np.maximum(np.abs(A-.108)-.050,np.abs(Y-.945+.10*(A-.108))-.0125));fick=np.maximum(fick,-Z+.02)
delar_=[d2,ok,fick]
allt=np.minimum.reduce(delar_)
allt=np.maximum(allt,A-.757)
hal=np.maximum(np.sqrt((Y-1.439)**2+(Z+.063)**2)-.034,.735-A);allt=np.maximum(allt,-hal)
for q in(0,-1):allt[q]=1;allt[:,q]=1;allt[:,:,q]=1
v,f,_,_=measure.marching_cubes(allt,0,spacing=(S,S,S));v=v+np.array([xs[0],ys[0],zs[0]])
v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=int(sys.argv[1]) if len(sys.argv)>1 else 5200,agg=6)
C=v2[f2].mean(1);ip=lambda F:RG((xs,ys,zs),F,bounds_error=False,fill_value=1.)(C)
k=np.stack([ip(d2)]+[ip(q)-.0009 for q in delar_[1:]],1).argmin(1)
nr=np.cross(v2[f2[:,1]]-v2[f2[:,0]],v2[f2[:,2]]-v2[f2[:,0]]);nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-9
m=(np.abs(C[:,0])<.12)&(C[:,1]<1.3)
if (nr[m,2]*C[m,2]).mean()<0:f2=f2[:,::-1]
# remsor som följer ytan: dragkedja, slå, kläpp och ärmband
gi=RG((xs,ys,zs),np.minimum(d2,ok),bounds_error=False,fill_value=1.)
NV=[v2];NF=[f2];NK=[k];nv=len(v2)
def lagg(vv,ff,kk):
    global nv
    vv=np.array(vv,np.float32);ff=np.array(ff);NV.append(vv);NF.append(ff+nv);NK.append(np.full(len(ff),kk));nv+=len(vv)
def fram(x,y):
    t=np.linspace(.215,.0,130);q=gi(np.stack([np.full(130,x),np.full(130,y),t],1));h=np.argmax(q<0);return t[h] if q[h]<0 else 0
def remsa(y0,y1,n,w,o,kk):
    vv=[];ff=[]
    for a_ in range(n+1):
        y=y0+(y1-y0)*a_/n;z=max(fram(e*w*1.15,yy_) for e in(-1,0,1) for yy_ in(y-.012,y,y+.012));
        for x_,z_ in((-w,z-.006),(-w,z+o),(w,z+o),(w,z-.006)):vv.append((x_,y,z_))
    for a_ in range(n):
        for q in range(3):b_=a_*4+q;ff+=[(b_,b_+1,b_+5),(b_,b_+5,b_+4)]
    e=n*4;ff+=[(e,e+1,e+2),(e,e+2,e+3),(0,2,1),(0,3,2)];ff=[(p,r_,q) for p,q,r_ in ff];lagg(vv,ff,kk)
remsa(.800,1.548,17,.0190,.0045,6);remsa(.812,1.500,17,.0062,.0085,3);remsa(1.497,1.532,2,.0072,.0150,4);remsa(1.462,1.499,2,.0050,.0125,4)
def ring(x0,x1,o,kk,e):
    M=14;vv=[];ff=[]
    for x_,o_ in((x0,-.004),(x0,o),(x1,o),(x1,-.004)):
        for a_ in range(M):
            t=a_/M*2*np.pi;rr_=np.linspace(.11,.02,110);q=gi(np.stack([np.full(110,e*x_),1.439+rr_*np.sin(t),-.063+rr_*np.cos(t)],1));R_=rr_[np.argmax(q<0)]+o_;vv.append((e*x_,1.439+R_*np.sin(t),-.063+R_*np.cos(t)))
    for s_ in range(3):
        for a_ in range(M):
            p=s_*M+a_;q=s_*M+(a_+1)%M;t=[(p,q,q+M),(p,q+M,p+M)];ff+=t if e<0 else [(u,w_,v_) for u,v_,w_ in t]
    lagg(vv,ff,kk)
# fållen: ett rent band runt nederkanten
M=40;vv=[];ff=[]
for y,o_ in((.776,-.014),(.776,.0050),(.834,.0065),(.834,-.010)):
    for a_ in range(M):
        t=a_/M*2*np.pi;rr_=np.linspace(.24,.04,160);q=gi(np.stack([rr_*np.sin(t),np.full(160,max(y,.818)),rr_*np.cos(t)*.86],1));R_=rr_[np.argmax(q<0)]+o_;vv.append((R_*np.sin(t),y,R_*np.cos(t)*.86))
for s_ in range(3):
    for a_ in range(M):
        p=s_*M+a_;q=s_*M+(a_+1)%M;ff+=[(p,q,q+M),(p,q+M,p+M)]
lagg(vv,ff,7)
for e in(-1,1):ring(.306,.336,.0050,5,e);ring(.354,.368,.0045,5,e)
v2=np.concatenate(NV);f2=np.concatenate(NF);k=np.concatenate(NK);C=v2[f2].mean(1)
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255
F=['#7d4630','#713e2b','#6a3a28','#c89f45','#8b8986','#4d2a1f','#744030','#673725'];al=np.array([hx(F[i]) for i in k])
inn=(np.hypot(C[:,0],(C[:,2]-.003)/1.12)<.0735-.03*(C[:,1]-1.52))&(C[:,1]>1.50)&(k<3);al[inn]=hx('#4a291e')
mu=np.abs(C[:,0])>.717;al[mu]=hx('#65382a');fa=(C[:,1]<.826)&(np.abs(C[:,0])<.25);fa&=k<3;al[fa]=hx('#6a3b2a')
al*=(1+(np.random.default_rng(3).random(len(C))-.5)*np.where(k<3,.10,.04))[:,None]
# vikter
D=delar();src=[D[q] for q in D if 'jacket' in q];P0=np.concatenate([q[0] for q in src]);J0=np.concatenate([q[2] for q in src]);W0=np.concatenate([q[3] for q in src]).astype(float)
if W0.max()>1.5:W0/=W0.max()
names=[J['nodes'][i]['name'] for i in J['skins'][0]['joints']];nj=len(names)
full=np.zeros((len(P0),nj));
for c in range(4):np.add.at(full,(np.arange(len(P0)),J0[:,c].astype(int)),W0[:,c])
dd,ii=cKDTree(P0).query(v2,k=6);w=1/(dd+.004)**2;w/=w.sum(1,keepdims=True);W=(full[ii]*w[...,None]).sum(1)
nk=names.index('DEF-neck');s3=names.index('DEF-spine.003');kv=ss(1.505,1.575,v2[:,1])*(np.abs(v2[:,0])<.115);t=np.zeros_like(W);t[:,nk]=.62;t[:,s3]=.38;W=W*(1-kv[:,None])+t*kv[:,None]
hf=names.index('DEF-hips');hv=(1-ss(.84,.97,v2[:,1]))*(np.abs(v2[:,0])<.26)*.82;t=np.zeros_like(W);t[:,hf]=1;W=W*(1-hv[:,None])+t*hv[:,None]
o=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,o,1);ww/=ww.sum(1,keepdims=True)
bs=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
P=np.round((v2-[0,1.2,0])*38000).astype(np.int16)
open('src/jacka.js','w').write('// Pilotens jacka, byggd av huvud/jacka.py\nconst b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;\nexport const JACKA={y0:1.2,s:1/38000,p:new Int16Array(b("'+bs(P)+'")),i:new Uint16Array(b("'+bs(f2.astype(np.uint16))+'")),c:new Uint8Array(b("'+bs(np.round(np.clip(al,0,1)*255).astype(np.uint8))+'")),k:new Uint8Array(b("'+bs(k.astype(np.uint8))+'")),si:new Uint8Array(b("'+bs(o.astype(np.uint8))+'")),sw:new Uint8Array(b("'+bs(np.round(ww*255).astype(np.uint8))+'")),namn:'+str(names)+'};\n')
print(len(v2),len(f2),np.bincount(k,minlength=8))
