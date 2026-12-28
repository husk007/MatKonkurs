# Bezpieczeństwo danych

Robocze odpowiedzi do formularza „Bezpieczeństwo danych” (zweryfikuj na buildzie release, w tym dane zbierane przez SDK Firebase).

- Zbiera dane: TAK
- Szyfrowanie w tranzycie: TAK (usługi po HTTPS; potwierdź konfigurację)
- Możliwość żądania usunięcia: TAK (e-mail); wymagany jeszcze adres WWW i opcja w aplikacji, jeśli jest konto
- Udostępnianie stronom trzecim: usługodawcy przetwarzający w imieniu dewelopera nie liczą się jako udostępnianie

## Dane
- E-mail i hasło (opcjonalne konto, Firebase Authentication)
- Pseudonimy uczniów, podejścia, odpowiedzi i statystyki (lokalnie; w Firestore po zalogowaniu)
- Parametry zadań wysyłane do Google (Gemini) przy generowaniu przez AI
- Pliki źródłowe zaimportowane przez użytkownika (Cloud Functions / Storage), jeśli korzysta z tej funkcji
