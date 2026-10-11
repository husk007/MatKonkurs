import json,sys
from pathlib import Path
c=json.loads((Path(__file__).resolve().parents[1]/'shared/generation/leon.v1.json').read_text())
q=lambda x: json.dumps(x,ensure_ascii=True).replace('$','\\$')
li=lambda a:'listOf('+','.join(q(x) if isinstance(x,str) else str(x) for x in a)+')'
ps=[]
for p in c['profiles']:
 w='mapOf('+','.join(q(k)+' to '+str(v) for k,v in p['topicWeights'].items())+')'
 ps.append('LeonCore.Profile('+','.join([str(p['grade']),str(p['count']),str(p['optionCount']),str(p['durationMinutes']),li(p['sourceIds']),w,li(p['familyIds'])])+')')
fs=['LeonCore.Family('+','.join(q(x) if isinstance(x,str) else str(x) for x in f)+')' for f in c['bank']]
Path(sys.argv[1]).write_text('package com.example.data.generator\nobject LeonCatalog { val data=LeonCore.Catalog(listOf('+',\n'.join(ps)+'),listOf('+',\n'.join(fs)+')).validate() }\n')
