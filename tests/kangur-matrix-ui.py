"""Offline Chromium view test: real module source inlined, no Firebase/live AI."""
from pathlib import Path
import json,re,shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
c=(root/'shared/generation/kangur.v1.json').read_text();core=(root/'web/src/kangur-core.js').read_text()
core=re.sub(r'^import .*?;\n','',core,flags=re.M);core=core.replace('export {catalog};','').replace('export ','')
view=(root/'web/src/kangur-matrix.js').read_text();view=re.sub(r'^import .*?;\n','',view,flags=re.M).replace('export ','')
html=(root/'web/kangur-matrix.html').read_text().replace('<script type="module" src="./src/kangur-matrix.js"></script>', '<script>const catalog='+c.replace('<','\\u003c')+';\n'+core+'\n'+view+'</script>')
out=Path('/mnt/data/MatKonkurs_Kangur_matryca.html');out.write_text(html)
checks=0
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
 for width,height in [(390,844),(1280,900)]:
  page=browser.new_page(viewport={'width':width,'height':height},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  for value,category,count in [('2','z',21),('3','m',24),('5','b',30),('7','k',30)]:
   page.select_option('#category',value)
   assert page.locator('#papers details').count()==3
   assert str(count) in page.locator('#profile').inner_text()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   checks+=1
  with page.expect_download() as download:page.click('#download')
  result=json.loads(Path(download.value.path()).read_text());assert result['category']=='k' and len(result['sources'])==3 and 'bank' not in result;checks+=1
  assert not errors,errors
  page.screenshot(path=f'/mnt/data/kangur_audit/matrix-{width}.png',full_page=True)
  page.close()
 browser.close()
print(f'PASS {checks} offline Chromium category/view/download checks; no horizontal overflow or JS errors')
