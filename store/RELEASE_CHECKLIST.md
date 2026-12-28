# Checklista wydania

## Do rozwiązania przed wysłaniem
- [ ] Odbiorcami są dzieci: obowiązują zasady Google Play dla rodzin (deklaracja grupy docelowej, zgodność SDK i AI).
- [ ] Konta: wymagane usuwanie konta i danych w aplikacji i przez WWW – nie znalazłem tej funkcji w kodzie.
- [ ] Nazwy konkursów to cudze oznaczenia – zachowaj informację o braku powiązania i nie używaj ich logotypów.
- [ ] docs/SECURITY_AND_PRIVACY.md opisuje otwartą lukę w dostępie do starszych `attempts`/`skillStats` – zamknij ją przed publikacją.

## Wydanie
- [ ] Podpisany AAB (Play App Signing), klucz poza repozytorium
- [ ] Sprawdź applicationId – po publikacji nie można go zmienić
- [ ] targetSdk zgodny z bieżącym wymogiem Google Play
- [ ] Zrzuty ekranu: min. 2 na telefon (najlepiej 4–8, 1080×1920) z prawdziwej aplikacji, bez danych osobowych: `adb exec-out screencap -p > 01.png`; zapisz w `fastlane/metadata/android/<język>/images/phoneScreenshots/`
- [ ] Publiczny URL polityki prywatności
- [ ] E-mail wsparcia: erwin.slabuszewski@gmail.com (potwierdź, że ma być publiczny)
- [ ] Nowe konto dewelopera osobiste: test zamknięty z 12 testerami przez 14 dni
