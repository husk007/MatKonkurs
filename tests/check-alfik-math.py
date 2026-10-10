"""Independent solvers read only newly authored rendered prompts, not answer formulas.
Source historical questions are never included. Input is generated JSONL.
"""
from fractions import Fraction as F
from itertools import combinations, permutations
import json,math,re,sys,collections

def unique(values):
 values=list(values);assert len(values)==1,values
 return values[0]

def solve(f,p):
 n=[int(x) for x in re.findall(r'-?\d+',p)]
 if f=='missing-summand':return n[1]-n[0]
 if f=='missing-minuend':return sum(n)
 if f=='equal-boxes':return F(n[1],n[0])
 if f=='queue-complement':return n[0]-n[1]
 if f=='string-pieces':return len(range(n[0]))+1
 if f=='rectangular-dots':return sum(n[1] for _ in range(n[0]))
 if f=='price-change':return n[1]-n[0]
 if f=='same-coins':return F(n[1],n[0])
 if f=='fixed-age-gap':return (n[1]+n[2])-(n[0]+n[2])
 if f=='elapsed-hours':return F((n[2]*60+n[3])-(n[0]*60+n[1]),60)
 if f=='missing-die':return unique(x for x in range(1,7) if x+n[1]==n[0])
 if f=='arithmetic-next':assert n[1]-n[0]==n[2]-n[1];return 2*n[2]-n[1]
 if f=='reverse-two-steps':return n[2]+n[1]-n[0]
 if f=='three-equivalent-tokens':return F(n[1]-n[0],3)
 if f=='two-type-capacity':return sum([2]*n[0]+[3]*n[1])
 if f=='recolor-equality':return unique(x for x in range(n[0]+1) if n[0]-x==n[1]+x)
 if f=='two-leg-walk':return n[0]+n[1]-n[2]+n[3]
 if f=='four-side-frame':return sum(n*2)
 if f=='grid-hole':return sum(0<i<n[0]-1 and 0<j<n[1]-1 for i in range(n[0]) for j in range(n[1]))
 if f=='purchase-two-types':return n[0]*n[1]+n[2]*n[3]+n[4]
 if f=='coin-count-from-sum':return unique(x for x in range(n[0]+1) if n[0]-x+2*x==n[1])
 if f=='sleep-duration':return F(24*60+n[2]*60+n[3]-n[0]*60-n[1],60)
 if f=='offset-clock-gap':return n[0]-(-n[1])
 if f=='same-total-transfer':return n[0]-n[2]+n[1]+n[2]
 if f=='two-balances':return n[1]-F(n[0],2)
 if f=='sum-and-difference':return F(n[0]-n[1],2)
 if f=='pair-sums':return F(n[0]+n[1]-n[2],2)
 if f=='three-sharing-stairs':return unique(x for x in range(n[0]+1) if x+(x+n[1])+(x+n[1]+n[2])==n[0])
 if f=='two-price-equations':return 2*n[1]-n[0]
 if f=='two-packets-remainder':return F(n[2]+n[0]+n[1],2)
 if f=='odd-grid-weight':return sum(n[1] if (i+j)%2==0 else n[2] for i in range(n[0]) for j in range(n[0]))
 if f=='cut-each-piece':return sum(2 for _ in range(n[0]+1))
 if f=='time-group-growth':return F(n[1],n[0])
 if f=='layer-removal':return n[1]*n[2]
 if f=='split-longer-piece':return F(n[0]+n[1],2)
 if f=='row-capacity-spare':return n[0]*n[1]-n[2]
 if f=='missing-subtrahend':return n[0]-n[1]
 if f=='ordered-number-slot':return list(range(n[0],n[1]+1))[-2]
 if f=='cross-arm-count':return 4*n[0]+1
 if f=='next-square-array':assert n[0]==n[1];return (n[0]+1)*(n[1]+1)
 if f=='coin-value-not-count':return sum([2]*n[0]+[1]*n[1])
 if f=='minutes-in-quarters':return n[0]*n[1]
 if f=='nested-addition':return sum(n)
 if f=='known-pair-symbol':return n[0]+n[1]+n[0]
 if f=='equal-jumps':return F(n[1]-n[0],2)
 if f=='queue-two-positions':return len(range(n[0]+1,n[1]))
 if f=='three-dice-equal':return unique(x for x in range(1,7) if n[1]+2*x==n[0])
 if f=='equal-price-replacement':return F(n[0],2)
 if f=='grid-new-row-column':return (n[0]+1)*(n[1]+1)-n[0]*n[1]
 if f=='two-losses-original':return sum(n)
 if f=='two-steps-of-growth':return sum(n)
 if f=='half-units':return 2*n[0]+1
 if f=='rectangular-repeated-border':return sum(i in (0,n[0]-1) or j in (0,n[0]-1) for i in range(n[0]) for j in range(n[0]))
 if f=='opposite-equal-sides':return F(n[1]-2*n[0],2)
 if f=='recolor-target-difference':return unique(x for x in range(n[0]+1) if n[0]-x-(n[1]+x)==n[2])
 if f=='two-equal-prices-with-rest':return F(n[0]-n[1],2)
 if f=='alternating-odd-pattern':return len(range(0,n[0],2))
 if f=='sum-of-growing-rows':return sum(n[1]+i for i in range(n[0]))
 if f=='equalizing-additions':return n[0]+n[2]-n[1]
 if f=='symbol-equation-zero':return unique(x for x in range(0,100) if x*n[0]==x)
 if f=='digit-value':return int(str(n[0])+str(n[1]))
 if f=='unit-fraction-count':return F(n[0],n[1])
 if f=='clock-minute-rotation':return n[0]*360
 if f=='fraction-of-amount':return F(n[0]*n[2],n[1])
 if f=='cube-volume':return (n[0]//n[1])**3
 if f=='smallest-remainder-bound':return max(x%n[0] for x in range(3*n[0]))
 if f=='double-round-robin':return 2*len(list(combinations(range(n[0]),2)))
 if f=='digits-repeated-position':return int(str(n[0])*2)
 if f=='digits-used-in-pages':return sum(len(str(x)) for x in range(n[0],n[1]+1))
 if f=='change-denomination':return F(n[0]*n[1],F(n[1],2))
 if f=='unit-price-ratio':return F(n[1],n[0])*n[2]
 if f=='rectangle-scale-area':return n[0]**2
 if f=='lcm-bells':return next(t for t in range(1,n[0]*n[1]+1) if t%n[0]==0 and t%n[1]==0)
 if f=='remaining-fraction':return n[0]*(1-F(1,2)-F(1,3))
 if f=='heads-and-wheels':return unique(x for x in range(n[0]+1) if 4*x+2*(n[0]-x)==n[1])
 if f=='shared-square-chain':
  edges=set()
  for x in range(n[0]):
   pts=[(x,0),(x+1,0),(x+1,1),(x,1)]
   for i in range(4):edges.add(tuple(sorted((pts[i],pts[(i+1)%4]))))
  return len(edges)
 if f=='painted-cube-interior':return sum(0<x<n[0]-1 and 0<y<n[0]-1 and 0<z<n[0]-1 for x in range(n[0]) for y in range(n[0]) for z in range(n[0]))
 if f=='gcd-tiling':return max(d for d in range(1,min(n)+1) if n[0]%d==n[1]%d==0)
 if f=='same-perimeter-area':assert n[1]==n[2];return n[0]**2-(n[0]+n[1])*(n[0]-n[2])
 if f=='three-part-ratio':return F(n[0],sum(n[1:]))*max(n[1:])
 if f=='parking-progression':return sum(n[0]+i*n[1] for i in range(n[2]))
 if f=='constant-area-half':return F(n[0],F(1,2))
 if f=='smallest-both-colors':return max(n)+1
 if f=='digit-swap-difference':return n[0]-int(str(n[0])[::-1])
 if f=='floor-negative':return math.floor(F(n[0],n[1]))
 if f=='prism-edges':return n[0]+n[0]+n[0]
 if f=='polygon-diagonals':return sum((j-i)!=1 and (i,j)!=(0,n[0]-1) for i,j in combinations(range(n[0]),2))
 if f=='modular-sum':return ((n[0]+2*n[2])+(n[1]+3*n[2]))%n[2]
 if f=='rotations-per-second':return F(n[0]*360,60)
 if f=='regular-polygon-angle-sum':return sum([180]*(n[0]-2))
 if f=='scale-volume-ratio':return n[0]**3
 if f=='consecutive-mean':return F(n[1],n[0])-F(n[0]-1,2)
 if f=='percentage-composition':return 100-F((100+n[0])*(100-n[1]),100)
 if f=='weighted-average':return n[0]*n[1]+n[2]*2*n[1]
 if f=='triangle-largest-integer':return max(x for x in range(1,sum(n)) if n[0]+x>n[1] and n[1]+x>n[0])
 if f=='gcd-lcm-product':return F(n[0]*n[1],n[2])
 if f=='scale-area-conversion':return (F(n[0]*n[1],n[2]))**2
 if f=='prism-vertices-faces':return 2*(n[0]-2)
 if f=='clock-angle-half-hour':
  diff=abs(F((n[0]%12)*360,12)+F(n[1],2)-6*n[1]);return min(diff,360-diff)
 if f=='pair-tournament-missing':return len(list(combinations(range(n[0]),2)))-n[1]
 if f=='area-change-find-side':return unique(x for x in range(1,n[1]+1) if (x+n[0])**2-x*x==n[1])
 if f=='three-digit-codes':return len(list(permutations(range(n[0],n[1]+1),3)))
 if f=='mean-add-one':return (n[0]+1)*n[2]-n[0]*n[1]
 if f=='travel-harmonic-mean':return F(2,F(1,n[0])+F(1,n[1]))
 if f=='pyramid-euler':return (n[0]+1)+(n[0]+1)-2*n[0]
 if f=='exact-discount-reversal':return 100*F(n[1]-n[0],n[1])
 if f=='absolute-interval-count':return sum(abs(x)+abs(x-n[0])==n[1] for x in range(-n[0]-1,2*n[0]+2))
 if f=='remainder-of-product':return ((n[1]+n[0])* (n[2]+2*n[0]))%n[0]
 raise AssertionError(f)

if __name__=='__main__':
 counts=collections.Counter()
 for line in open(sys.argv[1]):
  row=json.loads(line);value=solve(row['family'],row['prompt'])
  assert value==row['answer'],(row['family'],row['prompt'],row['answer'],value)
  counts[row['family']]+=1
 print('PASS',sum(counts.values()),'answers recalculated from new rendered prompts;',len(counts),'families')
