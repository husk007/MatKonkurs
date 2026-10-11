# OMJ source audit - 2026-10-11

## Scope

The private `Sources/OMJ` archive contains 214 unique PDF files (856 pages). All files were opened with PDF tooling, text-extracted, classified and fingerprinted. Classification after correcting solution/statistics false positives: 80 question papers, 71 solution files, 60 statistics files, 2 `Kwadrat` magazine files and 1 thematic test compilation. The canonical question-paper set contains 79 papers after excluding solutions, statistics and auxiliary publications.

No original question text, answer keys, scans or source images are shipped in the Android/WWW client matrix. The client receives provenance hashes, document metadata, broad topic counts and authored practice recipes only.

## Current supplied format

The latest supplied complete test is XXII OMJ, dated 2026-09-24: 15 tasks, three independent true/false decisions per task and 75 minutes. The supplied historical thematic compilation also confirms the test scoring rule: 3/3 correct decisions = 1 point, 2/3 = 0.5 point, 0-1 = 0.

The latest supplied complete first-degree open/task paper is XXI OMJ, dated 2025-10-08: 7 proof/reasoning tasks, 100 minutes, 3 points for a complete solution, 1 point for substantial progress and 0 for a bare answer without valid reasoning. The supplied archive already contains the XXII 2026 test but not a complete XXII open/task paper, so the app must not pretend a newer open format was reviewed.

The supplied papers are not split by school grade. MatKonkurs keeps grades 6-8 as a training difficulty control, but source provenance/history for OMJ is common and switching grade must not reset novelty.

## Topic evidence

Broad automatic topic classification was checked against rendered current papers and the 2011-2018 thematic compilation. It is not a manual solution-level tag for every historical problem.

Recent test corpus (8 papers / 120 tasks):
- `teoria_liczb`: 44
- `geometria_plaska`: 45
- `algebra_liczby_rzeczywiste`: 17
- `kombinatoryka_logika`: 6
- `geometria_przestrzenna`: 8

Recent open corpus (7 papers / 49 tasks):
- `teoria_liczb`: 11
- `geometria_plaska`: 20
- `algebra_liczby_rzeczywiste`: 10
- `kombinatoryka_logika`: 4
- `geometria_przestrzenna`: 4

Historical stage-II and stage-III papers were retained as evidence about OMJ mathematical domains, but they do not overwrite the first-degree test/open format used by the app.

## Previous implementation problem

Before this audit Android exposed ten generic single-choice OMJ generators and then mechanically converted ordinary answer options into three true/false claims. WWW used the generic shared bank. Neither path was driven by the supplied OMJ corpus, and changing grade could create a fresh history scope even though the official supplied paper is common.

## New matrix and finite banks

`omj-sources-2026-v1` contains all 214 document metadata rows and the reviewed current-format observations. It also contains two authored, copyright-safe finite training banks:

- 60 self-contained numeric/textual test mechanisms. Every generated task has exactly three independent T/N decisions and uses OMJ test scoring.
- 30 open proof/reasoning mechanisms. These are training problems, not copied historical tasks and not official OMJ judging material.

Offline construction IDs are cumulative within a pupil/device mode scope. Once a construction has been accepted it is not recycled by changing numbers, names or selected grade. A 15-task test bank therefore permits four non-overlapping full local tests; the next full test is refused. A 7-task open bank permits four non-overlapping full local sets (28 of 30 mechanisms); another full set is refused. AI remains the explicit alternative after local exhaustion.

AI receives only the abstract mode-specific source context and a safe broad skill allowlist. Test/open AI history is shared across grades 6-8. Independent verification receives public question data without the generator answer key. For open-reasoning generation the independent verifier supplies the canonical answer and solution used afterward, avoiding literal comparison of two independently worded proofs.

## Open-answer scoring

OMJ open answers still require AI review and remain ineligible for central ranking. The practice scorer uses the source-shaped 3/1/0 scale: 3 for a fully correct answer with correct reasoning, 1 for substantial mathematically valid progress, 0 otherwise; a bare correct conclusion without valid reasoning receives 0. This is an automated training approximation, not official jury scoring.

## Limitations

Not all 856 source pages were independently re-solved. Historical source solutions remain source evidence and broad topic classification is partly automated. The offline bank intentionally does not reproduce the full diagram repertoire or the depth of later OMJ stages. Full production acceptance still requires the repository build, Android device/emulator validation, live Gemini/App Check and Firebase/Hosting checks.
