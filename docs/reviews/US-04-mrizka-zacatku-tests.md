# Review testů: US-04 mřížka začátků

Otisk vstupů: 2fc0d019bc01d094a314bb933a781230b7d9ff4d9ca9aa423d750a41174b3974

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-12 nad testy TC-04-21 až TC-04-39 (`tests/us-04/grid-*.spec.ts`, `clock-change-grid.spec.ts`, `clock-change-missing-times.spec.ts`, `pages/booking-grid.ts`, `support/grid.ts`; později commit 453ef65). Reviewer nic nespouštěl ani neměnil. Mutanty neposuzoval: tato sada je podle rozhodnutí Tomáše z 2026-12-12 nemá, proto byl hlavním důkazem rozbor věrohodných chyb aplikace, které testy chytí nebo nechytí. Jeho text zůstal jen v konverzaci, tento soubor ho shrnuje.

Reviewer potvrdil: všech 19 TC má test se svým tagem; seznamy časů se porovnávají celé (`toEqual`) a jsou napsané z pravidla, ne opsané z aplikace; každé odeslání kontroluje HTTP 200, odmítnutí celý text hlášky, kód v odpovědi a prázdnou databázi, přijetí řádek v pražském čase a délku z okamžiků. Vysoký nález nenašel.

Věrohodné chyby aplikace, které testy podle revieweru chytí: mřížka od půlnoci nebo z jiného dne (TC-04-24, 25), tolerance jedné minuty (TC-04-23), mřížka posunutá koncem rezervace v nabídce i při odeslání (TC-04-26 až 28), konec rezervace zaokrouhlený dolů (TC-04-28, D2), posun pásma čtený o půlnoci nebo z předchozího dne (TC-04-29, 30), jednoprůchodový převod pásma (TC-04-31, 32), opakovaný čas hledaný jen jedním směrem (TC-04-32, 34), zavírací 24:00 čtené jako 23:59 nebo půlnoc + 24 h (TC-04-31, 36), konec v místních minutách (TC-04-37), konec počítaný v místním čase (TC-04-38, 39), konstantní posun +1 h bez letního času (TC-04-29).

Běhy hlavní relace před opravami: tři běhy `@US-04` 39/39 (`reports/runs/2026-12-12T10-17-14-660Z-_US-04`, `…10-19-11-620Z…`, `…10-21-07-858Z…`), celá sada 145/147, padají jen TC-05-40 a TC-05-43 na schválený BUG-001 (`reports/runs/2026-12-12T10-23-46-819Z-all`).

Podle `critic.md`: vysoký nález není, opravují se tři s nejlepším poměrem přínosu a ceny (1, 2, 3).

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | `expectSavedRow` pětkrát zkopírovaný (a v TC-04-39 po svém), postup odmítnutí asi desetkrát, konstanty služeb ve spec souborech místo v `data/` (strategie §7). | střední | opraveno: postupy `GridClient.sendRefused`, `sendAccepted`, `expectRealMinutes` (`pages/booking-grid.ts`), uložení přes `GapClient.expectSaved`, služby do `data/booking-data.ts`; `clock-change-missing-times.spec.ts` z 349 na 281 řádků. |
| 2 | TC-04-28 zapisuje cizí rezervace 45 a 30 minut se snímkem 60minutové služby; chybu „konec ze snímku délky místo z `ends_at`“ by pak chytil jen den D2. | nízká | opraveno: sousední rezervace se službou 45 a 30 minut (`SERVICE_45`, nová `SERVICE_30`). Návrh builderu doplnit to větou do test casu TC-04-28 čeká na Tomáše (změna schváleného souboru). |
| 3 | Špatně spočítaný den přechodu hlásí pomocník jako `BLOKOVÁNO` a chybějící zónu jako obyčejnou chybu, test case chce obráceně (`support/clock-days.ts:43-45, 59`, `support/dates.ts:47-64`). | nízká | opraveno: chybějící data zóny `BLOKOVÁNO` (`requirePragueZone`, `support/dates.ts`), špatně spočítaný den nebo posun obyčejná chyba (`support/clock-days.ts`). Obě větve se nespustily (data zóny tu jsou, Node 24.16.0 `Europe/Prague` zná). |
| 4 | Server běží v testech jen s `TZ=UTC`; chyba „místní konstruktor `Date` místo `Date.UTC`“ ve `wallClockAsUtc` (`app_src/src/modules/bookings/domain/prague-time.ts:32-36`) by pod UTC prošla. | nízká | vědomě neřešeno: `TZ=UTC` je schválené rozhodnutí (3c90644); jednorázový běh s `TZ=Europe/Prague` by byla změna soudce, návrh pro Tomáše. |
| 5 | V pracovním stromu byly smíchané dávky (TC-04-20 a TC-05-44) a reviewer neviděl záznamy běhů. | nízká | vyřešeno: dávky commitnuté zvlášť (453ef65, 04386f6, a75b6ac); záznamy běhů jsou mimo Git v `reports/runs/`. |

## Po opravách

2026-12-12 (hlavní relace): opravy v commitu, `tsc --noEmit` exit 0; tři běhy `@US-04` 39/39 (`reports/runs/2026-12-12T10-32-35-614Z-_US-04`, `…10-34-33-202Z…`, `…10-36-30-923Z…`), `@US-03` 23/23 (`…10-38-28-408Z-_US-03`, sdílené `support/dates.ts` a `support/clock-days.ts`). Oddíl Uzavření s `check:done` přibude po údržbě soudců, která z `check:done` odstraní požadavek na mutanty (`docs/plan.md` oddíl 0, krok A).

## Review 2026-12-12 (po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext). Rozdíl `e496311..c46480c` obsahuje jen `playwright.config.ts` (odstraněn `gateLean`), proto prošel celou dávku proti test casům. Všech 19 TC má test se svým tagem; seznamy časů se porovnávají celé, odmítnutí mají kód, celý text hlášky, databázi a kontrolní větev, přijetí databázi a skutečnou délku. V testech nezbyl odkaz na mutanty a nic neubylo. Opravy 1 až 3 předchozího review platí. Tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Hlavička `data/offer-times.ts` tvrdila, že soubor patří jen dávce US-02. | nízká | opraveno (`test-builder`) |
| 3 | Lint `check:done` [no-assertion]: TC-04-23, 25, 33 a 34 měly ověření jen v `pages/booking-grid.ts`, ne v těle testu (zjistil `check:done`, ne reviewer). | nízká | opraveno v 26776d6 (`test-builder`): přímé ověření uloženého začátku z řádku, který vrací `sendAccepted`; hlavní relace zkontrolovala rozdíl |
| 2 | Seznam `['00:00','00:30','01:00']` v TC-04-37 je v testu, ne v `data/offer-times.ts`, kam ho řadí Společné zásady. | nízká | vědomě neřešeno: hodnota plyne z pravidla, na ověření nemá vliv |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: 702dd875ef2c07937bc6a53c0a6f5cb2843dd5c19e7f136f2225e8dfdc8a214f

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 737acd01dfd1b86319ee9e593e3554d3395c9ab3c80e3dbd215124850eca087f

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: e06eccab2a18fa1d3d0009fcecc26b102a7ec5dc468664dc8839b7bacc4806b0
