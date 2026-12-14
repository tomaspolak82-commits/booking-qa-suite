# BUG-004: Hláška pro jméno složené z mezer nevysvětluje, že jméno chybí

- **AK:** TK-07/AK15
- **Test:** tk-07/labels-and-messages.spec.ts › the error message of a name of spaces says that the name is empty or missing
  - **Pád:** řádek 122
- **Závažnost:** nízká
- **Kroky:**
  1. Přihlásit majitelku a otevřít ruční zápis rezervace s vlastní službou a volným termínem.
  2. Vyplnit platný telefon, do jména vložit pouze mezery a odeslat.
- **Očekávání podle AK:** Česká hláška řekne, co je špatně; podle TC-07-80 výslovně vysvětlí prázdné nebo chybějící jméno.
- **Skutečnost:** „Zkontrolujte prosím vyplněná pole: jméno nejvýš 100 znaků, poznámka nejvýš 500 znaků. Pokud si nevíte rady, zavolejte nám: +420 123 456 789“. Hláška uvádí horní délku, ale nevysvětluje chybějící jméno.
- **Důkaz:** (Řádek posunutý 14. 12. po smazání duplicitního testu nad ním.) Ve všech třech záznamech stav `failed`, `error.location.line: 122`: `reports/runs/2026-12-14T13-00-15-143Z-_TK-07/record.json`, `reports/runs/2026-12-14T13-01-57-851Z-_TK-07/record.json`, `reports/runs/2026-12-14T13-03-43-278Z-_TK-07/record.json`. Trace posledního běhu: `test-results/2026-12-14T13-03-43-278Z-_TK-07/tk-07-labels-and-messages--edbec-he-name-is-empty-or-missing-chromium/trace.zip`.

Report zatím neschválil Tomáš; aplikace ani test nebyly kvůli hlášce změněny.
