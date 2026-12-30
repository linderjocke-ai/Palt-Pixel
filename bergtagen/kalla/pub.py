# Bygger den färdiga versionen: allt i en fil utan oanvänd kod (video-steg 10), kvantiserade modeller (steg 8)
import os,re,shutil,subprocess,sys
B='/home/claude/mc/berg/';U=B+'ut/';P=B+'pub/';V=sys.argv[1]
subprocess.check_call(['python3',B+'bygg.py']);shutil.rmtree(P,ignore_errors=True);os.makedirs(P)
subprocess.check_call(['/home/claude/mc/bygg/node_modules/.bin/esbuild',U+'spel.js','--bundle','--minify','--format=esm','--target=es2022','--legal-comments=eof','--outfile='+P+'spel.js','--alias:three=/home/claude/mc/bygg/three/build/three.module.js','--alias:three/addons=/home/claude/mc/bygg/three/examples/jsm','--log-level=warning'])
for f in os.listdir(U):
    if f.endswith('.js'):continue
    (shutil.copytree if os.path.isdir(U+f) else shutil.copy)(U+f,P+f)
subprocess.check_call(['python3',B+'kvant.py',P])
s=open(P+'index.html').read();s=re.sub(r'<script type="importmap">.*?</script>','',s,flags=re.S);s,k=re.subn(r'src="spel\.js[^"]*"',f'src="spel.js?v={V}"',s);assert k==1;open(P+'index.html','w').write(s)
q=open(P+'spel.js').read();q=re.sub(r'"(bike|man)\.glb"',lambda m:f'"{m[1]}.glb?v={V}"',q);open(P+'spel.js','w').write(q)
shutil.copytree('/home/claude/palt-pixel/bergtagen/three',P+'three') if False else None
print({f:os.path.getsize(P+f) for f in os.listdir(P) if os.path.isfile(P+f)})
