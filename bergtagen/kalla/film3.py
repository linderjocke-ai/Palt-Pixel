# öppningen v18: 12 s svart med titel, motor, nödanrop och radiosprak, sedan kraschklippet med pilotens sista ord. Sist i filen ligger kraschen en gång till utan röst (när man trycker på start)
import subprocess,numpy as np,cv2,wave,parselmouth as P
from parselmouth.praat import call
from scipy.signal import butter,sosfilt,resample_poly
U='/mnt/user-data/uploads/';C=U+'127a5b0c-6487.mp4';D=U+'bcb1bacc-6489.mp4';SR=48000;R=np.random.default_rng(9)
SV=288;KL=239;FR=18;S0,S1=65,182;n=SV+KL+FR+S1-S0;T0=SV/24;TF=(SV+KL+FR)/24
def las(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2)
bp=lambda x,a,b,o=3:sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
rms=lambda x:np.sqrt(np.mean(x[np.abs(x)>np.abs(x).max()*.05]**2));niva=lambda x,d:x*10**(d/20)/rms(x)
def rost(f,q):
    s=P.Sound(f);m=call(s,'To Manipulation',.01,70,420);t=call(m,'Extract pitch tier');call(t,'Multiply frequencies',s.xmin,s.xmax,q);call([t,m],'Replace pitch tier');y=call(m,'Get resynthesis (overlap-add)');return resample_poly(y.values[0],2,1)
def jamna(x,k):
    e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same'))+1e-5;return x*(e.max()/np.maximum(e,e.max()*.08))**k
def radio(x,hel=0.):# headset genom radio: smalt, pressat, lite sönder. hel = hur mycket av den hela rösten som är kvar
    x=niva(x,-20);y=bp(jamna(x,.5),380,3100);y=niva(np.tanh(y/rms(y)*.9),-17);return y*(1-hel)+niva(bp(x,120,7000,2),-17)*hel
def sprak(d,g,tat=1.):# radiosprak: brus som hackar, knäppar och ett svagt visslande
    N=int(d*SR);b=bp(R.standard_normal(N),700,4200);st=np.repeat(R.random(N//700+1)<.62,700)[:N].astype(float);st=np.convolve(st*R.choice([.4,.7,1.],N//2400+1).repeat(2400)[:N],np.ones(90)/90,'same');y=b/b.std()*(.10+st)
    for i in R.integers(0,N-900,int(d*26*tat)):y[i:i+800]+=R.choice([-1,1])*R.uniform(1.5,5)*np.exp(-np.arange(800)/R.uniform(15,120))*np.cos(np.arange(800)*R.uniform(.12,.5))
    y=bp(y,450,4800,2);t=np.arange(N)/SR;y+=.10*np.sin(2*np.pi*(1350*t+60*np.sin(2*np.pi*.9*t)))*st;f=int(.012*SR);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f);return y/y.std()*10**(g/20)
L=np.zeros((int(n/24*SR)+SR,2));V=np.zeros(len(L));
def in_(B,x,t):i=int(t*SR);x=x[:len(B)-i];B[i:i+len(x)]+=x if B.ndim==1 else (x if x.ndim==2 else x[:,None])
# rösten
m=rost('../rost/v3/edward-m.wav',.90);k=rost('../rost/v3/edward-t.wav',.95);sn=lambda x,a,b:x[int(a*SR):int(b*SR)].copy()
def kant(x,f=.012):f=int(f*SR);x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f);return x
TX=[]
for a,b,t,s in[(0,1.15,2.8,'Mayday, mayday.'),(1.22,4.3,4.45,'This is flight SL1316.'),(4.36,7.2,8.05,'ENGINE ONE OF TWO OUT, LOSING ALTITUDE.')]:
    in_(V,kant(radio(sn(m,a,b))),t);in_(V,sprak(b-a+.1,-37,.35),t-.05);TX.append([t,round(t+b-a+.35,2),s])
