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
