# BUG-009: Opakované potvrzení z druhé záložky nezobrazí hlášku odmítnutí

- **AK:** US-16/AK5
- **Test:** us-16/confirm-repeated.spec.ts › confirming again from other tabs with another choice neither creates a second card nor changes the client
  - **Pád:** řádek 57
- **Závažnost:** nízká
- **Kroky:**
  1. Připravit čekající rezervaci R bez odpovídající karty a jiného klienta E. Otevřít přehled a dva detaily R v záložkách.
  2. V prvním detailu potvrdit R s volbou „Nový klient“.
  3. Ve druhém, dosud čekajícím detailu zvolit E a potvrdit.
- **Očekávání podle AK:** TC-16-07 vyžaduje odmítnutí druhého potvrzení viditelnou hláškou, že rezervace už nečeká na potvrzení; přiřazení a počet karet se nemají změnit.
- **Skutečnost:** Server správně vrátí HTTP 200 s `error/NOT_PENDING` (asercemi před pádem ověřeno), ale očekávaná hláška v druhém detailu není vidět. První potvrzení i jeho karta a audit jsou před druhým odesláním správné.
- **Důkaz:** `reports/runs/2026-12-13T11-00-28-088Z-_US-16/record.json`, `reports/runs/2026-12-13T11-01-21-195Z-_US-16/record.json`, `reports/runs/2026-12-13T11-02-15-636Z-_US-16/record.json`: pokaždé `failed`, `error.location.line: 57`. Trace posledního běhu: `test-results/2026-12-13T11-02-15-636Z-_US-16/us-16-confirm-repeated-con-d69ed-card-nor-changes-the-client-chromium/trace.zip`.

Další kontrola databáze po druhém pokusu a třetí krok z přehledu se kvůli pádu na hlášce neprovedly; jejich výsledek tento report netvrdí. Report zatím neschválil Tomáš. Očekávání testu ani aplikace se neměnily; přímá aserce pro lint byla doplněna až v jiném testu TC-16-08 níže ve stejném souboru.
