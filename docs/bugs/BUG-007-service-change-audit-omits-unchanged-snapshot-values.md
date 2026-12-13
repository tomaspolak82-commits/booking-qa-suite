# BUG-007: Audit změny služby vynechá nezměněnou délku a cenu služby

- **AK:** US-12/AK29
- **Test:** us-12/us12-edit-service-snapshot.spec.ts › changing to a service of the same length and price (also of the same name) keeps the name, length and price before and after in the audit
  - **Pád:** řádek 97
- **Závažnost:** střední
- **Kroky:**
  1. Připravit rezervaci služby A, délka 60 minut, cena 800 Kč, a službu B s jiným názvem, stejnou délkou a cenou.
  2. V detailu rezervace změnit službu A na B a uložit.
  3. Přečíst audit `booking.updated` této rezervace.
- **Očekávání podle AK:** TC-12-33 a rozhodnutí Q1 vyžadují při změně služby snímek ID, názvu, délky a ceny před a po, včetně nezměněných hodnot.
- **Skutečnost:** Rezervace se uloží správně, audit však obsahuje jen ID a název služby; `serviceDurationMinutes` a `servicePriceCzk` chybí.
- **Důkaz:** `reports/runs/2026-12-13T10-15-12-724Z-_US-12/record.json`, `reports/runs/2026-12-13T10-17-00-476Z-_US-12/record.json`, `reports/runs/2026-12-13T10-18-47-982Z-_US-12/record.json`: pokaždé `failed`, `error.location.line: 97`. Rozdíl skutečného a očekávaného objektu je v `results.json` stejných běhů; trace a snímek jsou v odpovídajícím podadresáři `test-results/2026-12-13T10-18-47-982Z-_US-12/` pro tento test.

Druhá varianta s totožným názvem služby se kvůli prvnímu pádu neprovedla. Report zatím neschválil Tomáš; test a aplikace zůstaly beze změny.
