import { matrix } from './source-profile.js';
const labels = {
 regular_multiples:'Regularne wielokrotno\u015bci',geometry_properties:'W\u0142asno\u015bci figur',fraction_equivalence:'R\u00f3wnowa\u017cne u\u0142amki',money_change:'Pieni\u0105dze i reszta',inverse_operations:'Dzia\u0142ania odwrotne',elapsed_time:'Up\u0142yw czasu',unit_rate_comparison:'Por\u00f3wnanie ceny jednostkowej',growing_patterns:'Rosn\u0105ce wzory',operation_constraints:'Wstawianie dzia\u0142a\u0144 pod warunkami',sum_product_relations:'Zale\u017cno\u015bci sum i iloczyn\u00f3w',place_value_constraints:'Warunki dotycz\u0105ce cyfr',operation_order:'Kolejno\u015b\u0107 dzia\u0142a\u0144',systematic_counting:'Systematyczne liczenie',fraction_of_grid:'U\u0142amek cz\u0119\u015bci planszy',table_value_substitution:'Podstawianie warto\u015bci z tabeli',divisibility:'Podzielno\u015b\u0107',plane_solid_classification:'Rozr\u00f3\u017cnianie figur i bry\u0142',rounding_conditions:'Zaokr\u0105glanie z dodatkowymi warunkami',price_relations:'Relacje mi\u0119dzy cenami',written_arithmetic:'Dzia\u0142ania pisemne',polygon_properties:'W\u0142asno\u015bci wielok\u0105t\u00f3w',part_whole_relations:'Relacje cz\u0119\u015bci i ca\u0142o\u015bci',symbolic_order:'Porz\u0105dkowanie symboli',route_measurements:'Odcinki trasy i jednostki',clock_offsets:'Przesuni\u0119cia zegar\u00f3w',fraction_arithmetic:'Dzia\u0142ania z u\u0142amkami',periodic_events:'Zdarzenia okresowe',roman_numerals:'Liczby rzymskie'
};
function render() {
 const row=matrix.observations.find(x=>x.stage===document.querySelector('#stage').value);
 const area=document.querySelector('#details');area.replaceChildren();
 for(const [tag,text] of [['h2',`Puchacz Piotr: klasa 3, etap ${row.stage}`],['p',`Arkusz \u017ar\u00f3d\u0142owy: ${row.questionCount} zada\u0144, ${row.durationMinutes} min, ${row.sourceTotalPoints} punkt\u00f3w.`],['p',`Wagi zada\u0144 w \u017ar\u00f3dle: ${row.sourcePoints.join(', ')}. To nie s\u0105 automatycznie wagi nowych trening\u00f3w.`],['h3','Zaobserwowana pula temat\u00f3w']]) { const node=document.createElement(tag);node.textContent=text;area.append(node); }
 const list=document.createElement('ul');for(const key of row.topicEvidence){const li=document.createElement('li');li.textContent=labels[key]||key;list.append(li)}area.append(list);
 const provenance=document.createElement('small');provenance.textContent=`Wersja: ${matrix.matrixVersion}. Sprawdzono wszystkie cztery strony jednego PDF-u tego etapu.`;area.append(provenance);
 const hash=document.createElement('pre');hash.textContent=`SHA-256 \u017ar\u00f3d\u0142a: ${row.sourceSha256}`;area.append(hash);
 document.querySelector('#raw').textContent=JSON.stringify(matrix,null,2);
}
document.querySelector('#stage').addEventListener('change',render);
document.querySelector('#download').addEventListener('click',()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(matrix,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='MatKonkurs-matryca-Puchacz-3-2026.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
render();
