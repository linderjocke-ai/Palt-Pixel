# Video-steg 8 och 10: modellerna får små tal och tappar det som aldrig syns eller används
import json,struct,numpy as np,sys
CT={5126:np.float32,5123:np.uint16,5121:np.uint8,5125:np.uint32,5122:np.int16,5120:np.int8};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def kvant(inn,ut,anim=None,bort=()):
    b=open(inn,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[20+n+8:];A=j['accessors'];V=j['bufferViews']
    def las(i):
        a=A[i];v=V[a['bufferView']];c=NC[a['type']];d=np.dtype(CT[a['componentType']]);o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or c*d.itemsize
        x=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o)[:],(a['count'],c*d.itemsize),(st,1)).copy();return x.reshape(-1).view(d).reshape(a['count'],c)
    out=bytearray();NA=[];NV=[];memo={}
    def lagg(x,like,ct,norm=False,pad=None,tgt=None):
        x=np.ascontiguousarray(x);c=x.shape[1];
        while len(out)%4:out.append(0)
        o=len(out);st=None;y=x
        if pad and x.shape[1]*x.dtype.itemsize%4:
            q=4-x.shape[1]*x.dtype.itemsize%4;y=np.concatenate([x,np.zeros((len(x),q//x.dtype.itemsize),x.dtype)],1);st=y.shape[1]*x.dtype.itemsize
        out.extend(y.tobytes());v={'buffer':0,'byteOffset':o,'byteLength':y.nbytes}
        if st:v['byteStride']=st
        if tgt:v['target']=tgt
        NV.append(v);a={'bufferView':len(NV)-1,'componentType':ct,'count':len(x),'type':like['type']}
        if norm:a['normalized']=True
        for k in('min','max'):
            if k in like and not norm:a[k]=like[k]
        NA.append(a);return len(NA)-1
    def kopia(i,**k):
        if i in memo:return memo[i]
        memo[i]=lagg(las(i),A[i],A[i]['componentType'],A[i].get('normalized',False),**k);return memo[i]
    mats=j.get('materials',[])
    for m in j['meshes']:
        P=[]
        for p in m['primitives']:
            if mats and mats[p.get('material',0)].get('name','').split('.')[0] in bort:continue
            t={}
            for k,i in p['attributes'].items():
                x=las(i)
                if k=='NORMAL':t[k]=lagg(np.round(np.clip(x,-1,1)*127).astype(np.int8),A[i],5120,True,pad=1,tgt=34962)
                elif k.startswith('COLOR'):
                    y=x.astype(float)/(65535 if x.dtype==np.uint16 else 255 if x.dtype==np.uint8 else 1);t[k]=lagg(np.round(y*255).astype(np.uint8),A[i],5121,True,pad=1,tgt=34962)
                elif k.startswith('WEIGHTS'):
                    y=x.astype(float);y/=np.maximum(y.sum(1,keepdims=True),1e-9);q=np.floor(y*255).astype(int);r=255-q.sum(1);q[np.arange(len(q)),y.argmax(1)]+=r;t[k]=lagg(q.astype(np.uint8),A[i],5121,True,tgt=34962)
                else:t[k]=kopia(i,tgt=34962)
            p['attributes']=t
            if 'indices' in p:p['indices']=kopia(p['indices'],tgt=34963)
            P.append(p)
        m['primitives']=P
    for s in j.get('skins',[]):
        if 'inverseBindMatrices' in s:s['inverseBindMatrices']=kopia(s['inverseBindMatrices'])
    if anim is not None:j['animations']=[a for a in j.get('animations',[]) if a['name'] in anim]
    for a in j.get('animations',[]):
        ro={c['sampler'] for c in a['channels'] if c['target']['path']=='rotation'}
        for i,s in enumerate(a['samplers']):
            s['input']=kopia(s['input']);x=las(s['output'])
            s['output']=lagg(np.round(np.clip(x,-1,1)*32767).astype(np.int16),A[s['output']],5122,True) if i in ro and x.dtype==np.float32 else kopia(s['output'])
    j['accessors']=NA;j['bufferViews']=NV
    while len(out)%4:out.append(0)
    j['buffers']=[{'byteLength':len(out)}];e=set(j.get('extensionsUsed',[]))|{'KHR_mesh_quantization'};j['extensionsUsed']=sorted(e);j['extensionsRequired']=sorted(set(j.get('extensionsRequired',[]))|{'KHR_mesh_quantization'})
    q=json.dumps(j,separators=(',',':')).encode();q+=b' '*(-len(q)%4);t=12+8+len(q)+8+len(out);open(ut,'wb').write(b'glTF'+struct.pack('<II',2,t)+struct.pack('<I',len(q))+b'JSON'+q+struct.pack('<I',len(out))+b'BIN\0'+out);print(ut,len(b),'->',t)
if __name__=='__main__':
    S='/home/claude/mc/berg/src/';U=sys.argv[1]
    kvant(S+'man.glb',U+'/man.glb',{'Crouch_Fwd_Loop','Crouch_Idle_Loop','Fixing_Kneeling','Idle_Loop','Jog_Fwd_Loop','Jump_Loop','Sitting_Idle_Loop','Sprint_Loop','Walk_Loop'},{'beard'})
    kvant(S+'bike.glb',U+'/bike.glb')
