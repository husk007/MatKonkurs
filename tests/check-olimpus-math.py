import json, random, re, sys
D=json.load(open(sys.argv[1],encoding='utf-8'))
assert D['version']=='olimpus-sources-2026-v1' and len(D['bank'])==81 and len(D['sources'])==10

def calc(expr,v):
    st=[]
    for t in expr.split():
        if re.fullmatch(r'-?\d+',t): st.append(int(t)); continue
        if t in v: st.append(v[t]); continue
        if t=='abs': st.append(abs(st.pop())); continue
        b=st.pop();a=st.pop()
        if t=='+':x=a+b
        elif t=='-':x=a-b
        elif t=='*':x=a*b
        elif t=='/': assert b and a%b==0;x=a//b
        elif t=='%': assert b>0 and a>=0;x=a%b
        elif t=='min':x=min(a,b)
        elif t=='max':x=max(a,b)
        elif t=='gcd':
            import math;x=math.gcd(a,b)
        elif t=='lcm':
            import math;x=math.lcm(a,b)
        elif t=='pow': assert 0<=b<=10;x=a**b
        else: raise AssertionError(t)
        assert abs(x)<=10**9;st.append(x)
    assert len(st)==1;return st[0]

def instantiate(f,r):
    ranges={}
    for row in filter(None,f[4].split(',')):
        k,lo,hi=row.split(':');ranges[k]=(int(lo),int(hi))
    v={k:r.randint(lo,hi) for k,(lo,hi) in ranges.items()}
    for row in filter(None,f[5].split(';')):
        k,e=row.split('=',1);assert k not in v;v[k]=calc(e,v)
    assert 'ans' in v and isinstance(v['ans'],int)
    text=f[6]
    for token in re.findall(r'\{([^{}]+)\}',text): assert token.split('|')[0] in v
    return v['ans']

checks=0
for f in D['bank']:
    for seed in range(600):
        instantiate(f,random.Random((hash(f[0])&0xffffffff)^seed));checks+=1
for g in range(4,9):
    p=next(x for x in D['profiles'] if x['grade']==g);assert p['count']==30 and p['startPoints']==120 and p['eligibleFamilyCount']>=60
    assert len([f for f in D['bank'] if f[3]<=g])==p['eligibleFamilyCount']
print('OLIMPUS MATH CHECK PASS',checks)
