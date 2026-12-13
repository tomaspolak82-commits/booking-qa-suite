# BUG-002: Adresa složená jen z mezer na kartě klienta smaže uloženou adresu místo toho, aby se neuložila

- **AK:** US-17/AK8
- **Test:** us-17/card-contacts.spec.ts › an address that is 4 characters between spaces and an address of spaces only are not saved
  - **Pád:** řádek 248
- **Závažnost:** střední
- **Kroky:**
  1. Majitelka otevře kartu klienta, který má uloženou adresu „Stará 12, Praha“.
  2. Do pole Adresa napíše jen mezery a uloží kontakty.
  3. Test přečte adresu klienta v databázi.
- **Očekávání podle AK:** US-17/AK8: adresa, která po oříznutí mezer nemá aspoň 5 znaků (i adresa jen z mezer), se neuloží; původní adresa „Stará 12, Praha“ zůstane a majitelka vidí chybovou hlášku.
- **Skutečnost:** aplikace adresu ořízne na prázdnou hodnotu a prázdnou adresu bere jako pokyn adresu smazat (AK9); v databázi je `address = null` a původní adresa je pryč (`expect(received).toBe("Stará 12, Praha")`, received `null`). Příčina v kódu: `app_src/src/modules/clients/contracts.ts:44` (ořez), `app_src/src/modules/clients/api.ts:95-99` (prázdná hodnota → `null`). Předpověděno v test casu TC-17-11, otázka Q1 (`docs/test-cases/US-17-karta-klienta.md`).
- **Důkaz:** `reports/runs/2026-12-12T20-58-15-440Z-_US-17/record.json`, `reports/runs/2026-12-12T20-59-51-272Z-_US-17/record.json`, `reports/runs/2026-12-13T06-52-09-329Z-_US-17/record.json` (po přepisu testu v 5d9b07b pád na řádku 248, stejná skutečnost); snímek a trace v `test-results/2026-12-12T20-58-15-440Z-_US-17/us-17-card-contacts-an-add-b3431-f-spaces-only-are-not-saved-chromium/`.

- **Aktuální důkaz pipeline (2026-12-13):** `reports/runs/2026-12-13T10-43-31-648Z-_US-17/record.json`, `reports/runs/2026-12-13T10-44-45-791Z-_US-17/record.json`, `reports/runs/2026-12-13T10-45-58-106Z-_US-17/record.json`: pokaždé `failed` na řádku 248, původní problém beze změny. Trace: `test-results/2026-12-13T10-45-58-106Z-_US-17/us-17-card-contacts-an-add-b3431-f-spaces-only-are-not-saved-chromium/trace.zip`. Ve stejném souboru testů přibylo až v TC-17-16 ověření telefonu po otevření karty; kvůli novému otisku souboru je potřeba aktuální schválení reportu. Pád ani jeho řádek se neposunuly. Schválení builder neprovádí.
