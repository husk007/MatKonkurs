import sys,json,re,math,itertools
from fractions import Fraction

def nums(s): return [int(x) for x in re.findall(r'\d+',s)]
def solve(f,n):
 if f=='missing-total': return n[-1]-n[0]-n[1]
 if f=='missing-addend': return n[0]-n[1]
 if f=='difference': return n[0]-n[1]
 if f=='inverse-gift': return n[0]+n[1]
 if f=='age-future': return n[0]+n[1]
 if f=='queue-total': return n[0]+n[1]+1
 if f=='sequence-next': return n[2]+(n[1]-n[0])
 if f=='cycle-count': return n[0]//3
 if f=='money-change': return n[1]-n[0]
 if f=='elapsed-minutes': return n[1]-n[0]
 if f=='cuts-pieces': return n[0]+1
 if f=='equal-bags': return n[0]//2
 if f=='rectangle-perimeter': return 2*(n[0]+n[1])
 if f=='square-perimeter': return 4*n[0]
 if f=='grid-count': return n[0]*n[1]
 if f=='coin-count-two': return n[1]//n[0]
 if f=='birds-legs': return 2*n[0]
 if f=='bicycle-wheels': return 2*n[0]
 if f=='outfit-count': return n[0]*n[1]
 if f=='number-line': return n[0]+n[1]-n[2]
 if f=='next-even': return n[0]+2
 if f=='two-digit-number': return 10*n[0]+n[1]
 if f=='equal-sharing': return n[0]//n[1]
 if f=='row-gaps': return (n[0]-1)*n[1]
 if f in ('same-total-transfer','sum-invariant'): return n[0]+n[1]
 if f=='machine-double-plus': return 2*n[1]+n[0] if 'dodaje' in '' else None
 # prompt order is added b first, then input a
 if f=='folded-holes': return 2*n[0]
 if f=='border-stones': return 4*n[0]+4
 if f=='predecessor': return n[0]-1
 if f=='stairs-remaining': return n[0]-n[1]
 if f=='missing-plates': return n[0]-n[1]
 if f=='triangle-sides-total': return 3*n[0]
 if f=='return-to-start': return n[0]-n[1]
 if f=='weeks-days': return 7*n[0]+n[1]
 if f=='meter-complement': return 100-n[0]
 if f=='cost-groups': return n[0]*n[1]
 if f=='two-groups-total': return n[0]*n[1]+n[2]*n[1]
 if f=='missing-factor': return n[1]//n[0]
 if f=='repeated-addition': return n[0]+n[1]+n[2]
 if f=='number-of-tens': return n[0]//10
 if f=='digit-sum': return sum(map(int,str(n[0])))
 if f=='target-difference': return n[1]-n[0]
 if f=='half-even': return n[0]//2
 if f=='symbol-value': return n[0]//3
 if f=='rectangle-tiles': return n[0]*n[1]
 if f=='pack-count': return n[1]//n[0]
 if f=='mixed-legs': return 2*n[0]+4
 if f=='quarter-minutes': return 15*n[0]
 if f=='older-sibling': return n[0]+n[1]+n[2]
 if f=='boxes-total': return n[0]*(n[1]+n[2])
 if f=='part-plus-part': return n[0]+n[1]
 if f=='division-remainder': return n[0]%n[1]
 if f=='three-digit-place': return (n[0]//10)%10
 if f=='order-operations': return n[0]+n[1]*n[2]
 if f=='multiple-count': return n[1]//n[0]
 if f=='percent-of': return n[0]*n[1]//100
 if f=='ratio-share':
  total,a,b=n[0],n[1],n[2];return total*b//(a+b)
 if f=='gcd': return math.gcd(n[0],n[1])
 if f=='triangle-area': return n[0]*n[1]//2
 raise AssertionError(f)

count=0
for line in sys.stdin:
 q=json.loads(line);n=nums(q['prompt'])
 if q['family']=='machine-double-plus':
  # prompt: adds b, inserted a; regex -> [b,a]
  ans=2*n[1]+n[0]
 else: ans=solve(q['family'],n)
 assert ans==q['answer'],(q['family'],q['prompt'],n,ans,q['answer'])
 assert len(set(q['options']))==4 and q['options'].count(q['answer'])==1
 count+=1
print(f'PASS {count} independently recomputed LEON numeric answers from rendered prompts')
