# Review testů: TK-06 úložiště auditu a technický log

Kontroloval Gemini (gemini-4-hydrogen-medium, Antigravity CLI, čistý kontext) 2026-12-13 nad podobou testů z commitu 4370721, společně s dávkou `TK-06-zapis-a-obsah-auditu`; výstup `docs/agents/out/TK-06-review.md`. Testy před review ještě neběžely.

Žádný nález není vysoký. Podle `critic.md` se opravuje nález 1 (builder: Codex podle `docs/agents/builder.md`).

Reviewer upozorňuje, že TC-06-87 padá podle kódu na polích `level` a `dbCode`, která aplikace zapisuje do technického logu navíc oproti AK23 (`app_src/src/shared/log.ts:16`); test zůstává, jak je, ověří běh.

BĚHY_PO_OPRAVĚ (doplní Claude)

Otisk vstupů: (doplní Claude po opravě)

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-06-82 (`tests/tk-06/audit-storage.spec.ts:49-112`) zakládá vedlejší databázi a pouští dvě vlny migrací, ale nemá `test.setTimeout(...)`, ačkoli ho test case výslovně žádá (`docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md:159`); výchozí limit je 30 s. | střední | opravit: změřit dobu `resetUpTo` + `migrateRest` + `drop` v běhu a nastavit `test.setTimeout(...)` s rezervou (aspoň dvojnásobek naměřené doby); naměřenou dobu zapsat do výstupu buildera |

Bez výhrad podle reviewera: TC-06-81, 84, 87. Vrstva kód (bez testu): TC-06-83, 85, 86.
