# följ motorns plats bakåt från slutrutan, så att röken sitter kvar när kameran rör sig
import cv2,numpy as np,json
g=lambda i:cv2.imread(f'fr/{i:03d}.png',0);H=np.eye(3);P={240:[536,392,1.]};p0=np.array([[536,392,1],[620,470,1]],float).T
last=g(240)
def pts(im):
    m=np.zeros_like(im);m[300:560,60:760]=255;return cv2.goodFeaturesToTrack(im,500,.01,6,mask=m)
A=last;ia=240
for i in range(239,103,-1):
    B=g(i);a=pts(A);q,s,_=cv2.calcOpticalFlowPyrLK(A,B,a,None,winSize=(31,31),maxLevel=4);ok=s[:,0]==1;M,inl=cv2.estimateAffinePartial2D(a[ok],q[ok],ransacReprojThreshold=2)
    H=np.vstack([M,[0,0,1]])@H;r=H@p0;P[i]=[float(r[0,0]),float(r[1,0]),float(np.hypot(*(r[:2,1]-r[:2,0]))/np.hypot(84,78))];A=B
json.dump(P,open('plats.json','w'));print({i:[round(v,2) for v in P[i]] for i in range(104,241,8)})
from PIL import Image,ImageDraw
o=Image.new('RGB',(1920,1080))
for k,i in enumerate([120,132,144,156,168,180,192,208,228]):
    im=Image.open(f'fr/{i:03d}.png').convert('RGB');x,y,s=P[i];ImageDraw.Draw(im).ellipse([x-8,y-8,x+8,y+8],outline='red',width=4);o.paste(im.resize((640,360)),(k%3*640,k//3*360))
o.save('p.png')
