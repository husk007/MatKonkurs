from pathlib import Path
import re,json,subprocess,hashlib
import sys
root=Path(sys.argv[1] if len(sys.argv)>1 else 'Alfik')
index=json.loads((root/'INWENTARYZACJA.json').read_text())
# normalized category columns as they appear in bundled key tables
cols={
2015:['sp2','sp3','sp4','sp5','sp6','gm1','gm2','gm3','lic1','lic2-3'],
2016:['sp2','sp3','sp4','sp5','sp6','gm1','gm2','gm3','lic1','lic2-3'],
2017:['sp2','sp3','sp4','sp5','sp6','sp7','gm2','gm3','lic1','lic2-3'],
2018:['sp2','sp3','sp4','sp5','sp6','sp7','sp8','gm3','lic1','lic2-3'],
2019:['sp2','sp3','sp4','sp5','sp6','sp7','sp8','lic1','lic2-3'],
2021:['sp1','sp2','sp3'], # FEB key only
2022:['sp1','sp2','sp3','sp4','sp5','sp6','sp7','sp8','lic1','lic2-3-4'],
2023:['sp1','sp2','sp3','sp4','sp5','sp6','sp7','sp8','lic1','lic2-3-4'],
2024:['sp1','sp2','sp3','sp4','sp5','sp6','sp7','sp8','lic1','lic2-3-4'],
2025:['sp1','sp2','sp3','sp4','sp5','sp6','sp7','sp8','lic1','lic2-3-4'],
}
# For each key text, locate answer pairs by x position from row 1.
pair_re=re.compile(r'(?<!\d)(\d{1,2})\s+([A-E]{1,2}|[TN]{4}|\*)(?=\s|$)')
allkeys={}
for year,cats in cols.items():
    pdf=next((root/'keys'/str(year)).glob('*.pdf'))
    text=subprocess.check_output(['pdftotext','-layout',str(pdf),'-'],stderr=subprocess.DEVNULL).decode('utf8','replace')
    lines=text.splitlines()
    row1=None
    for line in lines:
        ms=list(pair_re.finditer(line))
        if len(ms)==len(cats) and all(m.group(1)=='1' for m in ms): row1=ms;break
    if row1 is None: raise RuntimeError(f'no row1 {year}')
    xpos=[m.start() for m in row1]
    out={c:{} for c in cats}
    for line in lines:
        ms=list(pair_re.finditer(line))
        for m in ms:
            n=int(m.group(1)); ans=m.group(2)
            j=min(range(len(xpos)),key=lambda i:abs(xpos[i]-m.start()))
            # require rough column proximity
            if abs(xpos[j]-m.start())>9: continue
            out[cats[j]][n]=ans
    allkeys[year]=out
# Override/augment 2021 November from official JERSZ report 24 Nov 2021.
sp2021={
'sp1':'C E D D C D D D D C C D C E C D C C E E B B D B',
'sp2':'D C D E B A D C D C D A D C E B B C A C D C B D D E E B C C',
'sp3':'C D E B E B C C B C D C C E D B D D E D D D C C E E D B D C',
'sp4':'A B B D D A D C C C A D C D B D E D B E B C B C B C C D D A',
'sp5':'C D B D B C B D A B A C B C D C B C B C B D D B D D C E A C',
'sp6':'B C E C E E E C C C D D D D B E D C E C B E A E B E C D C E',
'sp7':'B E B D D C D D C E C C E B C C C B C C A E C D C D B D A B',
'sp8':'E E D E E C E C D D C D B B D A E D B D C E A D B A B B A D',
}
lic2021={
'lic1':['TTTT','TNNN','TTTT','NTNT','TTTN','TTTT','NTNT','TNTN','NTTT','TNNT','TTNN','NNNT','NNTT','NTNN','TTNT','NTTT','TTTN','NNTN','TNNN','NTTN','TTTT','NTTN','TTTT','TNTN','TTTT','TTTT','NTTT','TTTT'],
'lic2-3':['TNNT','TTNT','TNTN','TNTT','NTNT','TTTN','TTTN','TNTN','TTTT','TTNT','NTTN','TTTT','TTTN','TTTT','TTNT','TNTN','TNTT','TTNT','TTTN','TNNT','TTNT','NNTN','TNNT','NTTT','TTTN','TNNN','TNTT','NNTN'],
}
nov2021={k:{i+1:v for i,v in enumerate(s.split())} for k,s in sp2021.items()}
nov2021.update({k:{i+1:v for i,v in enumerate(vs)} for k,vs in lic2021.items()})

