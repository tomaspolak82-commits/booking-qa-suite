# TK-05 — výstup buildera

Opraveny pouze nálezy 1 a 2 označené „opravit“ v `docs/reviews/TK-05-ukladani-a-zobrazeni-casu-tests.md`.

## Změněné soubory

- `support/tk05-fixtures.ts`: hodiny obou serverů po každém `set` čtou přes GET skutečné `now` a ověřují nastavený okamžik s tolerancí pouze na dobu požadavků a zaokrouhlení 1 ms; společné čtení zpřístupňuje také pásmo serveru.
- `tests/tk-05/browser-time-zone.spec.ts`: používá ověřované hodiny a před klientskou rezervací ověřuje přes GET také pásmo hlavního serveru `UTC`.
- `tests/tk-05/clock-change-and-season-crossing.spec.ts`: importuje fixtury TK-05, aby každé nastavení hodin mělo zpětné ověření.
- `tests/tk-05/clock-change-keeps-bookings.spec.ts`: importuje fixtury TK-05, aby se ověřily hodiny před přechodem i po něm.
- `tests/tk-05/season-storage.spec.ts`: importuje fixtury TK-05 se zpětným ověřením nastaveného času.
- `docs/agents/out/TK-05-builder.md`: tento záznam změn a ověření.

TC-05-71 již importoval fixtury TK-05, takže ověření jeho hodin pokrývá změna pomocníka. Sdílené fixtury ani aplikační kód nebyly upraveny.

## Ověření

`npx.cmd tsc --noEmit -p .`: exit 0, bez chyb. Přípona `.cmd` obchází zakázané spouštění PowerShellového wrapperu `npx.ps1`, argumenty zůstaly stejné.

Tři po sobě jdoucí běhy `npm.cmd test -- --tag @TK-05`, každý exit 0:

1. ✔ 11/11 passed, 0 failed, 0 skipped, 0 missing; 30,2 s; `reports/runs/2026-12-13T07-59-44-019Z-_TK-05/record.json`.
2. ✔ 11/11 passed, 0 failed, 0 skipped, 0 missing; 30,6 s; `reports/runs/2026-12-13T08-00-27-642Z-_TK-05/record.json`.
3. ✔ 11/11 passed, 0 failed, 0 skipped, 0 missing; 31,0 s; `reports/runs/2026-12-13T08-01-12-094Z-_TK-05/record.json`.

`git diff --check`: exit 0, bez chyb whitespace.

## Chyby aplikace, otázky a prostředí

V těchto bězích nebyly zjištěny chyby aplikace. Žádné otevřené otázky.

První pokus uvnitř sandboxu skončil exit 1 se zprávou `BLOKOVÁNO`: PostgreSQL odmítl přihlášení Windows účtem kvůli nedostupným SSPI přihlašovacím údajům. Po schváleném spuštění mimo sandbox proběhly všechny tři výše uvedené běhy úspěšně; blokace je vyřešená.

Bez commitu a bez pushování.
