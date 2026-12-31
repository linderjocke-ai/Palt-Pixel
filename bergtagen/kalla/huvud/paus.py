# Längre pauser mellan replikerna: tystnad skjuts in i inspelningarna, själva talet rörs inte
import json,subprocess,numpy as np,os
B='/home/claude/mc/berg/';SR=44100;R=json.load(open(B+'org/repl.json'))
MELLAN,INNE=1.15,.32
R['radio1']={'t':[[.16,'Hello? Can you hear me, motherfucker?',2.8],[3.17,'I fucking saw you. Crashing the plane and all.',3.5],[6.86,'You’re about to get fucked by mother nature.',2.57],[9.43,'Get your ass down to the tree line and find shelter.',3],[12.45,'Oh, and don’t light a fire or anything like that.',2.9],[15.35,'That would be fucking stupid.',2],[17.32,'Over and out, bipidi-boop!',2.4]]}
R['ropa']={'t':[[0,'Hello! Is anybody out there!',2.8],[2.95,'Hehehe, sounds like I’m in fucking 28 Days Later. That would be something...',5.6]]}
for k in('viska','p183'):R.pop(k)
def load(k):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{B}org/ljud/{k}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
def sil(x,th=.012,mn=.12):
    h=441;e=[float(np.sqrt(np.mean(x[i:i+h]**2))) for i in range(0,len(x),h)];o=[];s=None
    for i,v in enumerate(e+[1]):
        if v<th:
            if s is None:s=i
        elif s is not None:
            if(i-s)*.01>=mn:o.append((s*.01,i*.01))
            s=None
    return o
def rost(x,a,f):# byter tonhöjd (och fart) på en bit
    n=int(len(x)/f);return np.interp(np.arange(n)*f,np.arange(len(x)),x)
for fil in sorted(os.listdir(B+'org/ljud')):
    k=fil[:-4]
    if k in('meny','viska','p183'):continue
    x=load(k);D=len(x)/SR;S=sil(x);r=R.setdefault(k,{});g=[l[0] for l in r.get('t',[])][1:]
    if k=='eko':
        g=[r['f']];s=int(2.5*SR);sk=x[s:];lag=rost(sk,0,.60);dj=rost(sk,0,.42);n=max(len(lag),len(dj));m=np.zeros(n);m[:len(lag)]+=lag*.85;m[:len(dj)]+=dj*.8
        t=np.arange(n)/SR;m*=1+.55*np.sin(2*np.pi*31*t);m=np.tanh(m*1.6)*.62;m*=np.abs(sk).max()/max(1e-6,np.abs(m).max());x=np.concatenate([x[:s],m.astype(np.float32)]);D=len(x)/SR
    ins=[];tagna=set()
    for b in g:
        c=min(S,key=lambda q:0 if q[0]-.05<=b<=q[1]+.12 else min(abs(q[0]-b),abs(q[1]-b)));assert abs((c[0]+c[1])/2-b)<.55,(k,b,c);tagna.add(c);ins.append(((c[0]+c[1])/2,MELLAN if k!='eko' else .7))
    for c in S:
        if c in tagna or c[1]-c[0]<.30 or c[0]<.25 or c[1]>D-.12 or k in('eko',):continue
        ins.append(((c[0]+c[1])/2,INNE))
    ins.sort();ut=[];p=0
    for t,d in ins:
        q=int(t*SR);y=x[p:q].copy();f=min(441,len(y));y[-f:]*=np.linspace(1,0,f)
        ut+=[y,np.zeros(int(d*SR),np.float32)];p=q;x[q:q+441]*=np.linspace(0,1,441)
    ut.append(x[p:]);y=np.concatenate(ut);sk=lambda t:round(t+sum(d for p,d in ins if p<=t+.02),2)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k',f'{B}src/ljud/{k}.mp3'],input=y.astype(np.float32).tobytes(),check=True)
    if 't' in r:
        # början på en rad kan ligga strax före själva snittet: räkna från radens nummer
        B_=[r['t'][0][0]]+[l[0] for l in r['t'][1:]];N=[]
        for i,l in enumerate(r['t']):
            c=None if i==0 else [t for t,d in ins if d==MELLAN][i-1];s=l[0] if i==0 else max(l[0],c+.01);a=sk(s)
            e=B_[i+1] if i+1<len(B_) else D;inre=sum(d for t,d in ins if d==INNE and s<=t<e);N.append([a,l[1],round(l[2]+inre+(.35 if i+1<len(B_) else .2),2)])
        r['t']=N
    if k=='eko':r['f']=round(sk(r['f']+.03),2)
    r['d']=round(len(y)/SR,2)
    if k=='radio1':r['i']=[[round(t,2),d] for t,d in ins]
for k in('viska','p183'):
    f=f'{B}src/ljud/{k}.mp3';os.path.exists(f) and os.remove(f)
json.dump(R,open(B+'src/repl.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:(v['d'],[l[0] for l in v.get('t',[])]) for k,v in R.items()})
