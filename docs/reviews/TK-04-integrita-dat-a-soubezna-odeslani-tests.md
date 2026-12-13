# Review testů: TK-04 integrita dat a souběžná odeslání

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu f345af8 (TC-04-73 až 77 nové z a4d22cb). Před review prošly tři běhy 19/19 (`reports/runs/2026-12-13T07-37-47-002Z-_TK-04`, `…07-38-16-344Z…`, `…07-38-47-677Z…`).

Žádný nález není vysoký. Podle `critic.md` opraveny nálezy 1 a 2; ostatní vědomě neřešeny. Opravu testu udělal `test-builder` (jen `tests/tk-04/simultaneous-same-time.spec.ts`), sdílené soubory beze změny.

Tři běhy na opravené podobě 19/19: `reports/runs/2026-12-13T07-44-28-573Z-_TK-04`, `…07-44-57-914Z…`, `…07-45-28-203Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: eb11f4336b02dbf9c4a5fb91b67a6a6656e73e0e0521742185ba2fe82916ebf8

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-04-78 (AK10, vrstva kód) nemělo zapsaný výsledek čtení kódu. | střední | opraveno: kontrola kódu provedena a zapsána níže |
| 2 | TC-04-67 až 69 ověřují začátek uložené rezervace, ne konec; uložení se službou B a koncem ze služby A by prošlo. | nízká | opraveno: konec v databázi = začátek + délka služby vítězného požadavku, spočítaný v testu |
| 3 | Souběh pauzy na přesun jen mezi „u klienta“ a „u nás“, ne mezi dvěma rezervacemi u klientů. | nízká | vědomě neřešeno: mimo schválené test casy, případně nový test case |
| 4 | Úklid (`Tk04Race.finish`, `support/tk04-fixtures.ts:199-210`) čeká, až v celé DB nebude aktivní spojení `massage_runtime`. | nízká | vědomě neřešeno: sada běží s jedním workerem |
| 5 | TC-04-66 nekontroluje časy zrušených Z0 a Z1. | nízká | vědomě neřešeno: test case chce jen stav, časy píše test sám |

Bez výhrad podle reviewera: TC-04-61 až 66, 70 až 77, 79, 80; TC-04-67 až 69 s nálezem 2 (opraven).

## TC-04-78: kontrola kódu (čtení, ne běh)

Provedla hlavní relace 2026-12-13 nad `app_src` na zafixovaném commitu.

1. `app_src/src/modules/bookings/api.ts:165-212`: celé odeslání po kontrole vstupu a ALTCHA běží uvnitř `withTransaction(async (tx) => …)`; každé čtení i zápis dostává `tx`. Odpověď `summary(saved)` se skládá jen z řádku, který vrátil `insertPending` (`repository.ts:125-131`, `.returning(columns)`). Splněno.
2. `app_src/src/db/transaction.ts:14-16` vrací přímo `getDb().transaction(...)`, `repository.ts:6-8` vrací přímo `inTransaction(work)`; za transakcí v `createBooking` žádný příkaz nenásleduje. Splněno. Stojí na obvyklém chování transakce Drizzle (potvrzení po návratu z funkce), kód knihovny se nečetl.
3. `app_src/src/app/actions.ts:58-62`: po návratu z `createBooking` akce jen čte `result.data` a volá `formatDateTime` (`format.ts:14-16`, jen `Intl.DateTimeFormat`, bez databáze). Telefon pro potvrzení je `customerPhone` z vráceného řádku, ne nové čtení. Splněno (TC uvádí, že telefon přišel se stránkou; v kódu jde z výsledku zápisu, ani jedno databázi znovu nečte).
4. `actions.ts:31-67`: `createBookingAction` nevolá `revalidatePath`, `redirect`, `cookies().set` ani `refresh`. Splněno. Že se stránka bez nich po akci znovu nevykreslí, stojí na dokumentaci Next.js (Server Actions).
5. `actions.ts:63-66`: výjimka po potvrzení by skončila jako `UNEXPECTED`; to je rizikové místo, které AK10 hlídá, a mezi potvrzením a `return` dnes žádné čtení není. Splněno.

Výsledek: po potvrzení uložení akce nic z databáze nečte. Ověřeno jen čtením kódu.
