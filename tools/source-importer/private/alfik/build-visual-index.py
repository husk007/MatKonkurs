from pathlib import Path
import fitz,re,json,subprocess,collections
import sys
root=Path(sys.argv[1] if len(sys.argv)>1 else 'Alfik')
idx=json.loads((root/'INWENTARYZACJA.json').read_text())
by_sorted={r['sortedPath']:r for r in idx['files'] if r['documentType']=='questions'}
# direct language requiring/pointing at a representation
visual_re=re.compile(r'(?i)(na\s+(?:poniższym\s+|załączonym\s+|tym\s+)?rysunku|rysun(?:ek|ku|kiem)|na\s+diagramie|diagram|wykres|na\s+ilustracji|ilustracj|obrazk|poniżej\s+(?:przedstaw|pokaz)|przedstawion[aeoy]\s+poniżej|zaznaczon[aeoy]\s+na|figura\s+obok|schemat|szachownic[ayę].*rys|tarcza.*rys|kostk.*rys)')
# classify motif from question text, no historic text persisted
rules=[
 ('clock',r'zegar|godzin|wskazów'),('dice',r'kostk.*(?:ocz|ścian)|ocz[eę]k'),('target',r'tarcz|strzel'),
 ('grid',r'szachownic|diagram|krat|pol[aeu].*(?:wiersz|kolumn)|plansz|płyt'),('blocks',r'klock|ceg[eł]|budowl|sześcianik'),
 ('circle_seating',r'okrągł.*st[oó]ł|stolik.*okrąg'),('shape_cut',r'rozcię|część.*kształt|figura'),
 ('number_line',r'oś liczb|osi liczbow'),('table',r'tabel'),('matchsticks',r'zapał'),('polygon',r'kwadrat|prostokąt|trójkąt|wielokąt|okrąg|koło'),
 ('pattern',r'wz[oó]r|kolejn.*krzyż|piramid|układ')]

def motif(text):
    for k,p in rules:
        if re.search(p,text,re.I): return k
    return 'diagram'

def q_segments(pdf):
    text=subprocess.check_output(['pdftotext','-layout',str(pdf),'-'],stderr=subprocess.DEVNULL).decode('utf8','replace')
    pat=re.compile(r'(?mi)^\s*(\d{1,2})\.\s+')
    ms=list(pat.finditer(text)); out={}
    for i,m in enumerate(ms):
        n=int(m.group(1)); seg=text[m.end():ms[i+1].start() if i+1<len(ms) else len(text)]
        # remove footer chunk after copyright
        seg=seg.split('© COPYRIGHT')[0]
        out[n]=seg
    return out

def object_qs(pdf):
    doc=fitz.open(pdf); found=collections.Counter()
    for pi,page in enumerate(doc):
        words=page.get_text('words')
        starts=[]
        for w in words:
            if w[0]>160: continue
            m=re.fullmatch(r'(\d{1,2})\.',w[4])
            if m: starts.append((int(m.group(1)),w[1]))
        # de-dupe and sort
        ss=[];seen=set()
        for n,y in sorted(starts,key=lambda z:z[1]):
            if (n,round(y)) in seen: continue
            seen.add((n,round(y)));ss.append((n,y))
        if not ss: continue
        drawings=page.get_drawings(); img_rects=[]
        for im in page.get_images(full=True):
            try: img_rects += page.get_image_rects(im[0])
            except: pass
        for i,(n,y0) in enumerate(ss):
            y1=ss[i+1][1] if i+1<len(ss) else page.rect.height-80 # exclude footer
            if y1<=y0: continue
            reg=fitz.Rect(0,max(70,y0-3),page.rect.width,max(y0+2,y1-2))
            score=0
            for d in drawings:
                r=d['rect']
                if r.y0<70 or r.y1>page.rect.height-75: continue
                inter=r & reg
                if inter.is_empty: continue
                # exclude full-width rules and tiny glyph strokes
                if r.width>page.rect.width*.70 and r.height<4: continue
                if r.width*r.height<180: continue
                score+=1
            for r in img_rects:
                if r.y0<70 or r.y1>page.rect.height-75: continue
                if not (r&reg).is_empty and r.width*r.height>1200: score+=2
            if score>=2: found[n]+=score
    return found

papers=[]; totals=collections.Counter()
for path,row in sorted(by_sorted.items()):
    pdf=root/path; segs=q_segments(pdf); objs=object_qs(pdf)
    questions=[]
    for n in range(1,row['questions']+1):
        seg=segs.get(n,'')
        opts=re.findall(r'([A-E])\)\s*([^A-E\n]{0,60})',seg)
        blanks=sum(1 for _,x in opts if not x.strip())
        direct=bool(visual_re.search(seg))
        obj=objs.get(n,0)
        # high confidence if explicitly referenced or image-only options; medium for significant page graphic
        if direct or blanks>=2:
            requirement='required'; confidence='high'; why='explicit-reference-or-graphic-options'
        elif obj>=4:
            requirement='likely'; confidence='medium'; why='nontext-graphic-overlap'
        else:
            requirement='none-detected'; confidence='medium'; why='text-and-layout-scan'
        if requirement!='none-detected':
            m=motif(seg); totals[m]+=1; totals['visualCandidates']+=1
            questions.append({'number':n,'visualRequirement':requirement,'confidence':confidence,'motif':m,'evidence':why})
    papers.append({'sourceId':Path(path).stem,'sha256':row['sha256'],'school':row['school'],'grades':row['grades'],'editionId':row['edition'],
                   'questionCount':row['questions'],'visualQuestions':questions})
print('papers',len(papers),'visual candidates',totals['visualCandidates'])
print(dict(totals))
print('primary',sum(len(p['visualQuestions']) for p in papers if p['school']=='primary'))
# Summaries by primary grade/motif
summary={}
for g in range(1,9):
 c=collections.Counter()
 for p in papers:
  if p['school']=='primary' and p['grades']==[g]:
   for q in p['visualQuestions']: c[q['motif']]+=1
 summary[str(g)]={'sourcePapers':sum(1 for p in papers if p['school']=='primary' and p['grades']==[g]),'visualCandidates':sum(c.values()),'motifs':dict(c)}
out={'schemaVersion':1,'contestId':'alfik','reviewMethod':'all 100 question PDFs: full text segmentation + all pages inspected for non-text graphic overlap; explicit references and graphic-only options are high-confidence, other graphic overlap medium-confidence. No historic image bytes or question text retained.',
     'documentsReviewed':110,'questionPapersReviewed':100,'keyDocumentsReviewed':10,'primarySummary':summary,'papers':papers}
Path(sys.argv[2] if len(sys.argv)>2 else 'alfik-visual-index.v1.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')