# MatKonkurs Sources importer

Importer buduje prywatny, wersjonowany manifest metadanych biblioteki `Sources` bez kopiowania treści PDF do repozytorium ani publicznego Firestore.

## Zakres WP-03

Narzędzie rekurencyjnie skanuje rozpakowany katalog źródeł, rozpoznaje ścieżki Alfik, Kangur, LEON, OMJ i Puchacz Piotr, wylicza SHA-256, sprawdza nagłówek PDF i zapisuje: konkurs, sezon/rok, klasę lub poziom, etap, typ dokumentu, MIME, rozmiar, hash oraz `schemaVersion=1.0`. Brak Olimpus jest dozwolony. Nieznane pliki trafiają do `unknownFiles`; importer nie zgaduje metadanych.

`relativePath` jest metadanym prywatnym i służy wyłącznie lokalnemu importowi / backendowi. Wygenerowanego manifestu oraz katalogu `Sources` nie należy commitować.

## Dry-run

```bash
node tools/source-importer/src/cli.mjs /sciezka/do/Sources \
  --dry-run \
  --output tools/source-importer/out/source-manifest.json
```

Dry-run jest trybem domyślnym. Nie inicjalizuje Firebase i nie wykonuje żadnego zapisu zdalnego. Kod wyjścia `3` oznacza, że skan zakończył się, ale znaleziono pliki wymagające ręcznego sklasyfikowania.

## Prywatny upload do Storage

Upload jest opcjonalny i przeznaczony tylko dla zaufanego środowiska administracyjnego/backendowego. Klient Android/PWA nie może mieć tych uprawnień.

```bash
cd tools/source-importer
npm install
GOOGLE_APPLICATION_CREDENTIALS=/bezpieczna/sciezka/service-account.json \
node src/cli.mjs /sciezka/do/Sources \
  --upload \
  --bucket <PRIVATE_BUCKET> \
  --prefix private/sources \
  --output out/source-manifest.json
```

Pliki są wysyłane pod nazwą opartą na SHA-256, bez publikowania lokalnej nazwy źródłowej. Repo nie przechowuje credentials ani bucketów produkcyjnych.

## Testy

```bash
node --test tools/source-importer/test/*.test.mjs
```

Fixture'y są syntetycznymi minimalnymi plikami z nagłówkiem PDF. Testy nie zawierają treści historycznych arkuszy.

## Ograniczenie evidence

Kod i testy pokrywają reprezentatywne wzorce wynikające z `Sources.zip` / `SOURCES.md` i `docs/CONTEST_MATRIX.md`. Pełny dry-run na prywatnych 445 PDF-ach wymaga lokalnego dostępu do rozpakowanej paczki. Jego wynik należy zachować poza repo i wykorzystać jako evidence/manualną kontrolę przed późniejszą agregacją WP-04/WP-05.


## WP-04 — canonical index and SHA-256 deduplication

The importer keeps every recognized occurrence in the private manifest, then builds a canonical source index keyed by SHA-256. The canonical document ID is exactly the 64-character SHA-256 hash.

- identical files collapse to one canonical document with multiple `occurrences`,
- metadata differences for the same bytes are emitted in `conflicts` instead of being guessed,
- conflicted documents are excluded from automatic upload,
- private Storage destinations are hash-based,
- upload checks whether the canonical object already exists and skips it, making repeated imports idempotent.

The index schema is `schema/source-index.schema.json`; the pure index builder is `src/indexer.mjs`. `uploadManifestSources` builds this index before creating an upload plan, so duplicate manifest entries never produce duplicate Storage uploads.

Full-corpus verification still requires the private `Sources.zip`; synthetic tests cover duplicate collapse, explicit metadata conflicts, stable canonical IDs and canonical upload planning.
