# TK-06 — výstup buildera

Opraven nález 2 z `TK-06-zapis-a-obsah-auditu-tests.md` a nález 1 z `TK-06-uloziste-auditu-a-technicky-log-tests.md`.

## Změněné soubory

- `tests/tk-06/booking-audit-personal-data.spec.ts`: TC-06-66 ověřuje `actor: 'owner'` u obou přiřazení a TC-06-65 i 66 čtou záznamy v číselném pořadí ID kvůli chybě řazení zjištěné měřicím během.
- `tests/tk-06/audit-storage.spec.ts`: TC-06-82 měří `resetUpTo`, `migrateRest` a `drop` pomocí kroků zaznamenaných reportérem; na následný pokyn Tomáše byl odstraněn explicitní limit 60 000 ms i jeho komentář, platí výchozích 30 000 ms.
- `support/tk06-audit-order.ts`: nový pomocník řadí auditní záznamy přes `BigInt(id)`, aby pořadí zůstalo správné i na hranici počtu číslic; sdílený `support/tk06-audit.ts` používá textový alias `id` v `ORDER BY` a nesmí se měnit.
- `docs/agents/out/TK-06-builder.md`: tento záznam změn, měření a výsledků.

Sdílené soubory ani aplikace nebyly změněny. Bez commitu a bez pushování.

## Ověření a měření

`npx.cmd tsc --noEmit -p .`: exit 0, bez chyb, také po poslední změně kódu. `.cmd` používá stejné argumenty bez PowerShellového wrapperu blokovaného execution policy.

Měřicí běh: `reports/runs/2026-12-13T08-16-44-480Z-_TK-06/record.json`, 17/19 passed, exit 1. TC-06-82 prošel; TC-06-66 odhalil chybu pořadí čtených záznamů a TC-06-87 odchylku aplikace popsanou níže. Po opravě řazení začaly tři běhy znovu od prvního.

Doby kroků TC-06-82 v milisekundách jsou přímo v odpovídajících `results.json`:

| Běh | resetUpTo | migrateRest | drop | Součet |
|---|---:|---:|---:|---:|
| Měřicí | 279 | 338 | 275 | 892 |
| Finální 1 | 237 | 333 | 273 | 843 |
| Finální 2 | 242 | 324 | 269 | 835 |
| Finální 3 | 302 | 324 | 272 | 898 |

V těchto původních bězích byl nastaven limit 60 000 ms; následně byl na pokyn Tomáše odstraněn, viz aktuální ověření níže.

Původní tři po sobě jdoucí běhy před odstraněním timeoutu, `npm.cmd test -- --tag @TK-06`, každý exit 1:

1. `x 18/19 passed, 1 failed, 0 skipped, 0 missing`; 28,6 s; `reports/runs/2026-12-13T08-18-47-226Z-_TK-06/record.json`.
2. `x 18/19 passed, 1 failed, 0 skipped, 0 missing`; 27,2 s; `reports/runs/2026-12-13T08-19-27-864Z-_TK-06/record.json`.
3. `x 18/19 passed, 1 failed, 0 skipped, 0 missing`; 28,7 s; `reports/runs/2026-12-13T08-20-06-775Z-_TK-06/record.json`.

Všechny tři záznamy mají shodný `inputsHash`: `cd374af35b69519edfee7b84c977f64e88ee3fbf578ea8ae04faf9ab3728211d`. Nešlo o úspěšné běhy, proto řádky nejsou označeny symbolem ✔.

`git diff --check`: exit 0, bez chyb whitespace.

## Chyba aplikace: TC-06-87 / AK23

- Krok: platná rezervace odeslaná při prokázaném selhání zápisu auditu; následně načtení nových řádků technického logu.
- Očekávání podle AK23: jediný záznam chyby s poli `event`, `operation`, `id`.
- Skutečnost ve všech třech finálních bězích: jediný záznam má navíc `level: 'error'` a `dbCode: 'P0001'`. Předchozí kontroly odpovědi `UNEXPECTED`, neuložení rezervace i auditu a nepřítomnosti osobních hodnot v logu prošly. Selhává až seznam povolených polí.
- Potvrzeno také v `app_src/src/shared/log.ts:16`, který tato pole zapisuje. Test i očekávání zůstaly beze změny podle review a test casu.

