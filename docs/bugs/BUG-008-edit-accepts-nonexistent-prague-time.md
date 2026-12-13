# BUG-008: Úprava rezervace přijme neexistující pražský čas při přechodu na letní čas

- **AK:** US-12/AK27
- **Test:** us-12/us12-warn-clock-change.spec.ts › an edit that sends a time that does not exist together with a new note saves neither
  - **Pád:** řádek 243
- **Závažnost:** střední
- **Kroky:**
  1. Připravit čekající rezervaci na poslední březnovou neděli v Praze od 03:30 do 04:30 s původní poznámkou; den je pro test otevřen celý.
  2. Otevřít úpravu, změnit čas na 02:30 a současně poznámku, uložit.
- **Očekávání podle AK:** Neexistující pražský čas se odmítne (`TIME_NOT_OFFERED`), neuloží se ani poznámka a nezmění se verze rezervace.
- **Skutečnost:** Odpověď je HTTP 200, `status: saved`, bez kódu chyby a bez otisku; neplatná úprava není odmítnuta.
- **Důkaz:** `reports/runs/2026-12-13T10-15-12-724Z-_US-12/record.json`, `reports/runs/2026-12-13T10-17-00-476Z-_US-12/record.json`, `reports/runs/2026-12-13T10-18-47-982Z-_US-12/record.json`: pokaždé `failed`, `error.location.line: 243`. Odpověď `saved` proti očekávanému `error/TIME_NOT_OFFERED` je v `results.json` stejných běhů; trace a snímek jsou v odpovídajícím podadresáři `test-results/2026-12-13T10-18-47-982Z-_US-12/` pro tento test.

Další aserce databáze se kvůli pádu na odpovědi neprovedly; konečný obsah řádku zde netvrdím. Report zatím neschválil Tomáš; test a aplikace zůstaly beze změny.
