# Alfik - prywatna biblioteka 110 źródeł

Ten katalog porządkuje dokładnie 110 dokumentów Alfika użytych w audycie MatKonkurs.

## Gdzie są pliki

Pełne binarne PDF-y nie są mergowane do `main`, APK, PWA ani Firestore. Jest to zgodne z `AGENTS.md` oraz zasadą, że historyczne arkusze pozostają prywatnym materiałem referencyjnym.

Zweryfikowane kopie wszystkich 110 PDF-ów są uporządkowane w prywatnej gałęzi repozytorium:

`audit/alfik-complete-visual-keys-20261010`

pod `reference/alfik/pdfs/`.

Repozytorium jest prywatne. Gałąź źródłowa nie jest przeznaczona do publikacji ani do mergowania binarnych arkuszy do `main`.

## Co jest w main

- `reference/alfik/origins.json` - 110 rekordów: SHA-256, oryginalna ścieżka JERSZ i kanoniczna prywatna ścieżka.
- `reference/alfik/pdfs/COMPLETE.json` - potwierdzenie 110 kanonicznych plików, ich SHA-256 i rozmiarów.
- `tools/source-importer/fetch-reviewed-alfik.py` - odtwarza prywatny katalog z dostarczonego archiwum albo z dozwolonych adresów JERSZ, każdorazowo weryfikując SHA-256.
- `tools/source-importer/private/alfik/` - developerowe indeksy odpowiedzi i elementów wizualnych bez kopiowania treści zadań do klienta.

## Stan audytu

Audyt obejmuje 100 arkuszy z 2904 pozycjami oraz 10 dokumentów kluczy. Pokrycie kluczy wynosi 2904/2904; pięć pozycji anulowanych i jedna z dwiema zaakceptowanymi literami są zachowane jawnie. Elementy graficzne są indeksowane oddzielnie, a generator tworzy własne strukturalne grafiki zamiast kopiować historyczne ilustracje.

Szczegóły: `docs/ALFIK_COMPLETE_AUDIT_20261011.md`.
