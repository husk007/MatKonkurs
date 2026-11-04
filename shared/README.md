# Shared contracts

This directory is the neutral contract layer for Android, WWW and the future backend.

Versioning rules:
- `schemaVersion` versions the payload shape. The first family is `1.0`.
- `profileVersion` versions contest/reference semantics independently from transport.
- `generatorVersion` identifies the generator implementation.
- incompatible changes require a new major schema version instead of silently changing v1.

Security boundary:
- active clients use the `PublicTest` shape only,
- answer keys, solutions, rubrics and distractor hints live only in `PrivateAnswerKey`,
- active-test payloads must not contain `correctAnswer`, `solution`, `fullSolution`, `rubric`, `scoringRubric` or `distractorReasons`.
- Nested client-visible `visual` metadata also rejects answer/correct-choice aliases such as `answer`, `correct_option`, `correctIndex`, `isCorrect` and `solutionText`, after NFKC/case/separator normalization. This is runtime enforcement; JSON Schema alone cannot detect normalized aliases. It does not prove a model has not written an answer inside a generic visible label.

Ranking compatibility:
- results are comparable only when contestId, editionId, grade, category, stage, mode, scoringModel and profileVersion all match,
- demo/offline and legacy data can be stored, but must set `rankingEligible=false` when provenance is incomplete.

Student privacy:
- the shared Student contract stores only ownerUserId, studentId and displayName,
- legacy Android studentName is migration input, not a shared Attempt field.

Migration fixtures:
- Android Room v3 AttemptEntity -> Attempt v1,
- current WWW localStorage history -> Attempt v1 with `rankingEligible=false` because old WWW history lacks complete profile/scoring provenance.

Validation:

```bash
cd shared
npm test
```

The validator uses only Node.js built-ins and checks schema/fixture parsing, required compatibility fields and absence of answer-key fields from the public active-test fixture.


## Single-choice answer-key equivalence (WP-07)

`numeric-answer-equivalence.mjs` is the common dependency-free
implementation of the existing Android numeric/optional-unit
scorer behaviour; the backend imports it through a compatibility
re-export. `assertPrivateAnswerKey` uses it when binding a newly
generated single-choice key to exactly one displayed option, and
rejects two options scored as equivalent even for a literal ID key.
No historical data or v1 JSON shape is migrated. This is a
compatibility/ambiguity guard, not mathematical verification and
not evidence of Android/WWW end-to-end acceptance.

## WP-07 — bezpieczna zgodność odpowiedzi matematycznych (2026-10-28)

`PublicTest v1` i backend używają tej samej semantyki porównania
**widocznych tekstów** wariantów odpowiedzi: Unicode NFC oraz wąskie
złożenie znaków ASCII o pełnej szerokości, bez globalnego NFKC. Dzięki temu
`x²/x2`, `H₂O/H2O` i `½/1/2` pozostają odrębnymi zapisami matematycznymi,
a `5/５`, `x²/ｘ²`, wielkość liter, spacje i niewidoczne znaki nadal
wykrywają wizualne duplikaty. **Identyfikatory opcji nadal wymagają NFKC**,
nie zmieniono kontroli prywatnych nazw pól wizualizacji ani normalizacji
oryginalnego tekstu pokazywanego uczniowi.

Zmiana obejmuje tylko walidację nowych payloadów, nie migrację istniejących
arkuszy, punktacji, schematu v1 ani danych uczniów. Regresje:
`shared/public-math-parity.test.mjs` i
`shared/generator-protocol.test.mjs`. WP-07 nadal PARTIAL.

## WP-12 — validator Attempt v1 used by WWW

`attempt-contract.mjs` imports the authoritative `contracts/v1/attempt.schema.json` and `ranking-compatibility.schema.json` and validates the scalar/required/allowed fields for the cloud writer in `web/src/firebase.js`. It refuses extra fields (including `correctAnswer`, `solution` and `rubric`) and unsupported schema versions. This is client-side defense in depth, **not** a substitute for Firestore Rules, Auth, App Check, server validation or trusted ranking. Legacy browser read models remain unchanged.
