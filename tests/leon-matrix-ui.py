from pathlib import Path
import re,json,shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
c=(root/'shared/generation/leon.v1.json').read_text();core=(root/'web/src/leon-core.js').read_text();view=(root/'web/src/leon-matrix.js').read_text();html=(root/'web/leon-matrix.html').read_text()
core=re.sub(r'^import .*?;\n','',core,flags=re.M).replace('export {catalog};','').replace('export ','');view=re.sub(r'^import .*?;\n','',view,flags=re.M).replace('export ','')
html=html.replace('<script type="module" src="./src/leon-matrix.js"></script>','<script>const catalog='+c.replace('<','\\u003c')+';\n'+core+'\n'+view+'</script>')
out=Path('/mnt/data/MatKonkurs_LEON_matryca.html');out.write_text(html)
checks=0
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
 for w,h in [(390,844),(1280,900)]:
  page=b.new_page(viewport={'width':w,'height':h},accept_downloads=True);errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.set_content(html)
  for g,n in enumerate([25,25,26,25,29,29,29,29],1):
   page.select_option('#grade',str(g));assert str(n) in page.locator('#profile').inner_text();assert page.locator('#source details').count()==1;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');checks+=1
  with page.expect_download() as d: page.click('#download')
  x=json.loads(Path(d.value.path()).read_text());assert x['grade']==8 and len(x['sourceId'])>0 and 'bank' not in x;checks+=1
  assert not errs,errs;page.close()
 b.close()
print(f'PASS {checks} offline Chromium LEON matrix checks; Browser plugin not available, Playwright fallback used')
