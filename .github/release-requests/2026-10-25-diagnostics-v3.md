# Jednorazowe żądanie wydania MatKonkurs — 2026-10-25

Cel: zbudować i opublikować jedną aktualną testową APK z najnowszego commita gałęzi main.

Zakres obejmuje m.in. PR #99: diagnostyka v3, kontrola czasu i błędów AI, korekty grafik dla Alfika i Kangura oraz testy regresji.

Ten plik to **jawne jednorazowe polecenie wydania**, nie harmonogram.
Workflow `release-github.yml` uruchamia się przy zmianie pliku w `.github/release-requests/` lub ręcznie (workflow_dispatch), nigdy przy zwykłych merge do main.

Publikacja jest skuteczna tylko po poprawnej kompilacji, sprawdzeniu istniejącego certyfikatu podpisu, weryfikacji wersji i opublikowaniu załącznika `MatKonkurs-github.apk`.
Nie tworzyć ani nie rotować klucza podpisu. Nie usuwać lokalnej aplikacji ani danych użytkownika.

Operator: żądanie właściciela projektu, 2026-10-25.
