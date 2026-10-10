#!/usr/bin/env python3
"""Private developer-side verification. Run with the separately supplied sorted ZIP.

No private PDF, path or historic question text is emitted into GitHub/Firestore.
ZIP mapping itself is private; only sha/grade/edition/abstract evidence is public.
"""
from pathlib import Path, PurePosixPath
from collections import Counter
import hashlib, json, sys, zipfile


def verify(zip_path: Path, catalog_path: Path):
    c = json.loads(catalog_path.read_text(encoding='utf-8'))
    primary = {r['sha256']: r for r in c['sources']}
    archive = {r['sha256']: r for r in c['archiveMetadata']}
    assert not primary.keys() & archive.keys(), 'One paper used as both sources and archive'
    assert len(primary) == 73 and len(archive) == 37
    counts = Counter()
    with zipfile.ZipFile(zip_path) as z:
        index = json.loads(z.read('Alfik/INWENTARYZACJA.json'))
        rows = index['files']
        assert len(rows) == 110
        names = set(z.namelist())
        assert sum(name.lower().endswith('.pdf') for name in names) == 110
        seen_sha, seen_dest, seen_original = set(), set(), set()
        for row in rows:
            original = row['path']; relative = row['sortedPath']
            path = PurePosixPath(relative)
            assert not path.is_absolute() and '..' not in path.parts and '\\' not in relative
            assert row['sha256'] not in seen_sha
            assert relative not in seen_dest and original not in seen_original
            seen_sha.add(row['sha256']); seen_dest.add(relative); seen_original.add(original)
            assert 'Alfik/' + relative in names
            assert hashlib.sha256(z.read('Alfik/' + relative)).hexdigest() == row['sha256']
            match = primary.get(row['sha256'])
            if match is not None:
                assert row['school'] == 'primary' and row['documentType'] == 'questions'
                assert row['grades'] == [match['grade']]
                assert row['edition'] == match['editionId']
                assert row['questions'] == match['questionCount']
                assert relative.startswith(f"primary/grade-{match['grade']}/")
                counts['primary'] += 1
                counts['primary_questions'] += row['questions']
            else:
                r = archive.get(row['sha256'])
                assert r is not None
                assert r['school'] == row['school']
                assert r['documentType'] == row['documentType']
                assert r['questionCount'] == row['questions']
                assert r['editionId'] == row['edition']
                counts['archive'] += 1
                counts['other_questions'] += row['questions']
                if row['documentType'] == 'answer_key':
                    assert relative.startswith('keys/')
                    counts['keys'] += 1
                else:
                    assert relative.startswith(('secondary/', 'gimnasium/'))
                    counts[row['school']] += 1
        assert len(seen_sha) == 110
    assert counts == {'primary': 73, 'primary_questions': 2130, 'archive': 37,
                      'other_questions': 774, 'keys': 10, 'secondary': 18, 'gimnasium': 9}, counts
    print('PASS: all 110 PDF SHA-256, original/new paths, 73 SP / 2130 tasks;'
          ' 27 other-school / 774 tasks; 10 keys; no cross-school leakage')


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3):
        sys.exit('Usage: python3 tools/source-importer/verify-alfik-archive.py SORTED_PRIVATE_PDFS.zip [shared_catalog.json]')
    root = Path(__file__).resolve().parents[2]
    verify(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) == 3 else root / 'shared/generation/alfik.v1.json')