Trace všech tří selhání:

- `test-results/2026-12-13T08-18-47-226Z-_TK-06/tk-06-technical-log-an-une-f91bd-ith-only-the-allowed-fields-chromium/trace.zip`
- `test-results/2026-12-13T08-19-27-864Z-_TK-06/tk-06-technical-log-an-une-f91bd-ith-only-the-allowed-fields-chromium/trace.zip`
- `test-results/2026-12-13T08-20-06-775Z-_TK-06/tk-06-technical-log-an-une-f91bd-ith-only-the-allowed-fields-chromium/trace.zip`

## Vyřešený rozpor pravidel

Review úložiště auditu původně žádalo `test.setTimeout(...)`, který lint zakazuje. Na výslovný pokyn Tomáše byl řádek i komentář odstraněn a všechny tři `test.step` ponechány. Opakované spuštění `lintSource` nad `tests/tk-06/audit-storage.spec.ts` nyní vrací `[]`, bez nálezů. Lintovací skript ani konfigurace nebyly změněny; plná brána nebyla spuštěna.

## Aktuální ověření po odstranění timeoutu — 2026-12-13

V tomto pokračování změněny pouze `tests/tk-06/audit-storage.spec.ts` (odstranění dvou řádků) a tento výstup. Do `docs/bugs` nebylo zapisováno; selhání technického logu odpovídá již existujícímu BUG-003.

`npx.cmd tsc --noEmit -p .`: exit 0, bez chyb. `lintSource` upraveného testového souboru: prázdný seznam nálezů. `git diff --check`: exit 0.

Tři po sobě jdoucí běhy `npm.cmd test -- --tag @TK-06`, každý exit 1:

1. `x 18/19 passed, 1 failed, 0 skipped, 0 missing`; 29,0 s; `reports/runs/2026-12-13T08-44-17-365Z-_TK-06/record.json`.
2. `x 18/19 passed, 1 failed, 0 skipped, 0 missing`; 28,5 s; `reports/runs/2026-12-13T08-45-00-937Z-_TK-06/record.json`.
3. `x 18/19 passed, 1 failed, 0 skipped, 0 missing`; 28,6 s; `reports/runs/2026-12-13T08-45-43-546Z-_TK-06/record.json`.

Všechny tři nové záznamy mají shodný `inputsHash`: `a6336e7788d3f3761aadab0fa52f134970bb75dc92128916e09fd00a59aba943`.

TC-06-82 prošel ve všech třech bězích s limitem 30 000 ms potvrzeným v `results.json`; celé testy trvaly 1 011 / 1 074 / 857 ms. Součty kroků `resetUpTo` + `migrateRest` + `drop` byly 869 / 1 048 / 832 ms.

Jediné selhání ve všech bězích: TC-06-87 na `tests/tk-06/technical-log.spec.ts:78`, očekávána pole `event`, `id`, `operation`, skutečnost navíc `dbCode`, `level` (BUG-003). Celý soubor zůstal nezměněný: SHA-256 před i po úpravě a bězích je `4CCE0F40F272B055BC34D42775B33089746384863650D2C9A8BE84C7364F2647`. Na řádku 78 nadále stojí:

```ts
    expect(Object.keys(record).sort()).toEqual([...ALLOWED_LOG_FIELDS]);
```

Trace aktuálních selhání:

- `test-results/2026-12-13T08-44-17-365Z-_TK-06/tk-06-technical-log-an-une-f91bd-ith-only-the-allowed-fields-chromium/trace.zip`
- `test-results/2026-12-13T08-45-00-937Z-_TK-06/tk-06-technical-log-an-une-f91bd-ith-only-the-allowed-fields-chromium/trace.zip`
- `test-results/2026-12-13T08-45-43-546Z-_TK-06/tk-06-technical-log-an-une-f91bd-ith-only-the-allowed-fields-chromium/trace.zip`

## Blokace prostředí

Žádný běh neskončil exit 3. Testy byly spuštěny se schváleným přístupem mimo sandbox kvůli Windows přihlášení k PostgreSQL. TC-06-83, 85 a 86 zůstávají vrstvou `kód`, nejsou součástí 19 běhových testů.
