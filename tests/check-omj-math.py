import json, math, random, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
M=json.load(open(ROOT/'shared/generation/omj.v1.json',encoding='utf8'))

def rpn(expr,v):
    st=[]
    for t in expr.split():
        if t=='abs': st.append(abs(st.pop())); continue
        if t in ['+','-','*','/','%','min','max','gcd','lcm','pow']:
            b=st.pop();a=st.pop()
            if t=='+':x=a+b
            elif t=='-':x=a-b
            elif t=='*':x=a*b
            elif t=='/':
                assert b and a%b==0,(expr,v,a,b);x=a//b
            elif t=='%': assert b>0 and a>=0;x=a%b
            elif t=='min':x=min(a,b)
            elif t=='max':x=max(a,b)
            elif t=='gcd':x=math.gcd(a,b)
            elif t=='lcm':x=math.lcm(a,b)
            else: assert 0<=b<=10;x=a**b
            st.append(x);continue
        st.append(int(t) if re.fullmatch(r'-?\d+',t) else v[t])
    assert len(st)==1
    return st[0]

def semantic(i,v):
    a,b,c=v['a'],v['b'],v['c']
    return {
      'nt-gcd':lambda:math.gcd(a,b),'nt-lcm':lambda:math.lcm(a,b),'nt-remainder':lambda:v['n']%b,
      'nt-multiples':lambda:v['n']//b,'nt-arith-sum':lambda:a*(a+1)//2,'nt-consecutive-sum':lambda:a+(a+1)+(a+2),
      'nt-two-digit':lambda:abs((10*a+b)-(10*b+a)),'nt-count-even':lambda:v['n']//2,'nt-div6':lambda:a*(a+1)*(a+2),
      'nt-square-difference':lambda:v['x']**2-a*a,'nt-divisible-count':lambda:v['n']//b,'nt-gcd-neighbors':lambda:1,
      'nt-sum-odd':lambda:a*a,'nt-last-digit-ten':lambda:(a*b)%10,'nt-clock':lambda:(a+b)%12,
      'nt-common-multiple':lambda:math.lcm(a,b),'nt-sum-digits-multiple9':lambda:9-a-b,'nt-distance-multiples':lambda:b,
      'nt-euclid-step':lambda:1,'nt-factor-pair':lambda:v['n']//a,
      'alg-linear':lambda:v['n']-a,'alg-linear2':lambda:v['n']//a,'alg-average':lambda:(a+v['x'])//2,
      'alg-ratio':lambda:v['x']//a,'alg-percent10':lambda:v['n']//10,'alg-percent25':lambda:v['n']//4,
      'alg-increase':lambda:v['n']+v['n']//10,'alg-decrease':lambda:v['n']-v['n']//10,'alg-proportion':lambda:v['p']//a,
      'alg-sequence':lambda:v['y']+b,'alg-sumdiff':lambda:(v['s']+v['d'])//2,'alg-abs':lambda:abs(a-b),
      'geo-triangle-angle':lambda:180-a-b,'geo-rect-perimeter':lambda:2*(a+b),'geo-rect-area':lambda:a*b,
      'geo-triangle-area':lambda:v['base']*b//2,'geo-diagonals':lambda:a*(a-3)//2,'geo-interior-sum':lambda:(a-2)*180,
      'geo-exterior':lambda:360//v['n'],'geo-iso-base':lambda:(180-v['apex'])//2,'geo-supplement':lambda:180-a,
      'geo-square-perimeter':lambda:4*a,'geo-square-area':lambda:a*a,'geo-pythag345':lambda:5*a,'geo-pythag512':lambda:13*a,
      'geo-similar':lambda:v['x']//a,'geo-triangle-third-int':lambda:(a+b)-abs(a-b)-1,
      'comb-handshakes':lambda:a*(a-1)//2,'comb-outfits':lambda:a*b,'comb-routes':lambda:a*b,'comb-pairs':lambda:a*(a-1)//2,
      'comb-pigeon':lambda:a+1,'comb-two-stage':lambda:a*b,'comb-inclusion':lambda:a+b-c,'comb-grid-path2':lambda:a+1,
      'sp-cube-edges':lambda:12*a,'sp-cuboid-volume':lambda:a*b*c,'sp-cuboid-edge-sum':lambda:4*(a+b+c),
      'sp-shared-faces':lambda:a-1,'sp-cube-volume':lambda:a**3,
    }[i]()

def ranges(spec):
    d={}
    for raw in filter(None,spec.split(',')):
        k,lo,hi=raw.split(':');d[k]=(int(lo),int(hi))
    return d

def instantiate(f,rng):
    spec=ranges(f[4]);v={}
    for name in ['a','b','c']:
        lo,hi=spec.get(name,(1,3) if name=='c' else (2,12));v[name]=rng.randint(lo,hi)
    for e in f[5].split(';'):
        k,expr=e.split('=',1);v[k]=rpn(expr,v)
    return v

checks=0
for f in M['testBank']:
    for seed in range(800):
        v=instantiate(f,random.Random(seed*1009+hash(f[0])%100000))
        got=v['ans'];want=semantic(f[0],v)
        assert got==want,(f[0],v,got,want)
        assert -10**9<=got<=10**9
        checks+=1
print('OMJ independent semantic math PASS',checks)
# Static open-task sanity: unique prompts, substantial solutions, no source-like placeholders/URLs.
opens=M['openBank']
assert len(opens)==30 and len({x[0] for x in opens})==30 and len({x[4] for x in opens})==30
for x in opens:
    assert len(x[4])>=30 and len(x[6])>=50 and 'http' not in x[4].lower() and 'http' not in x[6].lower()
print('OMJ open bank static PASS',len(opens))
