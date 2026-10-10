import json,sys
from pathlib import Path
c=json.loads((Path(__file__).resolve().parents[1]/'shared/generation/kangur.v1.json').read_text())
q=lambda x: json.dumps(x,ensure_ascii=True).replace('$','\\$')
li=lambda a:'listOf('+','.join(q(x) if isinstance(x,str) else str(x) for x in a)+')'
ps=[]
for p in c['profiles']:
 weights='mapOf('+','.join(q(k)+' to '+str(v) for k,v in p['weights'].items())+')'
 ps.append('KangurCore.Profile('+','.join([q(p['category']),li(p['grades']),str(p['count']),li(p['range']),li(p['sourceIds']),weights,li(p['familyIds'])])+')')
fs=['KangurCore.Family('+','.join(q(x) if isinstance(x,str) else str(x) for x in f[:4]+[f[4],f[5],f[6],f[7]])+')' for f in c['bank']]
Path(sys.argv[1]).write_text('package com.example.data.generator\nobject KangurCatalog { val data=KangurCore.Catalog(listOf('+',\n'.join(ps)+'),listOf('+',\n'.join(fs)+')).validate() }\n')
