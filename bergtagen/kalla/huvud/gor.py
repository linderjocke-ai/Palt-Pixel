# Pilotens huvud: skulpterat som avståndsfält, sedan slipat till stora fasetter
import numpy as np,base64,json
from skimage import measure
import fast_simplification as fs
S=.00125;Y0=1.70
xs=np.arange(-.100,.1001,S);ys=np.arange(-.185,.110,S);zs=np.arange(-.100,.150,S)
X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij',sparse=False);X=X.astype(np.float32);Y=Y.astype(np.float32);Z=Z.astype(np.float32);A=np.abs(X)
def el(c,r,rot=None,sym=True):
    x=(A if sym else X)-c[0];y=Y-c[1];z=Z-c[2]
    if rot:
        a,ax=rot;co,si=np.cos(a),np.sin(a)
        if ax=='x':y,z=y*co+z*si,-y*si+z*co
        if ax=='y':x,z=x*co+z*si,-x*si+z*co
        if ax=='z':x,y=x*co+y*si,-x*si+y*co
    k=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2);g=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-9;return k*(k-1)/g
def cap(a,b,ra,rb=None,sx=1,sy=1,sz=1):
    rb=ra if rb is None else rb;a=np.array(a,float);b=np.array(b,float);d=(b-a)/np.array([sx,sy,sz]);x=(A-a[0])/sx;y=(Y-a[1])/sy;z=(Z-a[2])/sz;t=np.clip((x*d[0]+y*d[1]+z*d[2])/(d@d),0,1);return (np.sqrt((x-d[0]*t)**2+(y-d[1]*t)**2+(z-d[2]*t)**2)-(ra+(rb-ra)*t))*min(sx,sy,sz)
def U(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def SUB(a,b,k):return -U(-a,b,k)
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
rng=np.random.default_rng(4)
def brus(f,o):
    from scipy.ndimage import map_coordinates
    g=rng.random((24,24,24)).astype(np.float32);p=np.stack([(X*f+9+o)%22,(Y*f+9)%22,(Z*f+9)%22]);return map_coordinates(g,p,order=1)-.5
# --- skallen
d=el((0,.046,.000),(.078,.090,.098))
d=U(d,el((0,-.016,.048),(.0605,.080,.066)),.022)            # ansiktets block
d=U(d,cap((.058,-.040,.004),(.021,-.094,.092),.0165,.0135),.020)  # käklinjen
d=U(d,el((0,-.097,.098),(.0235,.0165,.0165)),.013)              # hakan
d=U(d,el((0,-.066,.092),(.030,.022,.022)),.014)                 # munpartiet
d=U(d,el((.0425,-.018,.0775),(.0215,.0125,.0170),(.45,'y')),.018) # kindbenen
d=SUB(d,el((.057,-.056,.084),(.013,.018,.010)),.026)            # insjunkna kinder
d=U(d,cap((.007,.0205,.1135),(.0490,.0265,.0885),.0100,.0085),.008)  # ögonbrynsbågen
d=SUB(d,el((.0305,.0055,.118),(.0190,.0118,.0165)),.007)        # ögonhålorna
d=SUB(d,el((.061,.020,.070),(.012,.022,.022)),.014)             # tinningarna
# näsan: rak rygg, tydlig spets, vingar
n=cap((0,.015,.1120),(0,-.027,.1330),.0070,.0088,1.0,1,1);n=U(n,el((0,-.0325,.1330),(.0112,.0092,.0112)),.006);n=U(n,el((.0108,-.0360,.1205),(.0070,.0072,.0112)),.009)
n=U(n,cap((.004,.004,.106),(.015,-.032,.110),.007,.009),.010);n=SUB(n,el((.0062,-.0445,.1255),(.0038,.0035,.0062)),.002)
d=U(d,n,.0095)
# öron
o=el((.0800,-.004,-.006),(.0085,.0290,.0175),(-.22,'x'));o=U(o,cap((.070,-.012,.000),(.080,-.012,-.004),.010),.008);o=SUB(o,el((.0880,-.001,-.001),(.0068,.0175,.0095),(-.22,'x')),.003);utan=d;d=U(d,o,.005)
# ögonlock runt ögat
E=(.0300,.0051,.0911);R=.0150
eb=np.sqrt((A-E[0])**2+(Y-E[1])**2+(Z-E[2])**2)
ut=(A-E[0])
ov=.0042-ut*.12 ;ne=-.0052+ut*.05
lock=np.maximum(np.maximum(eb-(R+.0034),-(eb-(R-.004))),np.minimum(np.minimum((Y-E[1])-ne,ov-(Y-E[1]))*1.0,(Z-E[2]-.004)))
d=np.maximum(d,-(eb-(R+.0004))*1.0) if False else SUB(d,np.maximum(eb-(R+.0004),-(Z-E[2]+.002)),.0015)
d=U(d,lock,.0022)
d=U(d,cap((.0165,.0152,.1090),(.0440,.0150,.0985),.0030,.0034),.005)   # veck över ögat: bister blick
# hals
hals=cap((0,-.055,-.014),(0,-.21,-.026),.0530,.0560);hals=U(hals,cap((.030,-.050,-.005),(.014,-.175,.028),.011),.012);d=U(d,hals,.016)
hud=d;hud_u=U(utan,hals,.016)
# läppar
l1=U(cap((0,-.0625,.1165),(.0125,-.0638,.1110),.0040,.0032),cap((.0125,-.0638,.1110),(.0235,-.0685,.1010),.0032,.0012),.002);l2=cap((0,-.0735,.1160),(.0170,-.0712,.1075),.0052,.0028)
lapp=U(l1,l2,.0006);lapp=SUB(lapp,el((0,-.0675,.122),(.026,.0009,.010)),.0010);d=U(d,lapp,.0022)
# bryn: tjocka, sneda in mot näsan
bryn=U(cap((.0115,.0195,.1215),(.0290,.0265,.1165),.0046,.0050,1,1,.62),cap((.0290,.0265,.1165),(.0500,.0215,.0935),.0050,.0028,1,1,.75),.003)
# skägget: en egen volym utanpå käken med skarp kant mot kinden
z=Z;y=Y
ov_=np.interp(z.ravel(),[-.02,.000,.012,.026,.040,.060,.078,.092,.12],[.030,.030,.012,-.012,-.030,-.043,-.0500,-.0500,-.0500]).reshape(z.shape).astype(np.float32)
zon=ov_-y                                         # under övre kanten
zon=np.minimum(zon,z+.012+np.clip(-.06-y,0,1)*.0) # framför örat
zon=np.minimum(zon,y+.128-ss(.02,.09,z)*.0)
zon=np.minimum(zon,(z-(-.02))-(np.clip(-.062-y,0,1)*1.35))         # undersidan av käken
mun=el((0,-.0705,.112),(.0225,.0110,.030));zon=np.minimum(zon,mun)      # fritt runt läpparna
mus=np.minimum(np.minimum(-.0452-y-.10*A,y+.0600+.35*np.clip(A-.010,0,1)),.033-A);mus=np.minimum(mus,z-.080)  # mustaschen
b1=brus(62,1)
tj=.0052+.0050*ss(-.055,-.105,y)*ss(.02,.08,z)+b1*.0085
sk=np.maximum(hud_u-tj,-(zon))
sk2=np.maximum(U(hud_u,lapp-.002,.006)-(.0072*ss(-.0440,-.0530,y)+b1*.004-.10*np.clip(A-.020,0,1)),-(mus))
skagg=U(sk,sk2,.006)
allt=np.minimum(np.minimum(d,skagg),bryn)
allt=np.maximum(allt,Y-.062)   # det som göms under mössan tas bort
allt[[0,-1]]=1;allt[:,[0,-1]]=1;allt[:,:,[0,-1]]=1
v,f,_,_=measure.marching_cubes(allt,0,spacing=(S,S,S));v=v+np.array([xs[0],ys[0],zs[0]])
import sys
N=int(sys.argv[1]) if len(sys.argv)>1 else 5200
# ansiktet får små ytor, resten stora: två varv med olika hårdhet
v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=N,agg=4)
# färg per yta: vilken del ligger närmast?
from scipy.interpolate import RegularGridInterpolator as RG
C=v2[f2].mean(1);ip=lambda F:RG((xs,ys,zs),F,bounds_error=False,fill_value=1.)(C)
q=np.stack([ip(hud),ip(lapp)-.0004,ip(bryn)-.0006,ip(skagg)-.0003],1);k=q.argmin(1)
nr=np.cross(v2[f2[:,1]]-v2[f2[:,0]],v2[f2[:,2]]-v2[f2[:,0]]);nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-9
if ((nr*C)[:, [0,2]].sum(1)).mean()<0:f2=f2[:,::-1];nr=-nr
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255
rr=np.random.default_rng(9).random(len(C));al=np.zeros((len(C),3))
hy=np.array([hx('#cf9c80')]*len(C));a=abs(C[:,0]);yy=C[:,1];zz=C[:,2]
def bl(c,w):
    global hy;w=np.clip(w,0,1)[:,None];hy=hy*(1-w)+hx(c)*w
