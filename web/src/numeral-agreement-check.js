// Polish numeral–noun agreement checker used by tests (audit 2026-11-10, task 3).
// The lexicon is shared with the Android test (shared/generation/numeral-lexicon.json).
import lexicon from '../../shared/generation/numeral-lexicon.json' with {type:'json'};
const forms=new Map();
for(const [one,few,many] of lexicon.nouns)for(const [w,k] of [[one,1],[few,2],[many,5]])if(!forms.has(w))forms.set(w,{one,few,many,kind:k,adj:false});
for(const [few,many] of lexicon.adjectives){forms.set(few,{few,many,kind:2,adj:true});forms.set(many,{few,many,kind:5,adj:true})}
const GENITIVE_PREP=new RegExp(`(?:^|\\s)(${lexicon.genitivePrepositions.join('|')})\\s*$`,'i');
const GENITIVE_HEAD=new RegExp(`(?:^|\\s)(${lexicon.genitiveHeads.join('|')})\\s*$`,'i');
const OPERATOR=/(?:[·×:*+]|razy)\s*$/;
export const expectedForm=(n,e)=>{const a=Math.abs(n),t=a%100;if(a===1)return e.one;return a%10>=2&&a%10<=4&&!(t>=12&&t<=14)?e.few:e.many};
export function agreementErrors(text){
 const out=[];text=String(text??'');
 for(const m of text.matchAll(/(?<![\d,.:/−-])(\d+) ([a-ząćęłńóśźż]+)/g)){
  const n=Number(m[1]),e=forms.get(m[2]);if(!e)continue;
  const before=text.slice(Math.max(0,m.index-14),m.index);
  if(OPERATOR.test(before)||/\d+ na\s*$/.test(before))continue; // product factor ("4 · 4 dniówek") or size ("4 na 5 kratek")
  if(GENITIVE_PREP.test(before)||GENITIVE_HEAD.test(before)){if(n!==1&&m[2]!==e.many)out.push(m[0]);continue}
  if(e.adj&&/^\s+([a-ząćęłńóśźż]+\s+)?[a-ząćęłńóśźż]*ach\b/.test(text.slice(m.index+m[0].length)))continue; // locative: "w 4 różnych miejscach"
  if(e.adj){if(n!==1&&m[2]!==expectedForm(n,{one:e.few,few:e.few,many:e.many}))out.push(m[0]);continue}
  if(m[2]!==expectedForm(n,e))out.push(m[0]);
 }
 return out;
}
