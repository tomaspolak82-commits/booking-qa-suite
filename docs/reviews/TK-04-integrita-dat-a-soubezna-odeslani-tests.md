# Review testů: TK-04 integrita dat a souběžná odeslání

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu f345af8 (TC-04-73 až 77 nové z a4d22cb). Před review prošly tři běhy 19/19 (`reports/runs/2026-12-13T07-37-47-002Z-_TK-04`, `…07-38-16-344Z…`, `…07-38-47-677Z…`).

Žádný nález není vysoký. Podle `critic.md` opraveny nálezy 1 a 2; ostatní vědomě neřešeny. Opravu testu udělal `test-builder` (jen `tests/tk-04/simultaneous-same-time.spec.ts`), sdílené soubory beze změny.

Tři běhy na opravené podobě (krok 3, oprava nálezu #3 z `docs/agents/out/final-review.md` v `tests/tk-04/simultaneous-same-time.spec.ts`) 19/19: `reports/runs/2026-12-13T14-27-54-520Z-_TK-04/record.json`, `reports/runs/2026-12-13T14-28-46-066Z-_TK-04/record.json`, `reports/runs/2026-12-13T14-29-30-240Z-_TK-04/record.json`.

Otisk vstupů: 626604cceddc124ecdf6cd3838b17e6743cd999ab2a2b336c4c6a18f2835e3d0

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-04-78 (AK10, vrstva kód) nemělo zapsaný výsledek čtení kódu. | střední | opraveno: kontrola kódu provedena a zapsána níže |
| 2 | TC-04-67 až 69 ověřují začátek uložené rezervace, ne konec; uložení se službou B a koncem ze služby A by prošlo. | nízká | opraveno: konec v databázi = začátek + délka služby vítězného požadavku, spočítaný v testu |
| 3 | Souběh pauzy na přesun jen mezi „u klienta“ a „u nás“, ne mezi dvěma rezervacemi u klientů. | nízká | vědomě neřešeno: mimo schválené test casy, případně nový test case |
| 4 | Úklid (`Tk04Race.finish`, `support/tk04-fixtures.ts:199-210`) čeká, až v celé DB nebude aktivní spojení `massage_runtime`. | nízká | vědomě neřešeno: sada běží s jedním workerem |
| 5 | TC-04-66 nekontroluje časy zrušených Z0 a Z1. | nízká | vědomě neřešeno: test case chce jen stav, časy píše test sám |
| F3 | `TC-04-68` nekontroloval `audit_log` a `TC-04-67`/`69` nekontrolovaly celkový přírůstek `booking.created` v `audit_log` (`final-review.md` #3). | nízká | opraveno (krok 3): `simultaneous-same-time.spec.ts` ověřuje celkový přírůstek `booking.created === 1` (a v `TC-04-68` i `bookingCreatedFor === 1`) |

Bez výhrad podle reviewera: TC-04-61 až 66, 70 až 77, 79, 80; TC-04-67 až 69 s nálezem 2 (opraven).

## TC-04-78: kontrola kódu (čtení, ne běh)

Provedla hlavní relace 2026-12-13 nad `app_src` na zafixovaném commitu.

1. `app_src/src/modules/bookings/api.ts:165-212`: celé odeslání po kontrole vstupu a ALTCHA běží uvnitř `withTransaction(async (tx) => …)`; každé čtení i zápis dostává `tx`. Odpověď `summary(saved)` se skládá jen z řádku, který vrátil `insertPending` (`repository.ts:125-131`, `.returning(columns)`). Splněno.
2. `app_src/src/db/transaction.ts:14-16` vrací přímo `getDb().transaction(...)`, `repository.ts:6-8` vrací přímo `inTransaction(work)`; za transakcí v `createBooking` žádný příkaz nenásleduje. Splněno. Stojí na obvyklém chování transakce Drizzle (potvrzení po návratu z funkce), kód knihovny se nečetl.
3. `app_src/src/app/actions.ts:58-62`: po návratu z `createBooking` akce jen čte `result.data` a volá `formatDateTime` (`format.ts:14-16`, jen `Intl.DateTimeFormat`, bez databáze). Telefon pro potvrzení je `customerPhone` z vráceného řádku, ne nové čtení. Splněno (TC uvádí, že telefon přišel se stránkou; v kódu jde z výsledku zápisu, ani jedno databázi znovu nečte).
4. `actions.ts:31-67`: `createBookingAction` nevolá `revalidatePath`, `redirect`, `cookies().set` ani `refresh`. Splněno. Že se stránka bez nich po akci znovu nevykreslí, stojí na dokumentaci Next.js (Server Actions).
5. `actions.ts:63-66`: výjimka po potvrzení by skončila jako `UNEXPECTED`; to je rizikové místo, které AK10 hlídá, a mezi potvrzením a `return` dnes žádné čtení není. Splněno.

Výsledek: po potvrzení uložení akce nic z databáze nečte. Ověřeno jen čtením kódu.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 1d5b00cf998c844f07b7134a2c94fc9897de612b22c404fbf36fa0939e2fc047

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Zachytávání požadavků zapnuté před načtením stránky (baded74) nemění, co TC-04-67 až 72, 79 a 80 ověřují; bez výhrad.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: f5baa323da37f066d5762f0d3134d1b50e969f87f2777d68c1273477fd5de2e0
