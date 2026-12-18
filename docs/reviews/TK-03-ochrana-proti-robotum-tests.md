# Review testů: TK-03 ochrana proti robotům

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu 6e5bdc5. Před review prošly tři běhy 13/13 (`reports/runs/2026-12-13T06-56-48-628Z-_TK-03`, `…07-01-54-214Z…`, `…07-02-36-731Z…`).

Žádný nález není vysoký. ALTCHA se v testech neobchází (řešení počítá knihovna `altcha`), odmítnutí se ověřuje kódem a kladnou kontrolou se stejným formulářem. Podle `critic.md` opraveny nálezy 1 a 3; ostatní vědomě neřešeny. Opravy udělal `test-builder`; nové funkce jsou v `pages/tk03-submission.ts`, ne ve sdílených page objectech (ty importují uzavřené dávky).

Tři běhy na opravené podobě 13/13: `reports/runs/2026-12-13T07-13-41-564Z-_TK-03`, `…07-14-24-891Z…`, `…07-15-08-763Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: e2aa18d93509be3fbf4a80f57811aaf27fd6a578961bba18c8a243ae67a64d24

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-03-73: výčet prvků se nekontroloval po uvolnění výzvy (`releaseChallenge()`); hádanka po vyřešení by prošla. | střední | opraveno: stejná kontrola i po uvolnění výzvy. Rozsah (formulář a klikací obrázky stránky bez fotek záhlaví a služby) beze změny, rozhodnutí v `docs/decisions.md` (kontrola celé stránky padala na zdravé stránce) |
| 2 | TC-03-73 krok 5: chybí zápis ruční kontroly. | střední | otevřené: ruční krok dělá Tomáš, zápis přijde k výsledkům běhu |
| 3 | Ověření spotřebovaná widgetem v prohlížeči (TC-03-68, 73) se neregistrovala k úklidu, řádky v `altcha_used_challenges` zůstávaly. | nízká | opraveno: `nonce` z odeslaného požadavku se registruje přes `botRows.trackChallengeOf` |
| 4 | Text hlášky a odkaz `tel:` v TC-03-68 převzaté z aplikace. | nízká | vědomě neřešeno: test case to připouští (štítek kód) |
| 5 | TC-03-69: hranice 60 minut ukotvená na skutečný čas přípravy, na pomalém stroji falešný pád. | nízká | vědomě neřešeno: tři běhy prošly |
| 6 | TC-03-63 zkouší platnost ověření jen v 9. a 11. minutě. | nízká | vědomě neřešeno: podle test casu |
| 7 | Souběh TC-03-65 a 71 dokazuje překryv jen dvou transakcí (pool aplikace má 2 spojení). | nízká | vědomě neřešeno: test casy to uvádějí |

Bez výhrad podle reviewera: TC-03-61, 62, 64, 66, 67, 70 a 72.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 6351bab932e46acf32c197ceba2105fa2045eeb4c21893d454d0df2265df7dbe

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Zachytávání požadavků zapnuté před načtením stránky (baded74) nemění, co TC-03-61 až 73 ověřují; bez výhrad.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 73a39ec45e213d3ee7cc4a0051cc912d47ac6b4b9183dcb4d0f6a2234dade64c
