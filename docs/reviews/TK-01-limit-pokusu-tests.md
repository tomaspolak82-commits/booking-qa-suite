# Review testů: TK-01 limit pokusů

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) 2026-12-13 nad podobou testů z commitu f345af8, společně s dávkou `TK-01-ochrana-prihlaseni` (jedno review, nálezy rozdělené podle dávek). TC-01-90 až 94 jsou nové (commit a4d22cb). Před review prošly tři běhy celé TK-01 27/27 (`reports/runs/2026-12-13T07-35-43-255Z-_TK-01`, `…07-36-30-628Z…`, `…07-37-06-095Z…`).

Žádný nález není vysoký. Podle `critic.md` opraveny tři nálezy z obou dávek dohromady (zde nález 8, v dávce ochrany přihlášení 4 a 6); ostatní vědomě neřešeny. Opravy udělal `test-builder`, sdílené page objecty beze změny.

Tři běhy celé TK-01 na opravené podobě 27/27: `reports/runs/2026-12-13T07-42-44-054Z-_TK-01`, `…07-43-17-787Z…`, `…07-43-53-374Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: 0563cc58a213635053584fd06728287492033c7e4b9a368a4e7c334972f25fbb

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-01-93, 94 (AK11, AK12): test počítá jen odpovědi `LOGIN_FAILED` / `LOGIN_LOCKED`, ne skutečné kontroly hesla; přehozené pořadí `verifyPassword` a `isLocked` (`auth/api.ts:40-44`) by prošlo. | střední | vědomě neřešeno: test case to uvádí jako známé omezení; návrh reviewera (počítat čtení tabulky `owner` v `pg_stat_user_tables`) je neověřený a statistiky se zapisují se zpožděním |
| 3 | TC-01-82: u pokusů 2–5 může `toBeVisible()` číst hlášku z prvního pokusu (`useActionState`, stejný text). | nízká | vědomě neřešeno: odpověď serveru (`LOGIN_FAILED`) se ověřuje u každého pokusu, šestý pokus kontroluje novou hlášku i zmizení staré |
| 5 | TC-01-82: kontrola cookie v úložišti prohlížeče je prázdná (`__Host-session` přes `http://127.0.0.1`). | nízká | vědomě neřešeno: skutečnou kontrolu dělá `sixth.sessionCookie()` z hlaviček odpovědi |
| 8 | `limit-window.spec.ts:80` používá literál `'1 minute'` místo `AGE_ABOUT_A_MINUTE`. | nízká | opraveno |
| — | `clientAddress` bere první položku `x-forwarded-for`; testy posílají vždy jednu adresu. | poznámka | vědomě neřešeno: AK víc nežádá |
| — | Zbylý cizí neúspěšný řádek v `login_attempts` (přerušený test jiné dávky) dá `BLOKOVÁNO`. | poznámka | záměr podle `docs/decisions.md` (2026-12-12, „TK-01, výchozí stav `login_attempts`“) |

Bez výhrad podle reviewera: TC-01-81, 83 až 92; TC-01-82 s nálezy 3 a 5, TC-01-93 a 94 s nálezem 1.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 753f2defc84047c1bc3e8675644568a9ec0c5a3f43fafb05be452e1ece47b665

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: f4a421c78ebab95cc7927c97752b67ed1534cea735c61a053c19a3a83e247297
