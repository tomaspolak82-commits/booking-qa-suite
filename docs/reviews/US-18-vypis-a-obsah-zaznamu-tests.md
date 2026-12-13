# Review testů: US-18 výpis a obsah záznamů

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-18-vypis-a-obsah-zaznamu-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Opuštěný soubor audit-list-and-content.spec.ts obsahuje jen export a komentář | nízká | vědomě neřešeno: uživatelské instrukce zakazují mazat existující soubory bez výslovného pokynu; soubor nemá test ani vliv na pokrytí |
| 2 | CSS lokátor hodnoty v AuditBookingEdit | nízká | vědomě neřešeno: je zapouzdřený v pages a odpovídá stabilní vazbě dt/dd; samotné review připouští ponechání, změna aplikace pro test-id je mimo rozsah |

Opravy zjištěné během: nová `support/us18-pipeline-fixtures.ts` posílá chybějící hodnoty auditu jako skutečné SQL NULL (JSON null porušoval CHECK). Původní sdílený AuditSeed zůstal nezměněn. TC-18-06 registruje nové jméno rezervace před přejmenováním pro úklid a při kontrole viditelné stránky používá innerText, aby nečetl skrytou stránku detailu z mezipaměti Next.js. Žádné očekávání auditu ani AK nebylo oslabeno.

`npx tsc --noEmit -p .`: exit 0. Před opravou: `reports/runs/2026-12-13T10-31-21-849Z-_US-18/record.json`, `reports/runs/2026-12-13T10-32-11-286Z-_US-18/record.json`, `reports/runs/2026-12-13T10-32-58-961Z-_US-18/record.json` — chyby přípravy a čtení skryté stránky, 11/21 celé US-18.

Po všech opravách tři po sobě jdoucí běhy celé US-18, pokaždé **21/21 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T11-03-08-619Z-_US-18/record.json`
- `reports/runs/2026-12-13T11-03-57-981Z-_US-18/record.json`
- `reports/runs/2026-12-13T11-04-49-826Z-_US-18/record.json`

Mezilehlá trojice `2026-12-13T10-47-10-685Z-_US-18`, `2026-12-13T10-48-04-397Z-_US-18`, `2026-12-13T10-49-01-928Z-_US-18` (20/21) odhalila rozdíl SQL NULL proti prázdnému objektu při zobrazení nové hodnoty; není důkazem konečné verze. Samostatnou vrstvu „kód“ review neuvádí. Žádný nový BUG aplikace; původní selhání byla chybami testů. Nezávislé review nové runtime opravy znovu nekontrolovalo. Konečný stav ověřuje `check:done`.

Otisk vstupů: 10bf41251cb45bb06c0dfd2ded4cb4e33b90ad170c4de891cf84a7534c695cdc
