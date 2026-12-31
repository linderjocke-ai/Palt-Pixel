# Egna vindslingor (24 s, helt sömlösa): 1 = mörk, långsam, kall; 2 = byig och visslande
import numpy as np,subprocess,wave
sr=44100;L=24;n=sr*L;t=np.arange(n)/sr;R=np.random.default_rng(5);f=np.fft.rfftfreq(n,1/sr)
def lfo(pairs,seed):# periodisk över slingan, 0..1
    r=np.random.default_rng(seed);y=sum(a*np.sin(2*np.pi*k*t/L+r.uniform(0,6.28)) for k,a in pairs);y-=y.min();return y/y.max()
def band(c,w,env,seed):
    """brus kring c Hz med periodisk styrka"""
    r=np.random.default_rng(seed);X=(r.normal(size=f.size)+1j*r.normal(size=f.size))*np.exp(-.5*(np.log2(np.maximum(f,1)/c)/w)**2);x=np.fft.irfft(X,n);return x/x.std()*env
def ton(fr,bw,env,seed):
    """visslande vind: smalt brus vars tonhöjd glider med byarna"""
    r=np.random.default_rng(seed);X=np.zeros(f.size,complex);m=f<bw*3;X[m]=(r.normal(size=m.sum())+1j*r.normal(size=m.sum()))*np.exp(-.5*(f[m]/bw)**2);a=np.fft.irfft(X,n);X[m]=(r.normal(size=m.sum())+1j*r.normal(size=m.sum()))*np.exp(-.5*(f[m]/bw)**2);b=np.fft.irfft(X,n)
    ph=2*np.pi*np.cumsum(fr)/sr;ph*=np.round(ph[-1]/(2*np.pi))*2*np.pi/ph[-1];x=a*np.cos(ph)-b*np.sin(ph);return x/x.std()*env
def ut(namn,ch,rms):
    x=np.stack(ch,1);x*=rms/x.std();x=np.tanh(x*1.05)/1.05
    y=np.concatenate([x,x[:sr*2]]);w=wave.open(namn+'.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close()
    subprocess.check_call(['ffmpeg','-v','error','-y','-i',namn+'.wav','-c:a','libmp3lame','-b:a','128k',f'../src/ljud/{namn}.mp3'])
    P=np.abs(np.fft.rfft(x[:,0]))**2;T=P.sum();print(namn,'tyngd',round(float((f*P).sum()/T)),{f'{a}-{b}':round(float(10*np.log10(P[(f>=a)&(f<b)].sum()/T)),1) for a,b in[(20,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,16000)]},'topp',round(float(abs(x).max()),2))
# 1
g=lfo([(1,.8),(2,1),(3,.6),(5,.35)],3);o=[]
for c in(0,1):
    d=lfo([(2,1),(3,.7),(7,.3)],20+c)
    o.append(band(330,.42,.30+.75*g,40+c)+band(190,.5,.22+.30*d,50+c)+band(640,.35,.05+.30*g**2*d,60+c)+ton(300+150*g+25*d,16,.05+.55*g*g,70+c)+band(75,.6,.12+.12*g,80+c)+band(1500,.7,.012+.03*g*g,90+c))
ut('vind1',o,.16)
# 2
g=lfo([(2,.7),(3,1),(5,.8),(8,.5),(13,.3)],11)**1.35;o=[]
for c in(0,1):
    d=lfo([(3,1),(7,.7),(17,.4)],120+c)
    o.append(band(560,.55,.18+.80*g,140+c)+band(330,.5,.22+.42*d,150+c)+band(85,.5,.22+.34*g*d,160+c)+ton(610+380*g+60*d,20,.02+.75*g**2*(.5+.5*d),170+c)+ton(1180+520*g,34,.005+.16*g**3,175+c)+band(1500,.6,.03+.17*g,180+c)+band(4200,.9,.012+.055*g*g,190+c))
ut('vind2',o,.16)
