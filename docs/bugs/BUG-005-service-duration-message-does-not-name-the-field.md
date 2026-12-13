# BUG-005: Hláška neplatné délky služby nepojmenuje délku ani povolené hodnoty

- **AK:** TK-07/AK15
- **Test:** tk-07/labels-and-messages.spec.ts › the error message of a service length of 17 minutes names the length and the allowed values
  - **Pád:** řádek 177
- **Závažnost:** nízká
- **Kroky:**
  1. Přihlásit majitelku a otevřít správu služeb.
  2. Připravit jinak platnou službu, nastavit délku na 17 minut a odeslat formulář po vypnutí kontroly HTML formuláře.
- **Očekávání podle AK:** Hláška v češtině vysvětlí konkrétní chybu; podle TC-07-80 jmenuje délku a povolené hodnoty.
- **Skutečnost:** „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ Hláška neurčí chybné pole ani povolenou délku.
- **Důkaz:** Ve všech třech záznamech stav `failed`, `error.location.line: 177`: `reports/runs/2026-12-13T09-52-44-429Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-54-28-549Z-_TK-07/record.json`, `reports/runs/2026-12-13T09-56-13-450Z-_TK-07/record.json`. Trace posledního běhu: `test-results/2026-12-13T09-56-13-450Z-_TK-07/tk-07-labels-and-messages--2df48-ngth-and-the-allowed-values-chromium/trace.zip`.

Report zatím neschválil Tomáš; aplikace ani test nebyly kvůli hlášce změněny.
