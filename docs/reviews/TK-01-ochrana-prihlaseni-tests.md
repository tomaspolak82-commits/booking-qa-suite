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
