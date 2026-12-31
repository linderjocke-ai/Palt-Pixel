# menybilden: medel av de stilla slutrutorna, uppskalad 2x (nätet ger 4x, som sedan halveras)
import numpy as np,torch,torch.nn as nn,torch.nn.functional as Fn
from PIL import Image
import cv2
A=np.mean([np.asarray(Image.open(f'fr/{i:03d}.png').convert('RGB')).astype(np.float32) for i in range(234,241)],0)
Image.fromarray(A.round().astype(np.uint8)).save('rak.png')
class S(nn.Module):
    def __init__(s,n=32,f=64):
        super().__init__();b=[nn.Conv2d(3,f,3,1,1),nn.PReLU(f)]
        for _ in range(n):b+=[nn.Conv2d(f,f,3,1,1),nn.PReLU(f)]
        b+=[nn.Conv2d(f,48,3,1,1)];s.body=nn.ModuleList(b);s.up=nn.PixelShuffle(4)
    def forward(s,x):
        o=x
        for l in s.body:o=l(o)
        return s.up(o)+Fn.interpolate(x,scale_factor=4,mode='nearest')
m=S();d=torch.load('x4.pth',map_location='cpu',weights_only=True);m.load_state_dict(d.get('params',d));m.eval()
with torch.no_grad():y=m(torch.from_numpy(A/255).permute(2,0,1)[None].float())[0].permute(1,2,0).clamp(0,1).numpy()
y=cv2.resize(y,(2560,1440),interpolation=cv2.INTER_AREA);Image.fromarray((y*255).round().astype(np.uint8)).save('stor.png')
