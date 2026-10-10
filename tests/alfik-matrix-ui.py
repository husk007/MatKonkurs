"""Scoped DOM checks; not a Vite/Hosting test. Requires Playwright and Chromium."""
from pathlib import Path
import json, os, re, shutil, tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]

def inline_matrix():
    html=(ROOT/'web/alfik-matrix.html').read_text()
    core=(ROOT/'web/src/alfik-core.js').read_text()
    core=re.sub(r'^import .*\n','',core,flags=re.M).replace('export { catalog };','')
    core=re.sub(r'^export ','',core,flags=re.M)
    controller=(ROOT/'web/src/alfik-matrix.js').read_text()
    controller=re.sub(r'^import .*\n','',controller,flags=re.M)
    controller=re.sub(r'^export ','',controller,flags=re.M)
    script='(()=>{const catalog='+(ROOT/'shared/generation/alfik.v1.json').read_text()+'; const {alfikProfile,instantiate,random32,ALFIK_VERSION}=(()=>{'+core+';return {alfikProfile,instantiate,random32,ALFIK_VERSION}})();'+controller+'})();'
    html=re.sub(r'<script type="module" src="[^"]+"></script>','',html)
    return html.replace('</body>','<script>'+script.replace('</script','<\\/script')+'</script></body>')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
        page=browser.new_page(accept_downloads=True);errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(inline_matrix());checks=0
        for width,height in [(390,844),(1280,900)]:
            page.set_viewport_size({'width':width,'height':height})
            for grade in range(1,9):
                page.select_option('#grade',str(grade))
                assert f'Klasa {grade}:' in page.locator('#status').inner_text()
                rows=page.locator('#sources tbody tr');assert rows.count()==2
                assert rows.nth(0).locator('td').all_text_contents()[:3]==['2025',str([21,24,27,30,30,30,30,30][grade-1]),'4' if grade==1 else '5']
                assert rows.nth(1).locator('td').all_text_contents()[:3]==['2022','24' if grade==1 else '30','5']
                assert page.locator('#profile a').get_attribute('href')=='https://jersz.pl/konkurs/alfik-matematyczny/'
                assert page.locator('#example').inner_text().strip()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
                checks+=1
            with page.expect_download() as download:page.click('#download')
            data=json.loads(Path(download.value.path()).read_text())
            assert data['profile']['grade']==8 and len(data['sources'])==2 and 'families' not in data
            checks+=1
        assert not errors,errors
        browser.close();print(f'{checks} DOM checks PASS; inlined production code/data, not real services or routing.')
