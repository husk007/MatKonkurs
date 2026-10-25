# Android diagnostic export v3 — generation and answer review

Local device logs now include small, safe, machine-readable operational details.

## How to read an AI run

```text
GENERATION_STARTED run=deadbeef source=ai contest=kangur grade=2 stage=stage_1 mode=quick difficulty=contest questions=5 elapsedMs=0
AI_REQUEST_STARTED run=deadbeef source=ai contest=kangur grade=2 questions=5 model=gemini-3.5-flash-lite phase=write attempt=1
AI_REQUEST_FINISHED run=deadbeef source=ai model=gemini-3.5-flash-lite phase=write attempt=1 elapsedMs=6900
GENERATION_QUALITY_REJECTED run=deadbeef source=ai phase=write attempt=1 reason=unrelated-grid
AI_REQUEST_STARTED run=deadbeef source=ai model=gemini-3.5-flash-lite phase=write attempt=2
GENERATION_FAILED run=deadbeef source=ai contest=kangur grade=2 questions=5 reason=independent-visual-disagreement elapsedMs=16300
```

Example identifiers and timings above are illustrative, not results from the user's phone.

- `run`: random 8-character correlation ID, different on each run; **not** a pupil/account ID.
- `source`: `ai`, `offline`, `review`.
- `contest`, `grade`, `stage`, `mode`, `difficulty`, `questions`: normalized conditions for the selected training.
- `model`, `phase`: provider model and stage (`prepare`, `write`, `verify`, `review_key`, `review_blind`).
- `attempt`: 1 or 2; model-stage retries are independently timed.
- `reason`: a safe internal **symbolic** rejection reason (for example `invalid-json` or `unrelated-grid`); no exception message is logged.
- `elapsedMs`: monotonic duration measured locally, in milliseconds. The full run and each remote AI request have separate durations.
- `reviewQuestions`, `batch`, `batches`: number of nonblank written answers needing AI and the currently reviewed batch.

A `GENERATION_QUALITY_REJECTED` event means a generated paper failed quality validation. It does **not** prove the AI service is disabled. `AI_REQUEST_FAILED` indicates a request/provider failure; the stack trace exposes only class names and source-line locations. Existing unstructured UI `STAGE_*` events remain for backwards compatibility. Track the structured `AI_REQUEST_*` events by `run` for precise diagnosis.

## Privacy and limits

Every field is allowlisted, numeric bounds are enforced, stage text is mapped to fixed categories, and arbitrary supplied values become `other` or `invalid`. Prompts, raw responses, diagrams, pupil answers, account IDs, URLs, Firebase tokens, secrets and provider exception messages are never written to this journal. Logs remain **on the device**, with the previous bounded rotation and retention; no remote upload has been added.

## Review latency

For written answers, the assessment logs `REVIEW_STARTED`, key-backed and blind `REVIEW_BATCH_*` calls, and a terminal event. Each remote call has a 30-second deadline. A single batch (up to five answered written questions) has an overall 65-second deadline; the limit grows for larger tests to at most 180 seconds. On errors, answers remain on screen, and the program does not pretend a failed review earned zero points.

## Release acceptance

- Run `bash tests/run-diagnostic-tests.sh` plus generation and answer-review regressions.
- Build an Android debug/release APK on the branch and verify source/compiler compatibility.
- On a real device, generate 5-question Kangur/Alfik online and offline, export logs, check all metadata and matching `run`.
- Force (or simulate) a quality rejection, timeout and provider failure; verify `reason`, model, attempt, batch and timing.
- Verify privacy with intentionally hostile labels; confirm no answer, name, prompt, URL or secret appears.
- Validate 4-by-4 Kangur board and readable overlap-count table; compare with matching web visual.
- Do not claim end-to-end success until a live Firebase AI run has passed.
