import json,struct,numpy as np
f=open('src/man.glb','rb').read();n=struct.unpack('<I',f[12:16])[0];J=json.loads(f[20:20+n]);BN=f[20+n+8:]
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a=J['accessors'][i];b=J['bufferViews'][a['bufferView']];o=b.get('byteOffset',0)+a.get('byteOffset',0);t=CT[a['componentType']];c=NC[a['type']];s=b.get('byteStride')
    if s and s!=c*t().itemsize:
        return np.stack([np.frombuffer(BN,t,c,o+k*s) for k in range(a['count'])])
    return np.frombuffer(BN,t,a['count']*c,o).reshape(a['count'],c)
def delar():
    o={}
    for m in J['meshes']:
        for p in m['primitives']:o[J['materials'][p['material']]['name']+'@'+m['name']]=(acc(p['attributes']['POSITION']),acc(p['indices']).ravel(),acc(p['attributes']['JOINTS_0']),acc(p['attributes']['WEIGHTS_0']),acc(p['attributes']['NORMAL']))
    return o
