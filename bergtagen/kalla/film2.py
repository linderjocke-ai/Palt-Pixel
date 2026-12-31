# öppningsfilmen: 5 s svart (titeln ritas av sidan) + flygningen + kraschen med svart rök som fortsätter
import subprocess,numpy as np,cv2,wave
U='/mnt/user-data/uploads/';A=U+'db977054-6486.mp4';C=U+'7e754cd8-6487.mp4';D=U+'bcb1bacc-6489.mp4';E=U+'79c6061c-6490.mp4';SR=48000
SV=120;SEG=[(A,0,94,.75),(D,74,152,1.35),(E,0,82,1.05),(E,144,190,1.0),(E,192,230,1.2),(A,144,222,.75),(C,24,239,1.)]
c={}
for f in {s[0] for s in SEG}:
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout;c[f]=np.frombuffer(r,np.float32).reshape(-1,2)
n=SV+sum(b-a for _,a,b,_ in SEG);L=np.zeros((int(n/24*SR)+SR,2),np.float32)
def lagg(x,t,fi,fo,g):
    x=x.copy()*(g if np.isscalar(g) else g[:,None]);a=int(fi*SR);b=int(fo*SR);x[:a]*=np.sin(np.linspace(0,np.pi/2,a))[:,None];x[-b:]*=np.cos(np.linspace(0,np.pi/2,b))[:,None];i=int(t*SR);x=x[max(0,-i):];i=max(i,0);L[i:i+len(x)]+=x[:len(L)-i]
# motorn över svart: det jämna ljudet ur klipp 6489, i två varv
m=c[D];lagg(m[int(.2*SR):int(8.6*SR)],0,1.4,3.0,1.5)
t=SV/24;p=[]
for k,(f,a,b,g) in enumerate(SEG):
    h=.18;s=max(0,int((a/24-h)*SR));e=min(len(c[f]),int((b/24+h)*SR));x=c[f][s:e];st=t-(a/24-s/SR);G=g
    if f==C:tt=s/SR+np.arange(len(x))/SR;G=np.interp(tt,[0,2.6,2.85,5,6.5,9,9.9],[.7,.7,1.7,1.7,1.9,1.9,0])
    lagg(x,st,.3 if a else .05,.3,G);p.append(round(t,4));t+=(b-a)/24
L=np.tanh(L*.95)/.95;w=wave.open('l.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(L[:int(n/24*SR)],-1,1)*32000).astype('<i2').tobytes());w.close()
print('start',p,'slut',n/24)
g=p[-1];fr=g+(65-24)/24
q=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1280x720','-r','24','-i','-','-i','l.wav','-c:v','libx264','-preset','slower','-crf','23','-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-g','48','-force_key_frames',f'0,{fr:.4f}','-c:a','aac','-b:a','160k','-movflags','+faststart','../src/film/oppning.mp4'],stdin=subprocess.PIPE)
for _ in range(SV):q.stdin.write(np.zeros((720,1280,3),np.uint8).tobytes())
j=0
for f,a,b,_ in SEG:
    v=cv2.VideoCapture(f);i=0
    while i<b:
        ok,im=v.read();assert ok,(f,i)
        if i>=a:
            if f==C and i+1>=114:
                r=cv2.imread(f'rk/{i+1:03d}.png',-1).astype(np.float32);al=r[...,3:]/255;im=(im*(1-al)+r[...,:3]*al).round().astype(np.uint8)
            if j<38:im=(im.astype(np.float32)*(.5-.5*np.cos(np.pi*j/38))).astype(np.uint8)
            q.stdin.write(im.tobytes());j+=1
        i+=1
q.stdin.close();q.wait();print('FRÅN',round(fr,4),'SMÄLL',round(g+3.35,3))