in_(V,sprak(.10,-21),2.68);in_(V,sprak(.38,-22),4.0);in_(V,sprak(.42,-22),7.58);in_(V,sprak(1.02,-19.5,1.5),10.93)
K0=T0+.15;_k=radio(k,.45)*1.25;_k*=np.interp(np.arange(len(_k))/SR,[0,3.45,3.58,9],[1,1,1.55,1.55]);in_(V,_k,K0);in_(V,sprak(4.1,-36,.5),K0-.05)
for a,b,s in[(0,2.12,'God damn it, motherfucker!'),(2.2,3.5,'I’m about to crash!'),(3.6,4.5,'HEY!')]:TX.append([round(K0+a,2),round(K0+b,2),s])
in_(V,sprak(.55,-19,2),T0+4.36)
# motorn över svart: jämnt ljud som börjar hacka när en motor är borta
c,d=las(C).astype(float),las(D).astype(float);h=int(4.2*SR);f=int(.5*SR);ra=np.linspace(0,np.pi/2,f)[:,None]
b1=d[int(.2*SR):int(9.4*SR)].copy();b2=d[int(1.5*SR):int(5.4*SR)].copy();b1[-f:]*=np.cos(ra);b2[:f]*=np.sin(ra);M=np.zeros((int(12.6*SR),2));M[:len(b1)]+=b1;M[len(b1)-f:len(b1)-f+len(b2)]+=b2[:len(M)-len(b1)+f]
t=np.arange(len(M))/SR;M*=np.interp(t,[0,1.6,11.95,12.15],[0,1.5,1.5,0])[:,None];hk=np.ones(len(t));x=6.2
while x<11.9:w=R.uniform(.05,.13);hk-=R.uniform(.35,.75)*np.exp(-((t-x)/w)**2);x+=R.uniform(.22,.8)*(1.35 if x<8 else 1)
M*=np.clip(hk,.12,1)[:,None];in_(L,M,0)
# klippets eget ljud
def klipp(a,b,t):
    s=c[int(a*SR):min(len(c),int(b*SR))].copy();q=a+np.arange(len(s))/SR;s*=np.interp(q,[0,.5,2.6,2.85,5,6.5,9,9.9],[2.2,1.2,.75,1.7,1.7,1.9,1.9,0])[:,None];kant(s[:,0],.02);kant(s[:,1],.02);in_(L,s,t)
klipp(0,9.95,T0);in_(L,d[int(3*SR):int(5*SR)]*np.linspace(1.4,0,2*SR)[:,None]**1.5,T0);klipp(S0/24,S1/24,TF)
# musiken i bakgrunden sänks där någon talar
e=np.sqrt(np.convolve(V**2,np.ones(4800)/4800,'same'));du=1-.58*np.clip(e/.06,0,1);du=np.convolve(du,np.ones(7200)/7200,'same');i=int((T0+4.3)*SR);du[int((T0+3.62)*SR):i]=np.minimum(du[int((T0+3.62)*SR):i],.27);du[i:]=np.maximum(du[i:],np.linspace(du[i],1,int(.12*SR)).tolist()+[1]*(len(du)-i-int(.12*SR)))
_a=bp((L*du[:,None])[:,0],400,3200);_b=bp(V*1.15,400,3200)
for a,b,c_ in TX:print('röst över motorn dB',c_[:18],round(20*np.log10(_b[int(a*SR):int(b*SR)].std()/_a[int(a*SR):int(b*SR)].std()),1))
for a,b in[(4.0,4.38),(10.93,11.95),(16.36,16.9)]:print('sprak dB',round(20*np.log10(_b[int(a*SR):int(b*SR)].std()),1))
print('röst dB',[round(20*np.log10(_b[int(a*SR):int(b*SR)].std()),1) for a,b,_ in TX])
L=L*du[:,None]+V[:,None]*1.15;L=np.tanh(L*.95)/.95;w=wave.open('l.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(L[:int(n/24*SR)],-1,1)*32000).astype('<i2').tobytes());w.close()
print('klipp',T0,'UT',round(T0+8.37,2),'FRÅN',round(TF,4),'SMÄLL',round(TF+4.35-S0/24,3),'slut',round(n/24,2));print(TX)
v=cv2.VideoCapture(C);F=[]
for i in range(KL):
    ok,im=v.read();assert ok
    if i+1>=114:r=cv2.imread(f'rk/{i+1:03d}.png',-1).astype(np.float32);al=r[...,3:]/255;im=(im*(1-al)+r[...,:3]*al).round().astype(np.uint8)
    F.append(im)
q=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1280x720','-r','24','-i','-','-i','l.wav','-c:v','libx264','-preset','slower','-crf','22','-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-g','48','-force_key_frames',f'0,{T0},{TF:.4f}','-c:a','aac','-b:a','160k','-movflags','+faststart','../src/film/oppning3.mp4'],stdin=subprocess.PIPE)
for im in[np.zeros((720,1280,3),np.uint8)]*SV+F+[F[-1]]*FR+F[S0:S1]:q.stdin.write(im.tobytes())
q.stdin.close();q.wait()
