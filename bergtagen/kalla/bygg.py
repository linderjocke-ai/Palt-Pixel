import shutil,os,subprocess
B='/home/claude/mc/berg/';o=B+'ut';shutil.rmtree(o,ignore_errors=True);os.makedirs(o)
open(o+'/spel.js','w').write(open(B+'src/a.js').read()+'\n'+open(B+'src/b.js').read().replace('/*AKT2*/',open(B+'src/c.js').read()).replace('/*REPL*/','const RE='+open(B+'src/repl.json').read()+';\n'))
for f in os.listdir(B+'src'):
    if f in('a.js','b.js','c.js','repl.json','life.js','camp.glb'):continue
    (shutil.copytree if os.path.isdir(B+'src/'+f) else shutil.copy)(B+'src/'+f,o+'/'+f)
a=open(o+'/spel.js').read();a=a.replace("import {makeLife} from './life.js';","import {makeEld,makeRok} from './eld.js';");open(o+'/spel.js','w').write(a)
subprocess.check_call(['node','--check','--input-type=module'],stdin=open(o+'/spel.js'))
