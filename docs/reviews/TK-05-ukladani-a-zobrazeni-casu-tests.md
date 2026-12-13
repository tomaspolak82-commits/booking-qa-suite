# Review testů: TK-05 ukládání a zobrazení času

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu f345af8. Před review prošly tři běhy 11/11 (`reports/runs/2026-12-13T07-39-27-326Z-_TK-05`, `…07-40-04-981Z…`, `…07-40-45-054Z…`).

Žádný nález není vysoký. Podle `critic.md` se opravují nálezy 1 a 2 (builder: Codex podle `docs/agents/builder.md`), ostatní vědomě neřešeny.

BĚHY_PO_OPRAVĚ (doplní Claude)

Otisk vstupů: (doplní Claude po opravě)

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Nastavení hodin serveru se nikde nečte zpět: `ServerClock.set` (`support/fixtures.ts:41-52`) kontroluje jen HTTP ok. U TC-05-68 a 69 (`tests/tk-05/clock-change-keeps-bookings.spec.ts:52,57,104,109`) by krok „po přechodu“ běžel na skutečných hodinách, kdyby se hodiny neposunuly, a test by zezelenal. | střední | opravit: po každém nastavení hodin v testech TK-05 udělat GET na adresu hodin (endpoint vrací `now`, `scripts/app-clock/preload.mjs:84`) a ověřit, že `now` odpovídá nastavenému času. Pomocníka dát do souboru s předponou `tk05` (vzor: `support/tk05-fixtures.ts:16`, kde se už čte `timeZone`); `support/fixtures.ts` neměnit. |
| 2 | TC-05-70 (`tests/tk-05/browser-time-zone.spec.ts:37-40`) ověřuje jen pásmo prohlížeče; že server běží v UTC, jen předpokládá z `TZ: 'UTC'` v konfiguraci. | nízká až střední | opravit: před krokem 2 GET na adresu hodin hlavního serveru a ověřit `timeZone` rovné `UTC` (stejně jako u TC-05-71). |
| 3 | TC-05-68 a 69 zapisují rezervace přes SQL (`insertOccupying`), aplikační je jen čtení a zobrazení. | nízká | vědomě neřešeno: odpovídá test casu, uložení v aplikaci kryjí TC-05-61 až 67 |
| 4 | TC-05-62 zkouší hranici 00:30 jen v zimní den bez přechodu. | nízká | vědomě neřešeno: časy kolem přechodu patří US-04, US-12, US-13 |
| 5 | Den v potvrzení se ověřuje jen číselně, ne dnem v týdnu. | nízká | vědomě neřešeno: AK den v týdnu nežádají |
| 6 | Konec rezervace se ověřuje jen v pražském čase, ne v UTC. | nízká | vědomě neřešeno: test case chce v UTC jen začátek |
| 7 | Lokátor detailu `dt:text-is("Termín") + dd` (`pages/tk05-term-views.ts:47`). | nízká | vědomě neřešeno: přijatelný, aplikace nemá test-id hodnoty |
| 8 | Čtení HTML regexem (`support/tk05-overview-html.ts:8`). | nízká | vědomě neřešeno: při chybě test padá, nezezelená |

Bez výhrad podle reviewera: TC-05-61 až 67 a 71.
