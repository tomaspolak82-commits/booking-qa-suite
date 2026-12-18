# Review testů: US-05 formulář a kontroly údajů (dávka 1 fáze 5)

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-11 nad testy z commitu 861eb91 (TC-05-10 až TC-05-27). Nález 1 a 2 ověřila hlavní relace v kódu (`app_src/src/modules/bookings/contracts.ts:7`, `app_src/src/app/actions.ts:63-65`, `app_src/src/modules/bookings/domain/availability.ts:117`). Test casy po review zpřísněné (commit cfb15a8), Tomáš je schválil 2026-12-11.

Pravidlo „Odmítnutí musí přijít od aplikace“ z oddílu Společné zásady dávky platí pro vyjmenované test casy, i když jejich řádek Důkaz zmiňuje jen `alert`. U TC-05-17, 18, 19, 21, 23 a 26 je text hlášky v testech už ověřený (commit 861eb91); u TC-05-14 a 15 ho doplní oprava nálezu 1 (`INVALID_PHONE` do `ERROR_TEXT` v `data/booking-data.ts`). U nálezu 5 platí pro 101 znaků `NAME_LENGTH_MAX + 1`, stejně jako v TC-05-21.

Opravy nálezů 1, 2 a 5 dělá `test-builder` po schválení; hlavní relace je zkontroluje čtením rozdílu a `npm run check:done`. Reviewer opravenou podobu znovu nekontroluje.

Opravy hotové 2026-12-11: nález 1 (`ERROR_TEXT.INVALID_PHONE`, ověření textu v TC-05-14 a 15, noví mutanti `US-05-AK6-leading-zero-accepted`, `-letters-accepted`, `-eight-digits-accepted`, každý zabitý na řádku s textem hlášky, v serverovém logu `dbCode 23514`), nález 2 (mutant `US-05-AK3-slot-taken-reported-as-time-not-offered` znovu zabitý na řádku se `SLOT_TAKEN`), nález 5 (`NAME_LENGTH_MAX` a `NAME_LENGTH_MAX + 1` v TC-05-24). Hlavní relace zkontrolovala rozdíl, `tsc` bez chyb, tři běhy `@US-05` 30/30.

Otisk vstupů: 2fc0d019bc01d094a314bb933a781230b7d9ff4d9ca9aa423d750a41174b3974

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-05-14 a TC-05-15 (US-05/AK6): po odmítnutí telefonu test ověřuje jen `alert`. Když aplikace neplatný telefon pustí (nula na začátku, písmena, 8 číslic), odmítne ho databáze (`bookings_phone_format`) a klient dostane obecnou hlášku `UNEXPECTED`, která je také `alert`; test projde. Mutanti existují jen pro `+421` a 10 číslic. | vysoká | oprava: test case nově vyžaduje text `INVALID_PHONE` (oddíl Společné zásady dávky); builder doplní ověření a mutanty pro nulu na začátku, písmena a 8 číslic, které padnou na řádku s hláškou |
| 2 | TC-05-12: test chce jen `SLOT_TAKEN`, test case připouštěl i `TIME_NOT_OFFERED`; mutant „slot-taken-reported-as-time-not-offered“ tak neporušoval test case. | nízká až střední | oprava: test case zúžený na `SLOT_TAKEN` (obsazený čas v kódu jinou hlášku nedává); mutant tím odpovídá test casu |
| 3 | Mutanty `AK8-address-required-removed` a `AK12-name-required-removed` (TC-05-20) neporušují AK8 a AK12: bez `required` odmítne prázdné pole aplikace sama. Dokazují jen „zastaví už prohlížeč“ z test casu. | nízká | vědomě neřešeno: jde o zařazení mutantu, ne o falešné projití; TC-05-20 tohle chování výslovně chce |
| 4 | U přijímaných hodnot (AK5, AK9, AK10, AK12, AK13, AK20, AK21) padají mutanti na `confirmationHeading`, ne na kontrole databáze, kterou test case určuje jako důkaz přijetí. | nízká | vědomě neřešeno: test na potvrzení musí počkat, než zkontroluje databázi; kontrola databáze následuje hned po něm, falešné projití nehrozí |
| 5 | TC-05-24: délky 100 a 101 napsané v testu (`textOfLength(100, …)`) místo `NAME_LENGTH_MAX` z `data/`. | nízká | oprava: builder použije hodnoty z `data/` |

Reviewer potvrdil: `submitAndWaitForReply()` nečte výsledek předchozího pokusu (značka se vrací před každým kliknutím, přechod přes „Odesílám…“) a `watchSubmissions()` počítá (kontrolní platné odeslání v TC-05-20). Bez výhrad: TC-05-10, 11, 13, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27.

## Review 2026-12-12 (rozdíl od 659393d, po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) nad rozdílem `659393d..c46480c`. Spec soubory dávky se nezměnily; rozdělení `pages/booking-page.ts` jen deleguje na nové page objecty se stejnou logikou. Ověření, která dřív zabíjela mutanty (texty `INVALID_PHONE`, `INVALID_ADDRESS`, `INVALID_INPUT`, `SLOT_TAKEN`, počítadla, kód 23514), v testech zůstala. Opravy 1, 2 a 5 předchozího review platí. Opravu nálezu 1 udělal `test-builder`, hlavní relace ji zkontrolovala čtením rozdílu; tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-05-16 ověřoval jen odkaz s telefonem majitelky, ne že hláška je o telefonu. | nízká | opraveno: celý text `INVALID_PHONE` |
| 2 | TC-05-11 neověřuje druh hlášky. | nízká | vědomě neřešeno: AK3 druh nežádá, totéž kryje TC-05-14 |
| 3 | Hranice délky po ořezání mezer (jméno, adresa) se nezkouší. | nízká | vědomě neřešeno: nad rámec AK a test casů; námět na doplnění |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: aef34c97f5583e2c8cda8cebacdd2724ece6ed16cb6abd344bc3f1346d16365b

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: b1e2547c5906219dc3e57300ffacc2bbd6de2af4057a1c37047ec9341bffdfc0

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: d4c777226070e8e3ff25ba0d406bd9eb8119e673da75671bc4e1e5fcd56ecfc8
