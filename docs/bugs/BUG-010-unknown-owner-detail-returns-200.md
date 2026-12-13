# BUG-010: Neexistující detail rezervace ani karta klienta po přihlášení nevrátí HTTP 404

- **AK:** TK-02/AK1, TK-02/AK11
- **Test:** tk-02/perm-owner-pages.spec.ts › the other pages of the administration without a login show the login form, no data and do not tell which booking exists
  - **Pád:** řádek 67
- **Test:** tk-02/perm-audit-and-card-pages.spec.ts › the list of clients and the card of a client without a login show the login form and no data, also for a card that does not exist
  - **Pád:** řádek 99
- **Závažnost:** nízká
- **Kroky:**
  1. Přihlásit se jako majitelka s platnou session cookie.
  2. Odeslat přímý GET požadavek na neexistující detail rezervace `/sprava/rezervace/<neznámé-UUID>` (TC-02-62) nebo neexistující kartu klienta `/sprava/klienti/<neznámé-UUID>` (TC-02-77).
- **Očekávání podle AK:** TC-02-62 i TC-02-77 v kontrolní větvi s platným přihlášením požadují pro neexistující ID návratový stav HTTP 404.
- **Skutečnost:** Server vrátí HTTP 200 (v obou případech `DetailSection` resp. `CardSection` volá `notFound()` až uvnitř `<Suspense>` při zapnutém `cacheComponents` / `partialPrefetching`, takže Next.js odešle hlavičku HTTP 200 se statickou kostrou ještě před vyhodnocením dotazu).
- **Důkaz:** `reports/runs/2026-12-13T12-27-08-437Z-_TK-02/record.json`, `reports/runs/2026-12-13T12-31-22-219Z-_TK-02/record.json`, `reports/runs/2026-12-13T12-35-41-555Z-_TK-02/record.json`: oba testy pokaždé `failed` (`perm-owner-pages.spec.ts:67`, `perm-audit-and-card-pages.spec.ts:99`). Trace posledního běhu: `test-results/2026-12-13T12-35-41-555Z-_TK-02/tk-02-perm-owner-pages-the-b314f-t-tell-which-booking-exists-chromium/trace.zip` a `test-results/2026-12-13T12-35-41-555Z-_TK-02/tk-02-perm-audit-and-card--1de1e--a-card-that-does-not-exist-chromium/trace.zip`.

Report zatím neschválil Tomáš. Testy zůstávají nezměněné podle očekávání v TC-02-62 a TC-02-77.
