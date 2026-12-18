# Review testů: TK-06 úložiště auditu a technický log

Kontroloval Gemini (gemini-4-hydrogen-medium, Antigravity CLI, čistý kontext) 2026-12-13 nad podobou testů z commitu 4370721, společně s dávkou `TK-06-zapis-a-obsah-auditu`; výstup `docs/agents/out/TK-06-review.md`. Testy před review ještě neběžely.

Žádný nález není vysoký. Podle `critic.md` se opravuje nález 1 (builder: Codex podle `docs/agents/builder.md`).

Reviewer upozorňuje, že TC-06-87 padá podle kódu na polích `level` a `dbCode`, která aplikace zapisuje do technického logu navíc oproti AK23 (`app_src/src/shared/log.ts:16`); test zůstává, jak je, ověří běh.

Oprava (Codex): TC-06-82 dostal měřené kroky (`test.step`); `test.setTimeout`, o který test case žádal, odstraněn, protože ho kontrola testů sady zakazuje a naměřená doba je 0,8 až 1,1 s (test case upraven). Codex navíc našel a opravil chybu testu v TC-06-65 a 66 (řazení záznamů auditu podle `id` jako textu; nový `support/tk06-audit-order.ts`, sdílený `support/tk06-audit.ts` beze změny). Claude zkontroloval rozdíl a `tsc`. Záznam: `docs/agents/out/TK-06-builder.md`.

Tři běhy na opravené podobě 18/19, jediný pád TC-06-87 na řádku 78 = BUG-003 (`docs/bugs/BUG-003-technical-log-has-extra-fields.md`): `reports/runs/2026-12-13T08-44-17-365Z-_TK-06`, `…08-45-00-937Z…`, `…08-45-43-546Z…`. Reviewer opravenou podobu znovu nekontroluje.

Kontroly kódu (Codex podle `docs/agents/reviewer.md` bod 6, `docs/agents/out/TK-06-code-checks.md`): TC-06-83 splněno, TC-06-85 splněno (v kódu, počet řádků neměřen), TC-06-86 nesplněno: technický log má navíc pole `level` a `dbCode` (týž rozdíl jako BUG-003; ochrana zprávy chyby je zachovaná).

Otisk vstupů: ee7fbe789c524a0a511a3fa888cd5e6573ceccb116e76e940942b6ce2d745612

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-06-82 (`tests/tk-06/audit-storage.spec.ts:49-112`) zakládá vedlejší databázi a pouští dvě vlny migrací, ale nemá `test.setTimeout(...)`, ačkoli ho test case výslovně žádá (`docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md:159`); výchozí limit je 30 s. | střední | opraveno jinak: změřit dobu `resetUpTo` + `migrateRest` + `drop` v běhu a nastavit `test.setTimeout(...)` s rezervou (aspoň dvojnásobek naměřené doby); naměřenou dobu zapsat do výstupu buildera |

Bez výhrad podle reviewera: TC-06-81, 84, 87. Vrstva kód (bez testu): TC-06-83, 85, 86.

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: b0e88e1018801541b72b3b82df12529f76c9fdbef486a017360f97b9b48f5db5
