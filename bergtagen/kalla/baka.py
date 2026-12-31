import sys,json,base64,numpy as np
sys.path.insert(0,'..');from t import *
P={int(k):v for k,v in json.load(open('plats.json')).items()};dx=lambda i:float(np.interp(i,[108,120,132,144,156,168,180,192,200,208],[0,2,26,29,24,25,11,8,2,0]));dy=lambda i:float(np.interp(i,[118,140,156,170],[-34,-34,-14,0]))
port=serve(B)
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS);g=b.new_page();g.on('pageerror',lambda e:print(e));g.goto(f'http://127.0.0.1:{port}/film/')
    g.set_content('<canvas width=1280 height=720></canvas><script type=module>import{makePlym}from"/src/plym.js";const f=makePlym(),C=document.querySelector("canvas"),c=C.getContext("2d");window.r=(...a)=>{c.clearRect(0,0,1280,720);f(c,...a);return C.toDataURL().slice(22)};window.ok=1</script>');g.wait_for_function('window.ok')
    for i in range(114,241):
        x,y,s=P[i];t=100+(i-1)/24;open(f'rk/{i:03d}.png','wb').write(base64.b64decode(g.evaluate('a=>r(...a)',[t,x+dx(i),y+dy(i),s,1,100+4.75])))
    b.close()
