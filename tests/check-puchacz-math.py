from pathlib import Path
from itertools import combinations,permutations
from fractions import Fraction
import re,math,collections,json,sys

def solve(f,p):
 n=list(map(int,re.findall(r'\d+',p)))
 if f=='missing-total':return n[1]-n[0]
 if f=='reverse-machine':return Fraction(n[1]-n[0],2)
 if f=='balanced-equation':return n[1]+n[2]-n[0]
 if f=='sum-difference':return Fraction(n[0]-n[1],2)
 if f=='symbol-substitution':return n[1]-Fraction(n[0],2)
 if f=='digit-constraints':
  values=[x for x in range(10,100) if x//10==n[0] and x//10+x%10==n[1]]
  assert len(values)==1
  return values[0]
 if f=='digit-swap':return n[0]-int(str(n[0])[::-1])
 if f=='count-multiples':return sum(x%n[2]==0 for x in range(n[0],n[1]+1))
 if f=='rounding-range':return sum(x%2==0 and 10*((x+5)//10)==n[-1] for x in range(n[-1]+15))
 if f=='rectangle-perimeter':return n[1]//2-n[0]
 if f=='grid-border':return sum(i in(0,n[0]-1) or j in (0,n[1]-1) for i in range(n[0]) for j in range(n[1]))
 if f=='rectangle-cut':return 4*(n[2]+n[3])-2*(n[0]+n[1])
 if f=='fraction-part':return sum(x%n[-1]==0 for x in range(n[0],n[1]+1))
 if f=='fraction-equivalent':return Fraction(n[0]*n[2],n[1])
 if f=='fraction-remaining':return n[0]*(1-Fraction(1,2)-Fraction(1,3))
 if f=='unit-price':return Fraction(n[1],n[0])*n[2]
 if f=='coin-minimum':
  dp=[0]+[10**6]*n[-1]
  for v in range(1,len(dp)):dp[v]=1+min(dp[v-c] for c in (1,2,5) if c<=v)
  return dp[-1]
 if f=='two-prices':return 2*n[1]-n[0]
 if f=='elapsed-time':return n[2]*60+n[3]-n[0]*60-n[1]
 if f=='clock-offset':return sum(n)
 if f=='period-meeting':return next(t for t in range(1,n[0]*n[1]+1) if t%n[0]==t%n[1]==0)
 if f=='work-breaks':return sum([n[1]]*n[0]+[n[2]]*(n[0]-1))
 if f=='route-choices':return len([(a,b) for a in range(n[0]) for b in range(n[1]) if (a,b)!=(0,0)])
 if f=='order-cards':
  options=[x.index('D')+1 for x in permutations('ABCD') if x.index('A')==n[-1]-1 and x.index('B')==x.index('A')+1 and x.index('C')<x.index('D')]
  assert len(options)==1
  return options[0]
 if f=='growing-rectangle':return len([(x,y) for x in range(n[-1]) for y in range(n[-1]+1)])
 if f=='shared-matchsticks':
  edges=set()
  for x in range(n[0]):
   pts=[(x,0),(x+1,0),(x+1,1),(x,1)]
   for i in range(4):edges.add(tuple(sorted([pts[i],pts[(i+1)%4]])))
  return len(edges)
 if f=='triangular-rows':return sum(len(range(x)) for x in range(1,n[0]+1))
 if f=='parity-removal':return len([x for x in range(n[0],n[1]+1) if x%2])
 if f=='table-total':return n[-1]-sum(n[2:5])
 if f=='roman-value':
  word=re.findall(r'\b[IVXLCDM]+\b',p)[0]; v={'I':1,'V':5,'X':10,'L':50,'C':100,'D':500,'M':1000}
  return sum(-v[x] if i<len(word)-1 and v[x]<v[word[i+1]] else v[x] for i,x in enumerate(word))
 if f=='segment-pairs':return len(list(combinations(range(n[0]),2)))
 if f=='cube-layers':return len([(x,y,z) for x in range(n[0]) for y in range(n[1]) for z in range(n[2])])
 if f=='walk-distance':return n[1]-n[2]+n[3]
 if f=='box-capacity':return min(x for x in range(n[1]+1) if x*n[0]>=n[1])
 if f=='arithmetic-sum':return sum(n[0]+i*n[1] for i in range(n[2]))
 if f=='pair-sums':return sum(sum(pair)==n[2] for pair in combinations(range(n[0],n[1]+1),2))
 raise AssertionError(f)
counts=collections.Counter()
for line in Path(sys.argv[1]).read_text().splitlines():
 f,p,a,s=line.split('\t')
 expected=solve(f,p)
 assert expected==int(a),(f,p,a,expected)
 counts[f]+=1
print('PASS',sum(counts.values()),'numeric answers independently recomputed from prompts across',len(counts),'families')