bl('#c47b63',.55*np.exp(-(((a-.040)/.016)**2+((yy+.022)/.016)**2))*(zz>.05));bl('#bd6b55',.75*np.exp(-((a/.013)**2+((yy+.034)/.010)**2))*(zz>.11));bl('#b9745e',.6*np.exp(-(((a-.080)/.012)**2+((yy)/.03)**2)))
bl('#a87661',.55*np.exp(-(((a-.030)/.017)**2+((yy-.004)/.010)**2))*(zz>.07));bl('#b98a70',.5*(yy<-.10))
al[:]=hy;al[k==1]=hx('#a9614f');al[k==2]=hx('#3f281b');al[k==3]=hx('#4f3626')
al*=(1+(rr-.5)*np.where(k==3,.26,np.where(k==2,.14,.075)))[:,None]
g=v2.copy();g[:,1]+=Y0
print(len(v2),len(f2),np.bincount(k,minlength=4),g.min(0),g.max(0))
P=np.round(g*20000).astype(np.int16) if False else np.round((g-[0,Y0,0])*160000).astype(np.int16)
bs=lambda a:base64.b64encode(a.tobytes()).decode()
open('/home/claude/mc/berg/src/huvud.js','w').write('// Pilotens huvud, byggt av huvud/gor.py\nconst b=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;\nexport const HUVUD={y0:'+str(Y0)+',s:1/160000,p:new Int16Array(b("'+bs(P)+'")),i:new Uint16Array(b("'+bs(f2.astype(np.uint16))+'")),c:new Uint8Array(b("'+bs(np.round(np.clip(al,0,1)*255).astype(np.uint8))+'")),k:new Uint8Array(b("'+bs(k.astype(np.uint8))+'"))};\n')
