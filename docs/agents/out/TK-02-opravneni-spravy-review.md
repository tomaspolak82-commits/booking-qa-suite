# Review dávky TK-02-opravneni-spravy

Zkontrolované test casy: `docs/test-cases/TK-02-opravneni-spravy.md` (TC-02-61 až TC-02-80) proti `docs/user-stories/TK-02-opravneni-a-ochrana-formularu.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| — | Žádné nálezy | — | — | Všech 19 E2E/API test casů splňuje všech 6 bodů kontroly; `TC-02-71` (vrstva `kód`) je pokryto kontrolou brány `scripts/lib/owner-guard.mjs`. | — |

## Test casy s vrstvou „kód“ (bez Playwright testu)

- **TC-02-71** (`TK-02/AK5`): Kontrola v bráně (`scripts/gate.mjs:74-77`, `scripts/lib/owner-guard.mjs:357-385`, unit testy `scripts/lib/owner-guard.test.mjs:1-137`), že každá operace správy v `app_src/src/modules/*/api.ts` ověřuje přihlášení přes `requireOwner` z `@/modules/auth`.

## Test casy bez výhrad

- **TC-02-61** (`@TC-02-61`, `tests/tk-02/perm-owner-pages.spec.ts:14-34`)
- **TC-02-62** (`@TC-02-62`, `tests/tk-02/perm-owner-pages.spec.ts:38-66`)
- **TC-02-63** (`@TC-02-63`, `tests/tk-02/perm-confirm.spec.ts:13-33`)
- **TC-02-64** (`@TC-02-64`, `tests/tk-02/perm-confirm.spec.ts:37-62`)
- **TC-02-65** (`@TC-02-65`, `tests/tk-02/perm-invented-cookie.spec.ts:15-149`)
- **TC-02-66** (`@TC-02-66`, `tests/tk-02/perm-expired-session.spec.ts:15-168`)
- **TC-02-67** (`@TC-02-67`, `tests/tk-02/perm-after-logout.spec.ts:13-130`)
- **TC-02-68** (`@TC-02-68`, `tests/tk-02/perm-bookings.spec.ts:14-33`)
- **TC-02-69** (`@TC-02-69`, `tests/tk-02/perm-bookings.spec.ts:37-56`)
- **TC-02-70** (`@TC-02-70`, `tests/tk-02/perm-bookings.spec.ts:60-82`)
- **TC-02-72** (`@TC-02-72`, `tests/tk-02/perm-services-settings.spec.ts:13-36`)
- **TC-02-73** (`@TC-02-73`, `tests/tk-02/perm-services-settings.spec.ts:40-62`)
- **TC-02-74** (`@TC-02-74`, `tests/tk-02/perm-services-settings.spec.ts:66-80`)
- **TC-02-75** (`@TC-02-75`, `tests/tk-02/perm-manual-booking.spec.ts:12-34`)
- **TC-02-76** (`@TC-02-76`, `tests/tk-02/perm-audit-and-card-pages.spec.ts:19-52`)
- **TC-02-77** (`@TC-02-77`, `tests/tk-02/perm-audit-and-card-pages.spec.ts:56-102`)
- **TC-02-78** (`@TC-02-78`, `tests/tk-02/perm-card-file.spec.ts:12-33`)
- **TC-02-79** (`@TC-02-79`, `tests/tk-02/perm-client-privacy.spec.ts:34-74`)
- **TC-02-80** (`@TC-02-80`, `tests/tk-02/perm-client-privacy.spec.ts:78-169`)

## Co nebylo čteno nebo ověřeno

- Testy v `tests/` ani skripty `npm run check:owner-guard` / `npm run test:scripts` nebyly spuštěny (`npm test` je v režimu review zakázáno).
- Soubory `.env` a jejich varianty nebyly otevírány.
