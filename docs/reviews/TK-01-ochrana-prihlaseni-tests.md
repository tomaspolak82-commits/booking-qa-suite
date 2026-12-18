# Review testů: TK-01 ochrana přihlášení

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu f345af8, společně s dávkou `TK-01-limit-pokusu` (jedno review, nálezy rozdělené podle dávek). Před review prošly tři běhy celé TK-01 27/27 (`reports/runs/2026-12-13T07-35-43-255Z-_TK-01`, `…07-36-30-628Z…`, `…07-37-06-095Z…`).

Žádný nález není vysoký. Podle `critic.md` opraveny tři nálezy z obou dávek dohromady (zde 4 a 6, v dávce limitu nález 8); ostatní vědomě neřešeny. Opravy udělal `test-builder`, sdílené page objecty beze změny.

Tři běhy celé TK-01 na opravené podobě 27/27: `reports/runs/2026-12-13T07-42-44-054Z-_TK-01`, `…07-43-17-787Z…`, `…07-43-53-374Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 37bbd24ccc6fc8155c94359fd4952eea8873a0ca03ff86926a981b04e67469d5

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 2 | TC-01-73 (vrstva kód) nemělo zapsaný výsledek čtení kódu; změna v `main` příkazu by databázové testy neodhalily. | střední | opraveno: kontrola kódu provedena a zapsána níže |
| 4 | TC-01-64, 66, 68, 74: `toThrow('12')` / `toThrow('256')` hledá podřetězec, prošla by jakákoli chyba s tímto číslem. | nízká | opraveno: celé číslo (`\b12\b`, `\b256\b`) z konstant `data/tk01.ts` |
| 6 | TC-01-71: `expect(hash).toBe(tokenHashOf(value))` je tautologie (`hash` už je výsledek `tokenHashOf`). | nízká | opraveno: řádek smazán, skutečnou kontrolu dělá řádek před ním (řádek `sessions` s otiskem) |
| 7 | TC-01-61 nehlídá délku soli a otisku (sůl jen `> 0`). | nízká | vědomě neřešeno: TC ani AK délku nežádají |
| — | TC-01-69 vyžaduje `Expires`, které AK13 nejmenuje (štítek `kód`); přechod aplikace na `Max-Age` by test shodil. | poznámka | vědomě neřešeno: test case to tak schválil |
| K2-17 | `checkStored` (`support/tk01-scrypt.ts`) vracel `matches: true` i pro prázdný 0bajtový otisk; testy `TC-01-61`, `TC-01-62`, `TC-01-65`, `TC-01-67` nehlídaly plný tvar (`hashBytes > 0`, v `TC-01-62`/`65`/`67` také `algorithm`, `saltBytes > 0` a minima OWASP). | vysoká | opraveno (Gemini, opravy z kritiky 2): `checkStored` vrací `matches: false` při `hashBytes.length === 0`, `saltBytes.length === 0` nebo `algorithm !== 'scrypt'`; v `TC-01-61` a `TC-01-62` doplněno `hashBytes > 0` (v `TC-01-62` i `algorithm` a `saltBytes > 0`), v `TC-01-65` a `TC-01-67` plný tvar z `TC-01-61` včetně minim OWASP |

Bez výhrad podle reviewera: TC-01-61 až 63, 65, 67, 69 až 72, 74; TC-01-64, 66, 68 jen s nálezem 4 (opraven).

## TC-01-73: kontrola kódu (čtení, ne běh)

Provedla hlavní relace 2026-12-13 nad `app_src` na zafixovaném commitu.

1. `app_src/package.json:22`: `"owner:set-password": "node scripts/owner-set-password.mjs"`. Splněno.
2. Příkaz spouští `node scripts/owner-set-password.mjs`. Splněno.
3. `app_src/scripts/owner-set-password.mjs:103`: `main()` se zavolá, když `import.meta.url` odpovídá spouštěnému souboru. Splněno.
4. `main` (řádky 71–101): heslo načte skrytě, zavolá `passwordProblem` (při problému konec bez zápisu), po shodě opakovaného zadání zavolá `setOwnerPassword(pool, password)`. Splněno.
5. `setOwnerPassword` (řádky 34–54) volá `passwordProblem` jako první příkaz a při problému vyhodí chybu před `hashPassword` i před otevřením spojení. Splněno.
6. `passwordProblem` (řádky 17–22) počítá `[...password].length` (body Unicode) a odmítá `< MIN_LENGTH` (12) a `> MAX_LENGTH` (256). Splněno.

Výsledek: příkaz na serveru nastavuje heslo jen přes jádro, které hlídá délku; hranice zkoušejí TC-01-64 až 68 a 74 na tomto jádře. Ověřeno jen čtením kódu.

Po opravě z kritiky 2 (#17) tři po sobě jdoucí běhy celé TK-01, pokaždé **27/27 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-14T06-26-50-798Z-_TK-01/record.json`
- `reports/runs/2026-12-14T06-27-49-469Z-_TK-01/record.json`
- `reports/runs/2026-12-14T06-28-50-180Z-_TK-01/record.json`

Otisk vstupů: 61916ed7309f4579bf5f46c691fbba49feb47b041c038f5927a75616d498b8b0

## 2026-12-14: Smazání duplicitního testu TC-01-71

Test TC-01-71 je smazaný jako podmnožina TC-01-72 (Tomáš schválil, `docs/decisions.md` 2026-12-14); TC-01-72 nese i značku `@TC-01-71`. Nezávislé review `test-reviewer` (čistý kontext) porovnalo smazaný test z `git show HEAD` se zbylým a test casem:

| Nález | Závažnost | Jak naloženo |
|---|---|---|
| Ztratilo se ověření „otisk je jiný než hodnota cookie“ (`expect(hash).not.toBe(value)`) | nízká | doplněno do TC-01-72 pro obě přihlášení |

Tři běhy po opravě, 26/26:

- `reports/runs/2026-12-14T12-52-48-549Z-_TK-01/record.json`
- `reports/runs/2026-12-14T12-53-22-059Z-_TK-01/record.json`
- `reports/runs/2026-12-14T12-53-55-908Z-_TK-01/record.json`

Otisk vstupů: d113ca3dfea6e1ba69df4792a406bd88ce7522dc4d270b22cdce0ed6fcf1ed26

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 549c303e921a422e954b6b53621f49d3cf19aa989d6373038fc9d55296c6f004

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 0f45045f8fba828b319818228821976d1e03e798cdbaea85344187644536fced
