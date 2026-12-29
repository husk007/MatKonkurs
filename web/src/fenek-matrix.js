// Public abstract provenance only: topic tags and SHA-256 of the one directly-read
// source PDF per grade (edition 2026/27, jesień) — never original questions or answers.
import { FENEK_VERSION } from './fenek-core.js';

const labels = {
  zadania_tekstowe: 'Zadania tekstowe (działania w kontekście)',
  czas_kalendarz: 'Czas i kalendarz',
  pieniadze: 'Pieniądze i zakupy',
  kolejnosc_pozycja: 'Kolejność i pozycja w szeregu',
  geometria_obwod: 'Geometria: obwód i pole',
  podzielnosc: 'Podzielność (w tym dwa warunki naraz)',
  rzymskie: 'Liczby rzymskie',
  weryfikacja_rownosci: 'Szukanie działań o równym wyniku',
  jednostki_miary: 'Jednostki i miary (waga, skala, prędkość)',
  wzory_ciagi: 'Ciągi i prawidłowości',
  logika: 'Rozumowanie logiczne (zasada szufladkowa, zagadki)',
  liczenie_figur: 'Liczenie figur na rysunku'
};

const sources = [
  { grade: 1, sha256: '61ba031966a531d3a0dfa79b33385899bde8a06095dc46deeb6c500c2525f983',
    topics: ['zadania_tekstowe', 'kolejnosc_pozycja', 'wzory_ciagi', 'weryfikacja_rownosci', 'liczenie_figur', 'pieniadze'] },
  { grade: 2, sha256: 'f648e4939056c2deb30fa850054b3b77f9ada953131afe992b8aa93c27a372db',
    topics: ['zadania_tekstowe', 'pieniadze', 'czas_kalendarz', 'kolejnosc_pozycja', 'rzymskie', 'weryfikacja_rownosci', 'wzory_ciagi', 'logika', 'jednostki_miary'] },
  { grade: 3, sha256: 'e87fac5128a89a37fc23eeed815eff9354d287b89e0b3e816a43dbb9ea1cb3d8',
    topics: ['zadania_tekstowe', 'podzielnosc', 'rzymskie', 'geometria_obwod', 'pieniadze', 'czas_kalendarz', 'jednostki_miary', 'weryfikacja_rownosci', 'kolejnosc_pozycja'] },
  { grade: 4, sha256: '6eac13b7cc31ef228ea77586ccd8cf32a4e04b7b11384469da8a6028e57591d1',
    topics: ['geometria_obwod', 'pieniadze', 'jednostki_miary', 'wzory_ciagi', 'podzielnosc', 'rzymskie', 'czas_kalendarz'] }
];

export function publicMatrix(grade) {
  const s = sources.find(x => x.grade === grade);
  return { version: FENEK_VERSION, grade, editionId: '2026/27-jesien', questionCount: 24, durationMinutes: 45,
    optionCount: 4, sourceSha256: s.sha256, topics: s.topics };
}

function el(parent, tag, text) { const n = document.createElement(tag); n.textContent = String(text); parent.append(n); return n; }

function render() {
  const grade = Number(document.querySelector('#grade').value), data = publicMatrix(grade);
  const box = document.querySelector('#profile'); box.replaceChildren();
  el(box, 'h2', `Fenek, klasa ${grade}: edycja ${data.editionId}`);
  el(box, 'p', `${data.questionCount} zadań, ${data.durationMinutes} minut, ${data.optionCount} odpowiedzi A-D. Punktacja podzbiorowa 0-24 pkt.`);
  el(box, 'p', `Analiza jednego oficjalnego arkusza przykładowego organizatora dla tej klasy i edycji. Inne edycje i klasy mogą zawierać inny zestaw tematów. Wersja: ${data.version}.`);
  const topics = document.querySelector('#topics'); topics.replaceChildren();
  el(topics, 'h3', 'Tematy zaobserwowane w tym arkuszu');
  const list = el(topics, 'ul', '');
  for (const t of data.topics) el(list, 'li', labels[t] || t);
  el(topics, 'small', `SHA-256 źródła: ${data.sourceSha256}`);
  document.querySelector('#raw').textContent = JSON.stringify(data, null, 2);
}

document.querySelector('#grade').addEventListener('change', render);
document.querySelector('#download').addEventListener('click', () => {
  const data = publicMatrix(Number(document.querySelector('#grade').value));
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `MatKonkurs-Fenek-klasa-${data.grade}-matryca.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
});
render();
