# Review testů: US-08 přihlášení majitelky

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-12 nad první podobou testů (necommitnuté, `tests/us-08/` a nové soubory `support/owner.ts`, `support/owner-browsers.ts`, `pages/action-answer.ts`, `pages/owner-login-page.ts`, `pages/owner-admin-page.ts`, `pages/owner-blocks-page.ts`, fixtura `testOwner` v `support/fixtures.ts`).

Před review: první běh 12/13. TC-08-02 padal na chybě testu: aplikace má `cacheComponents: true` (`app_src/next.config.ts:5`) a po klientské navigaci drží předchozí stránku skrytou v DOM (Next.js `<Activity mode="hidden">`), takže `toHaveCount(0)` započítal skrytý formulář z `/sprava/klienti`. `test-builder` zúžil lokátory správy na viditelné prvky; další čtyři běhy 13/13.

Žádný nález není vysoký. Podle `critic.md` opraveny nálezy 1, 2, 3 a 7; nález 4 přijat jako mezera v test casech; nálezy 5 a 6 vědomě neřešeny. Opravy udělal `test-builder`, hlavní relace pustila `tsc` (bez chyb) a ověřovací běh 13/13; tři závěrečné běhy ověřil `npm run check:done`. Reviewer opravenou podobu znovu nekontroluje.

Oprava test casů TC-08-06, 08 a 13 (a společné zásady „Co je správa viditelná“) je zapsaná jako mezera v `docs/decisions.md` (Review dávek US-02 až 05, mezery US-06, 08, 09) a do schváleného souboru přijde se změnou schvalování v údržbě soudců.

Otisk vstupů: eca3d666efa4e64f1f80c67c4ad04ee5984b365145eab1f8366c6742e287d13c

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-08-04: množina otisků `sessions` se nečetla před čtyřmi špatnými hesly, takže by prošla chyba, která session vloží bez cookie. | střední | opraveno: `sessionHashes()` před variantami a po nich `toEqual(hashesBefore)` |
| 2 | Nepřítomnost správy a formuláře přes filtr viditelnosti je u čerstvě načtené stránky slabá: správa vykreslená nepřihlášenému a skrytá CSS by prošla. | střední | opraveno: varianty bez filtru `expectAbsentInDocument` a `expectFormAbsentInDocument` po každém `goto`/`reload`; filtr jen po klientské navigaci; TC-08-01 navíc kontroluje HTML bez prohlížeče (`getAdministrationPage`) |
| 3 | Úklid po pádu: TC-08-12 mohl po uvolnění zámku nechat platnou neregistrovanou session (další běh TC-08-10 by skončil BLOKOVÁNO); TC-08-13 registroval blokaci k úklidu pozdě. | nízká až střední | opraveno: `watchPendingLogin` a dočkání čekajícího přihlášení v `cleanUp`; blokace se registruje podle dne hned po jeho výběru |
| 4 | TC-08-06 a 13 chtějí tlačítko „Odhlásit“ na každé stránce správy, aplikace ho má jen v přehledu. | nízká | test odpovídá kódu, oprava test casu zapsaná jako mezera v `docs/decisions.md`: „Odhlásit“ je jen v `app_src/src/app/sprava/admin-section.tsx:59-61`, podstránky mají jen `AdminNav`; spec ho na každé stránce nepředepisuje, rozhoduje kód |
| 5 | TC-08-12 čeká v `pg_locks` jen 5 s (`expect.timeout`), test case dovoluje 30 s; na zatíženém PC hrozí falešný pád. | nízká | vědomě neřešeno: `timeout:` v testech zakazuje lint (soudce); případná výjimka patří do údržby soudců |
| 6 | Dotaz `someoneWaitsForSessions` hledá jakoukoli čekající žádost o zámek, ne tu z tohoto přihlášení. | nízká | vědomě neřešeno: `workers: 1` |
| 7 | `ActionAnswer.state()` bez ukazatele hledal první `{"status":…}` v celém těle. | nízká | opraveno: bez ukazatele `"a":"$@<n>"` vyhodí srozumitelnou chybu |

Bez výhrad podle reviewera: TC-08-01, 02, 03, 05, 06, 07, 08, 09, 10, 11 a 13.

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: 079dd1f1992027a9498a56ff15c2b1a4b889ca4daa9de159052b157082267c91

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 2568b2876c06cdb70790e0cf4581ce7e7632c1ce2bbc3728f299b2f88a205ecf

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 4659fa99b83f6ac9df511c6d4851601450cfdab2decd3c6a60cf320e57defa9f
