export const contests = [
  {id:'kangur', name:'Kangur', emoji:'🦘', label:'Logika i geometria', grades:[2,3,4,5,6,7,8], accent:'#e6a352', official:'Kategorie i liczba zadań zależą od klasy.'},
  {id:'alfik', name:'Alfik', emoji:'✦', label:'Sprytne rachunki', grades:[1,2,3,4,5,6,7,8], accent:'#8ebdad', official:'W arkuszu 2025 klasa 1 ma cztery opcje, starsze klasy pięć.'},
  {id:'leon', name:'LEON', emoji:'◉', label:'Matematyka szkolna', grades:[1,2,3,4,5,6,7,8], accent:'#a6b4eb', official:'Arkusze mogą zawierać więcej niż jedną poprawną odpowiedź.'},
  {id:'puchacz', name:'Puchacz Piotr', emoji:'🦉', label:'Zadania otwarte', grades:[1,2,3], accent:'#f5aa91', official:'Liczba i punktacja zależą od roku, klasy i etapu.'},
  {id:'omj', name:'OMJ', emoji:'△', label:'Rozumowanie', grades:[6,7,8], accent:'#c2a8e8', official:'Test i zadania dowodowe to oddzielne formaty.'},
  {id:'olimpus', name:'Olimpus', emoji:'✳', label:'Logika', grades:[1,2,3,4,5,6,7,8], accent:'#d4c07e', official:'Regulamin 2026/27: 26 pytań A-D, jedna lub więcej poprawnych odpowiedzi, 45 minut.'}
];

// These are original, deterministic practice templates, not past contest questions.
// They deliberately avoid pretending to reproduce full contest sheets or scoring.
export function makeQuestions(contestId, grade, count=5, seed=Date.now()) {
  if (!contests.some(c=>c.id===contestId && c.grades.includes(Number(grade)))) throw new Error('Nieobsługiwana klasa');
  let state=(Number(seed)>>>0)||1;
  const rand=n=>{state=(1664525*state+1013904223)>>>0;return state%n};
  const out=[];
  for(let i=0;i<count;i++){
    const a=2+rand(Math.max(4,Number(grade)*5))+i;
    const b=2+rand(Math.max(4,Number(grade)*3));
    const mode=(i+rand(3))%3;
    let prompt, correct, explanation;
    if(mode===0){prompt=`W pudełku jest ${a} niebieskich i ${b} zielonych klocków. Ile klocków trzeba dołożyć, aby było ich razem ${a+b+3+i}?`;correct=3+i;explanation=`Teraz jest ${a+b} klocków, więc trzeba dołożyć ${3+i}.`;}
    else if(mode===1){prompt=`W rzędzie stoją ${a} książki. Za każdą z nich poza ostatnią wstawiono po ${b} kartek. Ile kartek wstawiono?`;correct=(a-1)*b;explanation=`Między ${a} książkami jest ${a-1} przerw. Każda dostaje ${b} kartek.`;}
    else {prompt=`Liczba ${a+b} powstała z dodania dwóch liczb. Jedna z nich to ${a}. Ile wynosi druga?`;correct=b;explanation=`${a+b} − ${a} = ${b}.`;}
    const alternatives=new Set([correct]);let offset=1;
    while(alternatives.size<4){alternatives.add(Math.max(0,correct+(offset%2?offset:-offset)));offset++;}
    const options=[...alternatives];
    for(let j=options.length-1;j>0;j--){let k=rand(j+1);[options[j],options[k]]=[options[k],options[j]];}
    out.push({id:`${seed}-${i}`,prompt,options,correct,explanation});
  }
  return out;
}
export function score(questions,answers){return questions.reduce((n,q,i)=>n+(answers[i]===q.correct?1:0),0);}
