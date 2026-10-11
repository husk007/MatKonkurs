#!/usr/bin/env python3
import json, re
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
origins=json.loads((ROOT/'reference/alfik/origins.json').read_text(encoding='utf-8'))
complete=json.loads((ROOT/'reference/alfik/pdfs/COMPLETE.json').read_text(encoding='utf-8'))

assert origins['schemaVersion']==1
assert origins['baseUrl']=='https://jersz.pl/wp-content/uploads/'
assert complete['schemaVersion']==1

rows=origins['files']
done=complete['files']
assert len(rows)==110, len(rows)
assert len(done)==110, len(done)

origin_by_path={}
sha_seen=set()
for row in rows:
    assert isinstance(row,list) and len(row)==3
    sha,suffix,path=row
    assert re.fullmatch(r'[0-9a-f]{64}',sha)
    assert sha not in sha_seen
    sha_seen.add(sha)
    assert suffix and not suffix.startswith('/') and '..' not in Path(suffix).parts
    assert path.endswith('.pdf') and not path.startswith('/') and '..' not in Path(path).parts
    assert path not in origin_by_path
    origin_by_path[path]=sha

complete_by_path={}
for row in done:
    path=row['path']; sha=row['sha256']; size=row['bytes']
    assert path.endswith('.pdf') and path not in complete_by_path
    assert re.fullmatch(r'[0-9a-f]{64}',sha)
    assert isinstance(size,int) and 0 < size <= 8*1024*1024
    complete_by_path[path]=sha

assert complete_by_path==origin_by_path
assert sum(row['bytes'] for row in done) < 64*1024*1024
print('PASS Alfik private reference index: 110 unique canonical PDFs, path/SHA sets identical')
