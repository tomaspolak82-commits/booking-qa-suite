# BUG-006: Po odchodu a návratu navigací zůstávají formuláře dnů vyplněné

- **AK:** US-11/AK1, US-11/AK6
- **Test:** us-11/us11-cancel-list.spec.ts › showing one day lists its pending and confirmed bookings with their count, asks and cancels nothing
  - **Pád:** řádek 43
- **Test:** us-11/us11-delete-choice.spec.ts › one chosen day shows the count and the list of the cancelled bookings that start in it and asks; nothing is deleted
  - **Pád:** řádek 50
- **Závažnost:** nízká
- **Kroky:**
  1. Přihlásit majitelku, připravit vlastní den s rezervacemi a na stránce „Zrušit dny“ zobrazit seznam pro zrušení nebo pro smazání.
  2. Bez potvrzení přejít odkazem „Rezervace“ na přehled.
  3. Odkazem „Zrušit dny“ se vrátit na formuláře.
- **Očekávání podle AK:** TC-11-01 a TC-11-21 požadují po návratu prázdný formulář bez seznamu a bez potvrzovacího tlačítka. Odchod sám nic nemaže ani neruší.
- **Skutečnost:** Pole „První den“ obsahuje původní den místo prázdné hodnoty; formulářový stav se při klientské navigaci zachoval. Test končí na prvním poli, další aserce seznamu po návratu už neprovedl.
- **Důkaz:** `reports/runs/2026-12-13T10-36-25-584Z-_US-11/record.json`, `reports/runs/2026-12-13T10-37-52-745Z-_US-11/record.json`, `reports/runs/2026-12-13T10-39-20-187Z-_US-11/record.json`: oba testy vždy `failed` na uvedených řádcích. Trace posledního běhu: `test-results/2026-12-13T10-39-20-187Z-_US-11/us-11-us11-cancel-list-sho-8c0ca-nt-asks-and-cancels-nothing-chromium/trace.zip`, `test-results/2026-12-13T10-39-20-187Z-_US-11/us-11-us11-delete-choice-o-dcb57-and-asks-nothing-is-deleted-chromium/trace.zip`.

Report zatím neschválil Tomáš. Testy tohoto chování ani aplikace se neměnily; obcházení navigace reloadem by požadavek neověřilo.
