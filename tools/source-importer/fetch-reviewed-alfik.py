#!/usr/bin/env python3
"""Copy the owner's exact 110 source PDFs into a PRIVATE repository reference area.
No analysis, AI, hosting, APK, secrets or format conversions. Downloads are matched
byte-for-byte against the hashes of the attached archive, not trusted as new data.
"""
import argparse, concurrent.futures, hashlib, json, os, re, shutil, tempfile, time
import urllib.parse, urllib.request, zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
BASE = 'https://jersz.pl/wp-content/uploads/'
MAX_FILE = 8 * 1024 * 1024

def allowed_url(url):
    u=urllib.parse.urlsplit(url)
    if u.scheme!='https' or u.hostname!='jersz.pl' or u.port not in (None,443) or u.username or u.password or u.query or u.fragment or not u.path.startswith('/wp-content/uploads/'):
        raise ValueError('Disallowed source URL')
    return url

class SafeRedirect(urllib.request.HTTPRedirectHandler):
    max_redirections=3
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        allowed_url(newurl)
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def entries(manifest):
    if manifest.get('schemaVersion')!=1 or manifest.get('baseUrl')!=BASE or len(manifest.get('files',[]))!=110:
        raise ValueError('Not the reviewed 110-file manifest')
    hashes=set();destinations=set();result=[]
    for sha,suffix,dest in manifest['files']:
        if not isinstance(sha,str) or not re.fullmatch('[0-9a-f]{64}',sha) or sha in hashes: raise ValueError('Invalid or duplicate digest')
        path=PurePosixPath(dest)
        if path.is_absolute() or '..' in path.parts or not re.fullmatch(r'[A-Za-z0-9_./-]+\.pdf',dest) or dest in destinations:raise ValueError('Invalid destination')
        if not isinstance(suffix,str) or '..' in PurePosixPath(suffix).parts or suffix.startswith('/'):raise ValueError('Invalid source suffix')
        hashes.add(sha);destinations.add(dest);result.append((sha,allowed_url(BASE+suffix),dest))
    return result

def verify(data,sha):
    if not 5<=len(data)<=MAX_FILE or not data.startswith(b'%PDF-') or hashlib.sha256(data).hexdigest()!=sha:
        raise ValueError('PDF byte hash does not match the reviewed attachment')

def network(url,sha):
    opener=urllib.request.build_opener(SafeRedirect())
    for attempt in range(2):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'MatKonkurs-private-source-audit/1.0','Accept-Encoding':'identity'})
            with opener.open(req,timeout=30) as response:
                allowed_url(response.url);data=response.read(MAX_FILE+1)
            verify(data,sha);return data
        except Exception:
            if attempt:raise
            time.sleep(2)

def import_files(manifest,out,archive=None):
    rows=entries(manifest);out=Path(out)
    archive_bytes={}
    if archive:
        with zipfile.ZipFile(archive) as z:
            for info in z.infolist():
                if not info.filename.lower().endswith('.pdf') or info.file_size>MAX_FILE:continue
                data=z.read(info);sha=hashlib.sha256(data).hexdigest()
                if any(row[0]==sha for row in rows):archive_bytes[sha]=data
        if len(archive_bytes)!=110:raise ValueError('Local archive does not contain all reviewed PDFs')
    # No partially downloaded set is committed/copied to the target directory.
    with tempfile.TemporaryDirectory(prefix='alfik-source-copy-') as temporary:
        stage=Path(temporary)
        def copy(row):
            sha,url,dest=row
            data=archive_bytes[sha] if archive else network(url,sha)
            verify(data,sha);path=stage/dest;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
            return {'path':dest,'sha256':sha,'bytes':len(data)}
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:done=list(pool.map(copy,rows))
        if sum(row['bytes'] for row in done)>64*1024*1024:raise ValueError('Unexpected total source size')
        for row in done:
            target=out/row['path']
            if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest()!=row['sha256']:
                raise ValueError('Existing destination differs; refusing overwrite')
        out.mkdir(parents=True,exist_ok=True)
        for row in done:
            target=out/row['path'];target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(stage/row['path'],target)
        for row in done:verify((out/row['path']).read_bytes(),row['sha256'])
        receipt={'schemaVersion':1,'files':done,'count':len(done),'allExactBytes':True,'source':'supplied-archive' if archive else 'original-listed-urls-sha256-verified'}
        (out/'COMPLETE.json').write_text(json.dumps(receipt,indent=2)+'\n')
        return receipt

def main():
    p=argparse.ArgumentParser();p.add_argument('--archive',type=Path);p.add_argument('--download',action='store_true');p.add_argument('--out',type=Path,default=ROOT/'reference/alfik/pdfs');p.add_argument('--confirm-private-repository',action='store_true');args=p.parse_args()
    if bool(args.archive)==args.download:p.error('Choose either --archive FILE or --download')
    if not args.confirm_private_repository:p.error('Source copies must remain in a private reference repository')
    manifest=json.loads((ROOT/'reference/alfik/origins.json').read_text())
    receipt=import_files(manifest,args.out,args.archive)
    print('Verified and copied',receipt['count'],'exact source PDFs;',sum(x['bytes'] for x in receipt['files']),'bytes. No APK or Hosting operation.')
if __name__=='__main__':main()
