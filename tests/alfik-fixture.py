"""Only for SDK-free JVM checks: turn actual shared JSON into typed input fixtures.
This is NOT a mock replacement for the production arithmetic/selection engine.
The production JSON loader has separate native JUnit coverage.
"""
from pathlib import Path
import json,sys
root=Path(__file__).resolve().parents[1]
c=json.loads((root/'shared/generation/alfik.v1.json').read_text())
def s(v):return json.dumps(v,ensure_ascii=False).replace('$','\\$')
def ints(v):return 'listOf('+','.join(map(str,v))+')'
def strings(v):return 'listOf('+','.join(map(s,v))+')'
profiles=['AlfikCore.Profile('+','.join([str(p['grade']),str(p['questionCount']),str(p['optionCount']),ints(p['parameterRange']),strings(p['allowedFamilies']),strings(p['sourceTopicIds'])+'.toSet()',strings(p['sourceIds']),'mapOf('+','.join(s(k)+' to '+str(v) for k,v in p['topicWeights'].items())+')',str(p.get('visualTargetFull',0))])+')' for p in c['profiles']]
families=[]
for f in c['families']:
 params='mapOf('+','.join(s(k)+' to '+ints(v) for k,v in f['params'].items())+')'
 variables='listOf('+','.join(s(v['name'])+' to '+s(v['expression']) for v in f['variables'])+')'
 families.append('AlfikCore.Family('+','.join([s(f['id']),str(f['tier']),s(f['topic']),ints(f['grades'])+'.toSet()',params,variables,s(f['prompt']),s(f['solution']),('null' if not f.get('visualKind') else s(f['visualKind']))])+')')
Path(sys.argv[1]).write_text('package com.example.data.generator\nobject TestAlfikCatalog { val data = AlfikCore.Catalog(listOf('+','.join(profiles)+'),listOf('+','.join(families)+')).validate() }\n')