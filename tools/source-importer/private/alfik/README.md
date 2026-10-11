# Alfik private developer corpus index

This directory is **developer evidence**, not an app asset. Nothing here may be imported by `app/` or `web/` at runtime.

The supplied archive contains 110 unique PDFs: 100 question papers / 2904 numbered positions and 10 answer-key PDFs. The canonical private sorting is recorded in `../alfik-manifest.v1.json` by SHA-256 and `sortedPath`. Original PDF bytes remain in the separately supplied private archive and are not bundled in APK/PWA or Firebase.

`build-answer-coverage.py <sorted-Alfik-dir> <output.json>` links every paper position to its key. The bundled 2021 key is for February 2021 (grades 1-3). The missing November 2021 keys are sourced from the official JERSZ report for the 24 Nov 2021 edition. Current audit coverage is 2904/2904 positions. The audit preserves cancelled questions and multiple accepted answers rather than forcing a single key.

`build-visual-index.py <sorted-Alfik-dir> <output.json>` scans all 100 question PDFs, segments every numbered question and inspects every page for explicit visual references, graphic-only answer options and non-text drawing/image overlap. The committed summary contains no historical question text or image bytes.

The generated full answer and visual indexes are intentionally not client assets. They are local audit evidence used to validate the abstract source matrix and authored generators.