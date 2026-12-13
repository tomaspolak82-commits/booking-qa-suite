# BUG-011: Prohrané smazání klienta při souběhu nezobrazí hlášku odmítnutí

- **AK:** US-17/AK21, US-17/AK22, US-17/AK23
- **Test:** us-17/delete-client-race.spec.ts › deleting a client and assigning a booking to it at the same moment: one wins, the other gives an understandable message
  - **Pád:** řádek 113
- **Test:** us-17/delete-client-race.spec.ts › deleting a client and confirming a booking with it at the same moment: one wins, the other gives an understandable message
  - **Pád:** řádek 198
- **Test:** us-17/delete-client-race.spec.ts › deleting a client and writing a booking for it by hand at the same moment: one wins, the other gives an understandable message
  - **Pád:** řádek 300
- **Závažnost:** střední
- **Kroky:**
  1. Otevřít kartu klienta bez rezervací a kliknout na „Smazat klienta“ (zobrazí se potvrzovací tlačítko „Smazat natrvalo“).
  2. Současně v jiném okně přiřadit tomuto klientovi rezervaci (přiřazením na detailu, potvrzením rezervace s výběrem klienta nebo ručním zápisem rezervace pro tohoto klienta) a potvrdit „Smazat natrvalo“ tak, aby zápis rezervace doběhl jako první.
- **Očekávání podle AK:** U prohraného smazání klienta se na kartě klienta zobrazí srozumitelná česká hláška (`Klient má přiřazenou rezervaci, proto ho smazat nejde. Smazat jde jen klienta bez rezervací.`) a nikdy technická chyba.
- **Skutečnost:** Serverová akce `deleteClientAction` správně vrátí `{ status: 'error', code: 'CLIENT_HAS_BOOKINGS' }`, ale po jejím dokončení se karta klienta překreslí již s novou rezervací v `history.data`, takže `CardSection` (`app_src/src/app/sprava/klienti/[id]/card-section.tsx:81-85`) celý `<DeleteClientForm />` odpojí z DOM (`history.data.length === 0` je `false`). Majitelka tak na kartě klienta nevidí žádnou hlášku o tom, proč se smazání neprovedlo.
- **Důkaz:** `reports/runs/2026-12-13T18-36-09-068Z-_US-17/record.json`, `reports/runs/2026-12-13T18-37-51-253Z-_US-17/record.json`, `reports/runs/2026-12-13T18-39-35-833Z-_US-17/record.json`: pokaždé `failed` na řádcích 113, 198 a 300. Trace posledního běhu: `test-results/2026-12-13T18-39-35-833Z-_US-17/us-17-delete-client-race-d-68fc1-s-an-understandable-message-chromium/trace.zip`, `test-results/2026-12-13T18-39-35-833Z-_US-17/us-17-delete-client-race-d-93739-s-an-understandable-message-chromium/trace.zip`, `test-results/2026-12-13T18-39-35-833Z-_US-17/us-17-delete-client-race-d-e0387-s-an-understandable-message-chromium/trace.zip`.
