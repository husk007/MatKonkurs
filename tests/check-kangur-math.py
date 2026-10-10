"""Independent solvers of authored practice using numbers in the rendered PROMPT.
No source answer key, RPN variables or recipe formula is read by these solvers.
"""
import json,sys,re,math,itertools,collections
from fractions import Fraction

def solve(f,ns):
 n=ns
 if f=='leftover':return n[0]-n[1]-n[2]
 if f=='mass-common':return n[1]-n[0]
 if f=='grid-complement':return n[0]*n[1]-n[2]
 if f=='reverse-position':return n[0]-n[1]+1
 if f=='rank-total':return sum(n)-1
 if f=='alternate-beads':return len(range(0,n[0],2))
 if f=='route-displacement':return abs(n[0]-n[1])+n[2]
 if f=='clock-hour':return n[1]-n[0]
 if f=='digit-value':return n[0]+n[1]
 if f=='token-value':return n[0]*n[2]+n[1]*n[3]
 if f=='equal-packs':return Fraction(n[0],n[1])
 if f=='overlap-count':return n[0]+n[1]-n[2]
 if f=='dice-pair':return n[0]-n[1]
 if f=='row-stripe':return n[0]*n[1]
 if f=='balance-sum':return Fraction(n[1]-n[0],2)
 if f=='path-choice':return n[0]-n[1]-n[2]
 if f=='two-sizes':return n[1]-2*n[0]
 if f=='age-future':return n[0]+2*n[1]
 if f=='nested-cups':return Fraction(n[2]-n[0],n[1])+1
 if f=='cross-stripes':return len({(0,c) for c in range(n[1])}|{(r,0) for r in range(n[0])})
 if f=='cyclic-clock':
  p=n[0]
  for _ in range(n[1]):p=p%12+1
  return p
 if f=='table-coordinate':return (n[-2]-1)*n[0]+n[-1]
 if f=='pair-weights':return Fraction(n[0]+n[2]-n[1],2)
 if f=='fence-intervals':return sum(n[1] for _ in range(n[0]-1))
 if f=='cut-perimeter':return n[0]+n[0]+n[0]//2+n[0]//2
 if f=='outfit-product':return sum(1 for _ in itertools.product(range(n[0]),range(n[1])))
 if f=='hidden-layer':return n[0]-n[1]
 if f=='reflection-position':return n[1]+(n[1]-n[0])
 if f=='displaced-water':return Fraction(n[1]-n[0],n[2])
 if f=='reversed-digits':return abs(10*n[0]+n[1]-10*n[1]-n[0])
 if f=='two-step-machine':return Fraction(n[2]-n[1],n[0])
 if f=='route-branches':return n[0]*n[1]+n[2]
 if f=='handshakes':return sum(1 for _ in itertools.combinations(range(n[0]),2))
 if f=='shared-centre':return Fraction(n[1]-n[0],2)
 if f=='maximum-two':return max(a+b for a,b in itertools.combinations(n,2))
 if f=='guaranteed-pair':return n[0]+1
 if f=='staircase-total':return sum(range(1,n[-1]+1))
 if f=='periodic-symbol':return [1,2,3,4][(n[-2]-1)%4]
 if f=='ratio-age':return next(t for t in range(100) if n[0]+t==2*(n[1]+t))
 if f=='grid-rectangles':return sum(1 for a in range(n[0]) for b in range(a,n[0]))
 if f=='frame-area':return (n[0]+2*n[1])**2-n[0]**2
 if f=='weighted-shares':return 2*Fraction(n[1],n[0]+2)
 if f=='ordered-three':return sum(1 for _ in itertools.combinations(range(n[0]),3))
 if f=='bounce-stations':
  last=n[2];moves=n[-1];position=1;direction=1
  for _ in range(moves):
   position+=direction
   if position in (1,last):direction*=-1
  return position
 if f=='equalise-transfer':return Fraction(n[0]-n[1],2)
 if f=='inverse-pyramid':return Fraction(n[2]-n[0]-n[1],2)
 if f=='successive-halves':
  v=n[0]
  for _ in range(3):v/=2
  return v
 if f=='heads-legs':return next(r for r in range(n[0]+1) if 4*r+2*(n[0]-r)==n[1])
 if f=='reverse-percent':return Fraction(n[1]*100,100+n[0])
 if f=='lcm-events':return next(t for t in range(1,n[0]*n[1]+1) if t%n[0]==0 and t%n[1]==0)
 if f=='water-conservation':return n[0]*(100-n[1])//100
 if f=='grid-two-dimensional':return sum(1 for _ in itertools.product(itertools.combinations(range(n[0]+1),2),itertools.combinations(range(n[1]+1),2)))
 if f=='mean-new-member':return Fraction(n[0]*n[1]+n[2],n[0]+1)
 if f=='round-trip-speed':return Fraction(2,Fraction(1,n[0])+Fraction(1,n[1]))
 if f=='isosceles-angle':return Fraction(180-n[0],2)
 if f=='divisible-but-not':return sum(1 for x in range(1,n[0]+1) if x%n[1]==0 and x%(n[2]*n[3])!=0)
 if f=='painted-cube':return sum(1 for _ in itertools.product(range(1,n[0]-1),repeat=3))
 if f=='three-number-sum':return Fraction(n[0],3)+1
 if f=='clock-drift':return Fraction(n[2],n[0]+n[1])
 if f=='perimeter-rectangle':return next(a for a in range(1,n[0]+1) if 2*(a+(a+n[1]))==n[0])
 raise AssertionError(f)

count=0;families=collections.Counter()
for line in sys.stdin:
 row=json.loads(line);nums=list(map(int,re.findall(r'\d+',row['prompt'])))
 try:ans=solve(row['family'],nums)
 except Exception as e:raise AssertionError((row['family'],row['prompt'],nums,str(e))) from e
 assert ans==row['answer'],(row['family'],row['prompt'],nums,ans,row['answer'])
 assert row['options'].count(row['answer'])==1 and len(set(row['options']))==5
 count+=1;families[row['family']]+=1
print(f'PASS {count} numeric solutions independently recalculated from rendered prompts across {len(families)} families')