def paper_cat(row):
    sp=row['sortedPath']
    if row['school']=='primary': return 'sp'+str(row['grades'][0])
    if row['school']=='gimnasium': return 'gm'+str(row['grades'][0])
    if row['school']=='secondary':
        g='-'.join(map(str,row['grades']))
        return 'lic'+g
    return None

papers=[]; missing=[]; totalanswers=0
for row in index['files']:
    if row['documentType']!='questions': continue
    cat=paper_cat(row); edition=row['edition']; year=int(edition[:4])
    if edition=='2021-nov':
        key=nov2021.get(cat,{})
        provenance={'kind':'official_report','source':'JERSZ AM_sprawozdanie_2021-2022.pdf','publishedFor':'24 listopada 2021'}
    elif edition=='2021-feb':
        key=allkeys[2021].get(cat,{})
        provenance={'kind':'bundled_key_pdf','keyYear':2021,'scope':'February 2021 class I-III key'}
    else:
        key=allkeys.get(year,{}).get(cat,{})
        provenance={'kind':'bundled_key_pdf','keyYear':year}
    qc=row['questions']
    answers=[]
    for n in range(1,qc+1):
        raw=key.get(n)
        if raw is None:
            missing.append((row['sortedPath'],n,cat,edition)); continue
        if raw=='*': item={'number':n,'status':'cancelled','accepted':'any_or_blank'}
        elif set(raw)<=set('TN') and len(raw)==4: item={'number':n,'status':'keyed','truthVector':list(raw)}
        elif re.fullmatch(r'[A-E]{1,2}',raw): item={'number':n,'status':'keyed','accepted':list(raw)}
        else: raise ValueError(raw)
        answers.append(item); totalanswers+=1
    papers.append({'sourceId':Path(row['sortedPath']).stem,'editionId':edition,'school':row['school'],'grades':row['grades'],
                   'sha256':row['sha256'],'questionCount':qc,'answerCount':len(answers),'provenance':provenance,'answers':answers})
print('papers',len(papers),'answers',totalanswers,'missing',len(missing))
if missing:
    print('MISSING',missing[:50]); raise SystemExit(1)
# anomalies
an=[]
for p in papers:
 for a in p['answers']:
  if a.get('status')=='cancelled' or len(a.get('accepted',[]))>1: an.append((p['sourceId'],a))
print('anomalies',len(an),an[:30])
out={'schemaVersion':1,'contestId':'alfik','generatedFrom':{'bundledKeyPdfs':10,'officialMissingKeySource':'JERSZ report for 24 Nov 2021'},
     'coverage':{'documents':110,'questionPapers':100,'answerKeyDocuments':10,'questionPositions':sum(p['questionCount'] for p in papers),'coveredPositions':totalanswers,'missingPositions':0},
     'notes':['Historical keys are developer-only evidence. Do not package this file into APK/PWA or public Firebase.',
              'Cancelled tasks preserve any/blank acceptance. Multiple accepted letters are preserved, not collapsed.',
              '2021 bundled key matches the February I-III papers. November 2021 coverage comes from the official JERSZ competition report.'],
     'papers':papers}
Path(sys.argv[2] if len(sys.argv)>2 else 'alfik-answer-keys.v1.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')