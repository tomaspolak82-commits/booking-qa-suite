# Review testů: US-09 přehled rezervací

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-12 nad první podobou testů (necommitnuté, `tests/us-09/` a nové soubory `pages/owner-overview-page.ts`, `support/overview-*.ts`, `data/overview.ts`). Před review prošel první běh 31/31.

Žádný nález není vysoký. Podle `critic.md` opraveny nálezy 1, 2, 4 a 5; nálezy 3 a 6 až 10 vědomě neřešeny. Opravy udělal `test-builder`, hlavní relace pustila `tsc` (bez chyb) a ověřovací běh 31/31; tři závěrečné běhy ověřil `npm run check:done`. Reviewer opravenou podobu znovu nekontroluje.

Úprava test casu TC-09-04 (L a M prohozené, aby potvrzená rezervace nebyla první v liště) je zapsaná jako mezera v `docs/decisions.md` (Review dávek US-02 až 05, mezery US-06, 08, 09); test už ji dělá, do schváleného souboru přijde se změnou schvalování v údržbě soudců. Po review ještě `test-builder` přesunul ověření TC-09-28 a 29 do těla testu (lint `no-assertion` v `check:done`), chování beze změny.

Otisk vstupů: eca3d666efa4e64f1f80c67c4ad04ee5984b365145eab1f8366c6742e287d13c

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-09-01 a TC-09-07: všechny rezervace měly stejnou službu a regex `[\s\S]*` nehlídal, čí název je v řádku. | střední | opraveno: každá rezervace vlastní službu (`newService`), řádek obsahuje název své služby v pořadí podle test casu a ne názvy ostatních |
| 2 | TC-09-04 potvrzoval nejstarší čekající rezervaci, takže nešlo odlišit „potvrdil kliknutou“ od „potvrdil první“. | střední | opraveno v testu (L v D(+9), M v D(+1) před L v liště; úprava test casu zapsaná jako mezera v `docs/decisions.md`), test ověří pořadí v liště a že M zůstala `pending` |
| 3 | Rezervace přes půlnoc: přehled řadí rezervace do dne jen podle začátku (`app_src/src/app/sprava/admin-section.tsx:105`), blokace podle celého rozsahu (`:106`); rezervace z neděle 23:30 do pondělí 00:30 by v pondělí chyběla. | střední | vědomě neřešeno v této dávce: AK to nežádá a není ověřené, jestli rezervace přes půlnoc vůbec může vzniknout (klient ji nedostane v nabídce, u ručního zápisu majitelky neověřeno). Otevřený nález pro analytika v `docs/decisions.md` |
| 4 | TC-09-24 porovnával řádek lišty jen sám se sebou. | nízká | opraveno: při prvním načtení `barRowPattern` proti připraveným datům |
| 5 | Chyběly části Důkazu: databáze u TC-09-26 a 27 (HA, HB), začátky JA až JE u TC-09-30. | nízká | opraveno: čtení z databáze; TC-09-24 čte databázi po t3 už v původní podobě |
| 6 | Ověření barev je slabé (jen nerovnost dvojic) a kontrola je ve dvou verzích. | nízká | vědomě neřešeno: práh kontrastu není ve specifikaci, test case slabší ověření dovoluje |
| 7 | `expectFullLoads` porovnává jen nadpisy dnů. | nízká | vědomě neřešeno: obsah se ověřuje po kliknutí |
| 8 | Část ověření je v page objectu (`expectDays`, `follow`, `expectFullLoads`). | nízká | vědomě neřešeno |
| 9 | TC-09-05 a 06 závisí na nule cizích čekajících rezervací. | nízká | vědomě neřešeno: test case to předepisuje, cizí data dají BLOKOVÁNO, ne pád |
| 10 | `anywhereOnPage` bez `exact`, věta s tečkou z `cs.ts:69`. | nízká | vědomě neřešeno: pro důkaz nepřítomnosti záměrně volnější; znění schválil test case |

Bez výhrad podle reviewera: TC-09-02, 03, 05, 06, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 28, 29 a 31.

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: ac4f486b4041cace156f62f38e4840844bc0fea144ccf6e9d6a9c1792dc119b8

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: a713f7c69df0882843b08cacad61dc081e6613c38fb5b64265834eb27f9a71ab

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: d4b74ca6c0d8b25acae5afd9fd3cc8509d443649820583c7ae1dd13179696fee
