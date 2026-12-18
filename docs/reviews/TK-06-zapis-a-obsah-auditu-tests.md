# Review testů: TK-06 zápis a obsah auditu

Kontroloval Gemini (gemini-4-hydrogen-medium, Antigravity CLI, čistý kontext) 2026-12-13 nad podobou testů z commitu 4370721, společně s dávkou `TK-06-uloziste-auditu-a-technicky-log`; výstup `docs/agents/out/TK-06-review.md`. Testy před review ještě neběžely.

Žádný nález není vysoký. Podle `critic.md` se opravuje nález 2 (builder: Codex podle `docs/agents/builder.md`).

Oprava (Codex): TC-06-66 ověřuje `actor: 'owner'` u obou přiřazení. Codex navíc našel a opravil chybu testu v TC-06-65 a 66: záznamy auditu se řadily podle `id` jako textu (nový `support/tk06-audit-order.ts`, sdílený `support/tk06-audit.ts` beze změny). Claude zkontroloval rozdíl a `tsc`. Záznam: `docs/agents/out/TK-06-builder.md`.

Tři běhy celé TK-06 na opravené podobě, testy této dávky všechny zelené (jediný pád sady TK-06 je TC-06-87 z druhé dávky, BUG-003): `reports/runs/2026-12-13T08-44-17-365Z-_TK-06`, `…08-45-00-937Z…`, `…08-45-43-546Z…`. Reviewer opravenou podobu znovu nekontroluje.

Otisk vstupů: ae3fe28db608981d2ab040e2a92913f4d436bf58ab9c4d5d67233c001eec2f36

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 2 | TC-06-66 (`tests/tk-06/booking-audit-personal-data.spec.ts:161-166`) u záznamů `booking.client_assigned` neověřuje `actor: 'owner'` (u `booking.confirmed` na řádku 157 ano). | nízká | opraveno: doplnit ověření, že oba záznamy mají `actor` rovné `'owner'` |

Bez výhrad podle reviewera: TC-06-61 až 65, 67 až 75.

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 689788f417719bdd4ea355fb47242c48824e53e03c54f8425444fd74821f9959

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: be8964d5fef4cb253372a846a020eacb944de29673f393bd8883e2f9bb396dcc
