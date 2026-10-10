## Alfik: follow-up after merged PR #27 — complete 110-PDF source index

**Why:** Prior grade-scoped offline bank/AI matrix was based on 16 fully
reviewed primary papers. Owner asked to go through **all 110 Alfik PDFs**,
correct misclassification and use entire primary source corpus for generation.

**What changes:** Enumerated all 110 PDF headers and every question position:
73 primary papers = 2130 indexed tasks across grades 1–8; 18 secondary and
9 former gymnasium papers = 774 other-school tasks; 10 keys are separated (their year derives from names/folders, not an independently verified key-to-paper pairing).
No original files are changed. Original folder names are unreliable; corrected
private 110-PDF archive delivered separately. 210 PDF pages inspected as native
text; 285 SP positions flagged as potentially image-dependent.

Catalog v2 adds 73 grade-filtered source records (per-edition/year SHA-256,
question topic-number anchors, confidence/visual flags), 37 archive metadata
records and grade-specific topic counts. Android/WWW AI context now consumes
ALL matching primary-school sources, not old 2-per-class subset. Kotlin/JS
offline selection uses same source-weighted topic-balancing algorithm, still
bounded to 60 authored family IDs per grade and 3-paper exclusion window;
never resets/repeats just to satisfy an impossible requested count.

**Validation limits:** 16 historical papers (456 tasks) were fully
editorially reviewed in #27; the remaining papers were indexed and tagged
with text heuristics, not 2904 independently solved mathematical proofs.
Drawing-based problems and level equivalence await expert checks. Authored
bank remains finite and abstract, not a copy of source tasks.

**Evidence:** 10 Kotlin/JVM core checks, six real OfflineQuestionBank adapter
checks (platform dependencies mocked), 7200 Kotlin/JS parity cases, 72,000
independent numeric answer checks, catalog and legacy JS regression tests,
18 offline DOM checks. See docs/ALFIK_LOCAL_TEST_EVIDENCE.txt. No Android
SDK build, Vite/Hosting acceptance, live AI, Room or Firestore integration,
APK/signing, release, billing, rules or secrets changes. No historical PDFs
or user data in GitHub. Stop after Alfik until owner says continue.
