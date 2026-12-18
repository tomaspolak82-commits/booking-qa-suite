# Review testů: TK-05 ukládání a zobrazení času

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu f345af8. Před review prošly tři běhy 11/11 (`reports/runs/2026-12-13T07-39-27-326Z-_TK-05`, `…07-40-04-981Z…`, `…07-40-45-054Z…`).

Žádný nález není vysoký. Podle `critic.md` se opravují nálezy 1 a 2 (builder: Codex podle `docs/agents/builder.md`), ostatní vědomě neřešeny.

Opravy 1 a 2 udělal Codex (`support/tk05-fixtures.ts`: `Tk05Clock` po každém `set` čte `now` zpět a nabízí `serverTimeZone`; testy TK-05 importují fixtury TK-05; TC-05-70 ověřuje `UTC` serveru). Sdílené soubory beze změny; Claude zkontroloval rozdíl a `tsc`. Záznam buildera: `docs/agents/out/TK-05-builder.md`.

Tři běhy na opravené podobě 11/11: `reports/runs/2026-12-13T07-59-44-019Z-_TK-05`, `…08-00-27-642Z…`, `…08-01-12-094Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 53044bb3b39f3f364d7fbace8bbf19e6238b046325f1cc5b047d53a334d0ddbf

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Nastavení hodin serveru se nikde nečte zpět: `ServerClock.set` (`support/fixtures.ts:41-52`) kontroluje jen HTTP ok. U TC-05-68 a 69 (`tests/tk-05/clock-change-keeps-bookings.spec.ts:52,57,104,109`) by krok „po přechodu“ běžel na skutečných hodinách, kdyby se hodiny neposunuly, a test by zezelenal. | střední | opraveno: po každém nastavení hodin v testech TK-05 udělat GET na adresu hodin (endpoint vrací `now`, `scripts/app-clock/preload.mjs:84`) a ověřit, že `now` odpovídá nastavenému času. Pomocníka dát do souboru s předponou `tk05` (vzor: `support/tk05-fixtures.ts:16`, kde se už čte `timeZone`); `support/fixtures.ts` neměnit. |
| 2 | TC-05-70 (`tests/tk-05/browser-time-zone.spec.ts:37-40`) ověřuje jen pásmo prohlížeče; že server běží v UTC, jen předpokládá z `TZ: 'UTC'` v konfiguraci. | nízká až střední | opraveno: před krokem 2 GET na adresu hodin hlavního serveru a ověřit `timeZone` rovné `UTC` (stejně jako u TC-05-71). |
| 3 | TC-05-68 a 69 zapisují rezervace přes SQL (`insertOccupying`), aplikační je jen čtení a zobrazení. | nízká | vědomě neřešeno: odpovídá test casu, uložení v aplikaci kryjí TC-05-61 až 67 |
| 4 | TC-05-62 zkouší hranici 00:30 jen v zimní den bez přechodu. | nízká | vědomě neřešeno: časy kolem přechodu patří US-04, US-12, US-13 |
| 5 | Den v potvrzení se ověřuje jen číselně, ne dnem v týdnu. | nízká | vědomě neřešeno: AK den v týdnu nežádají |
| 6 | Konec rezervace se ověřuje jen v pražském čase, ne v UTC. | nízká | vědomě neřešeno: test case chce v UTC jen začátek |
| 7 | Lokátor detailu `dt:text-is("Termín") + dd` (`pages/tk05-term-views.ts:47`). | nízká | vědomě neřešeno: přijatelný, aplikace nemá test-id hodnoty |
| 8 | Čtení HTML regexem (`support/tk05-overview-html.ts:8`). | nízká | vědomě neřešeno: při chybě test padá, nezezelená |

Bez výhrad podle reviewera: TC-05-61 až 67 a 71.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 84dc38562d532777cf9737d6a59e4baff6e2664086be5c0eca1b6bae8ba9be27

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 18add51f04860e980560f0b3749c27811d363bf10d3a8a86eb3c99d3a3d8b35b
