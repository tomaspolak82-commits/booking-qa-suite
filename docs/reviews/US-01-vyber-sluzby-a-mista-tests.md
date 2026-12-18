# Review testů: US-01 výběr služby a místa

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu 5d9b07b plus opravou TC-01-01 a TC-01-03 (řádek délky a ceny jako samostatný odstavec, `toHaveText`). Před review prošly tři běhy 15/15 (`reports/runs/2026-12-13T06-57-43-532Z-_US-01`, `…07-00-31-708Z…`, `…07-01-12-396Z…`). Dřívější review z 2026-12-12 (opravy v 5d9b07b, vysoká TC-01-13) nemá zapsané nálezy; toto review ho nahrazuje.

Oprava TC-01-01 před review: test padal podle náhodné přípony popisu (slepený text karty „…e0d4f031“ + „45 min“ = „…145 min“, běh `2026-12-13T06-55-36-252Z-_US-01`); chyba testu, ne aplikace.

Žádný nález není vysoký. Podle `critic.md` opraveny nálezy 1, 3 a 5; ostatní vědomě neřešeny. Opravy udělal `test-builder`. Nové lokátory jsou v `pages/us01-checks.ts`, ne ve sdílených page objectech (ty importují uzavřené dávky; sdílené soubory vráceny do podoby HEAD, `check:done` US-02, 03, 05, 06, 09 dál DONE). První běh po opravě odhalil slepý lokátor `anyTimeText` (TC-01-07, běh `2026-12-13T07-11-19-500Z-_US-01`, chyba testu), opraveno na `getByRole('radio', { name })`.

Tři běhy na opravené podobě 15/15: `reports/runs/2026-12-13T07-17-43-649Z-_US-01`, `…07-18-25-857Z…`, `…07-19-09-033Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 9b4954e7246f21fc50d20c8a8076a97eaea25d7f002200521cb01f2ec97e0829

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-01-13 (`address-fallbacks.spec.ts:81`, `cutoffHour: 23`) padá od 23:00 do 23:59 pražského času i se zdravou aplikací (`availability.ts:56`). | střední | opraveno: hodiny serveru (`serverClock`) na dnešních 12:00, dny počítané od nastaveného dne |
| 2 | TC-01-02: dopisují se jen čtyři pojmenovaná skrytá pole; délka nebo cena z formuláře pod jiným názvem by prošla. | nízká až střední | vědomě neřešeno: test case jmenuje tato pole, ochranu dává TC-01-03 |
| 3 | TC-01-07 ověřuje „žádné časy“ jen strukturou. | nízká | opraveno: žádný čas tvaru `H:MM` na stránce (`anyTimeText`, přepínač podle jména nebo text), s pojistkou, že po zobrazení nabídky lokátor čas najde |
| 4 | TC-01-06 počítá volby místa jen uvnitř skupiny. | nízká | vědomě neřešeno |
| 5 | TC-01-09 a 10 ověřují místo v pohledu majitelky podřetězcem řádku. | nízká | opraveno: místo jako celé pole mezi oddělovači (`bookingRowWithPlace`), opačné místo počet 0; místo nemá vlastní prvek (návrh pro vývoj: `data-testid="booking-place"`) |
| 6 | TC-01-11 pokrývá jen jeden směr pauzy na přesun. | nízká | vědomě neřešeno: mimo AK, případně nový test case |
| 7 | TC-01-12 závisí na pořadí služeb v DB (při zbytcích BLOKOVÁNO). | nízká | vědomě neřešeno |
| 8 | TC-01-14 vypíná všechny služby ve sdílené DB; při tvrdém ukončení zůstanou vypnuté. | nízká | vědomě neřešeno: test case to dovoluje, fixtura je při pádu zapne |
| 9 | AK7 nemá štítek `@US-01/AK7` (pokrývá TC-04-07), smoke nemá `@TC-01-01`. | nízká | vědomě neřešeno: štítek by změnil uzavřenou dávku US-04 |

Bez výhrad podle reviewera: TC-01-01, 03, 04, 05, 08, 12 a 14.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 9c2e9ce578b9d4e9dc297e489f0da6cc0707dcc857015a3324b535eb897774cd

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: c76d24c48f0873d9d6387f266f39204834ef9b269fd3ac0a2c2d78441ed6db01
