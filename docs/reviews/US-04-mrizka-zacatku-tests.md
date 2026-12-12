# Review testů: US-04 mřížka začátků

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-12 nad testy TC-04-21 až TC-04-39 (`tests/us-04/grid-*.spec.ts`, `clock-change-grid.spec.ts`, `clock-change-missing-times.spec.ts`, `pages/booking-grid.ts`, `support/grid.ts`; později commit 453ef65). Reviewer nic nespouštěl ani neměnil. Mutanty neposuzoval: tato sada je podle rozhodnutí Tomáše z 2026-12-12 nemá, proto byl hlavním důkazem rozbor věrohodných chyb aplikace, které testy chytí nebo nechytí. Jeho text zůstal jen v konverzaci, tento soubor ho shrnuje.

Reviewer potvrdil: všech 19 TC má test se svým tagem; seznamy časů se porovnávají celé (`toEqual`) a jsou napsané z pravidla, ne opsané z aplikace; každé odeslání kontroluje HTTP 200, odmítnutí celý text hlášky, kód v odpovědi a prázdnou databázi, přijetí řádek v pražském čase a délku z okamžiků. Vysoký nález nenašel.

Věrohodné chyby aplikace, které testy podle revieweru chytí: mřížka od půlnoci nebo z jiného dne (TC-04-24, 25), tolerance jedné minuty (TC-04-23), mřížka posunutá koncem rezervace v nabídce i při odeslání (TC-04-26 až 28), konec rezervace zaokrouhlený dolů (TC-04-28, D2), posun pásma čtený o půlnoci nebo z předchozího dne (TC-04-29, 30), jednoprůchodový převod pásma (TC-04-31, 32), opakovaný čas hledaný jen jedním směrem (TC-04-32, 34), zavírací 24:00 čtené jako 23:59 nebo půlnoc + 24 h (TC-04-31, 36), konec v místních minutách (TC-04-37), konec počítaný v místním čase (TC-04-38, 39), konstantní posun +1 h bez letního času (TC-04-29).

Běhy hlavní relace před opravami: tři běhy `@US-04` 39/39 (`reports/runs/2026-12-12T10-17-14-660Z-_US-04`, `…10-19-11-620Z…`, `…10-21-07-858Z…`), celá sada 145/147, padají jen TC-05-40 a TC-05-43 na schválený BUG-001 (`reports/runs/2026-12-12T10-23-46-819Z-all`).

Podle `critic.md`: vysoký nález není, opravují se tři s nejlepším poměrem přínosu a ceny (1, 2, 3).

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | `expectSavedRow` pětkrát zkopírovaný (a v TC-04-39 po svém), postup odmítnutí asi desetkrát, konstanty služeb ve spec souborech místo v `data/` (strategie §7). | střední | k opravě (test-builder): pomocník do `support/grid.ts`, postupy jako metody `GridClient`, služby do `data/booking-data.ts`. |
| 2 | TC-04-28 zapisuje cizí rezervace 45 a 30 minut se snímkem 60minutové služby; chybu „konec ze snímku délky místo z `ends_at`“ by pak chytil jen den D2. | nízká | k opravě (test-builder): sousední rezervace se službou odpovídající délky. |
| 3 | Špatně spočítaný den přechodu hlásí pomocník jako `BLOKOVÁNO` a chybějící zónu jako obyčejnou chybu, test case chce obráceně (`support/clock-days.ts:43-45, 59`, `support/dates.ts:47-64`). | nízká | k opravě (test-builder). |
| 4 | Server běží v testech jen s `TZ=UTC`; chyba „místní konstruktor `Date` místo `Date.UTC`“ ve `wallClockAsUtc` (`app_src/src/modules/bookings/domain/prague-time.ts:32-36`) by pod UTC prošla. | nízká | vědomě neřešeno: `TZ=UTC` je schválené rozhodnutí (3c90644); jednorázový běh s `TZ=Europe/Prague` by byla změna soudce, návrh pro Tomáše. |
| 5 | V pracovním stromu byly smíchané dávky (TC-04-20 a TC-05-44) a reviewer neviděl záznamy běhů. | nízká | vyřešeno: dávky commitnuté zvlášť (453ef65, 04386f6, a75b6ac); záznamy běhů jsou mimo Git v `reports/runs/`. |
