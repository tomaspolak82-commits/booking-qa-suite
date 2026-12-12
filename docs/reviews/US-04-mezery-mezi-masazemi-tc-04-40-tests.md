# Review testu TC-04-40 (commit 1c297d3)

Kontrolor: subagent `test-reviewer` (Sonnet, čistý kontext), 2026-12-12. Soubor uložila hlavní relace, protože kontrolor nemá nástroj pro zápis. Text kontrolora je zkrácený, nálezy beze změny.

Kontrolor prošel `tests/us-04/block-with-studio-pause.spec.ts`, TC-04-40 (`docs/test-cases/US-04-mezery-mezi-masazemi.md:378-393`), US-04/AK7, `pages/booking-gaps.ts`, `pages/booking-offer.ts`, `pages/booking-page.ts:235-264`, `support/` (gaps, blocks, bookings, clients, replay, fixtures), `data/gap-times.ts`, `data/booking-data.ts` a `app_src/src/modules/bookings/domain/availability.ts:111-126`. Testy nespouštěl; tři běhy pustila hlavní relace (`reports/runs/2026-12-12T19-00-30-437Z-_TC-04-40`, `…19-00-45-079Z…`, `…19-00-59-917Z…`, všechny 1/1 prošly).

## Výsledek

Žádný nález vysoké ani střední závažnosti. Test pokrývá všechny kroky, očekávané výsledky i důkazy TC-04-40 a spadl by, kdyby aplikace kolem blokace počítala pauzu u nás.

| Část TC-04-40 | Kde v testu | Ověření |
|---|---|---|
| Den D, seznam časů přesně | spec:34-35 | `toEqual` na 09:00–11:00 a 13:00–16:00 |
| Klient A, 11:00 | spec:40-42, `booking-gaps.ts:82-94` | právě 1 řádek: `pending`, `studio`, den D, 11:00–12:00 |
| Klient B, 13:00 po novém načtení | spec:45-48 | totéž pro 13:00–14:00 |
| Den D2, seznam přesně | spec:51-54 | `toEqual` na 09:00–10:30 a 13:30–16:00 |
| Podvržené 11:00 v D2 | spec:57-60, `booking-gaps.ts:74-78` | žádný řádek klienta C, alert s celým textem (`toHaveText`), odpověď se `"status":"error"` a `"code":"SLOT_TAKEN"`, bez potvrzení |
| Tabulka `blocks` | spec:63 | jediná blokace dne D 12:00–13:00 |
| Pauza u nás je opravdu 15 | spec:31 | čte se z databáze |

Očekávané seznamy jsou z pravidel (`gridRange`), ne z aplikace. Čekání je na stav (nový dokument, odpověď tohoto odeslání), ne na čas. Lokátory jen v `pages/`, data jen vlastní a uklizená fixtures.

## Nálezy (všechny nízké, nad rámec test casu)

1. Podvržení v D2 jen pro 11:00 (pauza před rezervací u nás); strana za ní (13:00) jen v seznamu nabídky. Nabídka i odeslání jdou přes stejnou funkci (`availability.ts:111-126`). Návrh: podvržené 13:00, vyžaduje změnu test casu.
2. `expectSaved` (`pages/booking-gaps.ts:83`) ověřuje potvrzení jen viditelností, bez obsahu; obsah kryje US-05.
3. Značky odpovědi se hledají jako samostatné podřetězce (`booking-gaps.ts:76`); falešný průchod vylučuje přesný text alertu.
4. Řádek 63 ověřuje data, která test sám vložil; test case ho výslovně žádá. Řádky 36, 37, 53, 54 jsou vůči `toEqual` nadbytečné.
5. Seznamy počítají s 60minutovou službou a dnem 09:00–17:00, test to nestvrzuje; změna by se projevila viditelným pádem.
6. Sousední rezervace v D2 se po odmítnutém odeslání znovu nečte; test case to nežádá.

## Poznámka hlavní relace

Kontrolor uvedl mezeru „žádný test nespojuje blokaci, `client_home` a nenulovou pauzu na přesun (30)“. Neplatí: TC-04-13 a TC-04-14 mají pauzu na přesun 30 a klienta „U vás doma“ (`tests/us-04/block-without-pause.spec.ts:20`, `:48`; předpoklady TC-04-13 v `docs/test-cases/US-04-mezery-mezi-masazemi.md`).

Rozhodnutí: nálezy 1 až 6 se vědomě neřeší (nízké, nad rámec schváleného test casu).
