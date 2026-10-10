"""Executes real Kangur web integration files, substituting ONLY unrelated legacy imports.
Use full npm test in an actual checkout for baseline contest regressions. No Firebase calls.
"""
from pathlib import Path
import tempfile,shutil,subprocess,json
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
 r=Path(tmp);(r/'web/src').mkdir(parents=True);(r/'shared/generation').mkdir(parents=True)
 for name in ['kangur-core.js','kangur-core.test.js','kangur-integration.test.js','questions.js','session.js','source-profile.js']:
  shutil.copyfile(root/'web/src'/name,r/'web/src'/name)
 shutil.copyfile(root/'shared/generation/kangur.v1.json',r/'shared/generation/kangur.v1.json')
 (r/'shared/generation/source-matrix.v1.json').write_text('{"observations":[],"matrixVersion":"test-only-unrelated"}')
 (r/'web/src/alfik-core.js').write_text("export const catalog={profiles:[]},ALFIK_VERSION='unused';export function alfikProfile(){throw Error('Unexpected Alfik')};export const selectAlfik=alfikProfile,alfikSourceContext=alfikProfile,commitAlfik=alfikProfile;")
 (r/'web/src/generic-questions.js').write_text("export const VERSION='test-v1',contests=[];export function profileFor(contestId,grade,stage){return{contestId,grade,stage,scoring:'quarter',notice:'test'}};export function unused(){throw Error('Unexpected legacy generation')};export const makeQuestions=unused,createExam=unused,counted=unused,normalNumber=unused,sameAnswer=unused,score=unused,evaluateExam=unused,rankingKey=unused;")
 shutil.copytree(root/'app/src/main/resources',r/'app/src/main/resources')
 subprocess.run(['node','--test',str(r/'web/src/kangur-integration.test.js'),str(r/'web/src/kangur-core.test.js')],check=True)
