# Review dávky TK-06

Zkontrolované test casy: `docs/test-cases/TK-06-zapis-a-obsah-auditu.md` (TC-06-61 až TC-06-75) a `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (TC-06-81 až TC-06-87) proti `docs/user-stories/TK-06-auditni-a-technicky-log.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | `TC-06-82` nenastavuje delší časový limit (`test.setTimeout`), přestože zakládá vedlejší databázi a spouští dvě vlny migrací; výchozí limit sady je 30 s (`playwright.config.ts:68`) | střední | `tests/tk-06/audit-storage.spec.ts:49-112` | Test case `TK-06-uloziste-auditu-a-technicky-log.md:159` výslovně požaduje změřit dobu `reset` + `migrate` a nastavit `test.setTimeout(...)`; v testu chybí | Změřit dobu běhu `resetUpTo` + `migrateRest` + `drop` při spuštění sady a přidat `test.setTimeout(...)` s rezervou |
| 2 | `TC-06-66` neověřuje `actor: 'owner'` u záznamů `booking.client_assigned` (u `booking.confirmed` ho ověřuje) | nízká | `tests/tk-06/booking-audit-personal-data.spec.ts:161-166` | Řádek 157 kontroluje `{ action: 'booking.confirmed', actor: 'owner' }`, řádky 162–166 u `ofConfirmed` kontrolují jen `action`, `before` a `after` | Doplnit `expect(ofConfirmed.map((entry) => entry.actor)).toEqual(['owner', 'owner'])` |

## Test casy s vrstvou „kód“ (bez Playwright testu)

- **TC-06-83** (`TK-06/AK18`): Každá akce, kterou aplikace zapisuje do auditu, má český text pro výpis.
- **TC-06-85** (`TK-06/AK21`): První stránka výpisu auditu čte z databáze nejvýš 51 řádků.
- **TC-06-86** (`TK-06/AK22`): Chyba s nastraženým jménem, telefonem, heslem, tokenem a adresou databáze nezanechá v technickém logu nic z toho.

## Test casy bez výhrad

- **TC-06-61** (`@TC-06-61`, `tests/tk-06/client-booking-audit.spec.ts:15-55`)
- **TC-06-62** (`@TC-06-62`, `tests/tk-06/client-booking-audit.spec.ts:60-98`)
- **TC-06-63** (`@TC-06-63`, `tests/tk-06/client-booking-audit.spec.ts:102-136`)
- **TC-06-64** (`@TC-06-64`, `tests/tk-06/service-audit.spec.ts:15-39`)
- **TC-06-65** (`@TC-06-65`, `tests/tk-06/booking-audit-personal-data.spec.ts:18-87`)
- **TC-06-67** (`@TC-06-67`, `tests/tk-06/service-audit.spec.ts:43-71`)
- **TC-06-68** (`@TC-06-68`, `tests/tk-06/service-audit.spec.ts:75-106`)
- **TC-06-69** (`@TC-06-69`, `tests/tk-06/service-audit.spec.ts:110-144`)
- **TC-06-70** (`@TC-06-70`, `tests/tk-06/settings-audit.spec.ts:17-44`)
- **TC-06-71** (`@TC-06-71`, `tests/tk-06/settings-audit.spec.ts:49-75`)
- **TC-06-72** (`@TC-06-72`, `tests/tk-06/settings-audit.spec.ts:79-105`)
- **TC-06-73** (`@TC-06-73`, `tests/tk-06/settings-audit.spec.ts:109-155`)
- **TC-06-74** (`@TC-06-74`, `tests/tk-06/service-audit.spec.ts:148-187`)
- **TC-06-75** (`@TC-06-75`, `tests/tk-06/settings-audit.spec.ts:159-209`)
- **TC-06-81** (`@TC-06-81`, `tests/tk-06/audit-storage.spec.ts:15-45`)
- **TC-06-84** (`@TC-06-84`, `tests/tk-06/audit-storage.spec.ts:117-129`)
- **TC-06-87** (`@TC-06-87`, `tests/tk-06/technical-log.spec.ts:25-80`) — test záměrně kontroluje jen povolená pole `['event', 'id', 'operation']` podle AK23 / spec L-2 a padá na polích `level` a `dbCode`, která aplikace zapisuje navíc (`app_src/src/shared/log.ts:16`).

## Co nebylo čteno nebo ověřeno

- Testy nebyly spouštěny (`npm test` je v režimu review zakázáno), takže reálná doba běhu `TC-06-82` ani chování proti běžící databázi a serveru nebyly ověřeny.
- Soubory `.env` a jejich varianty nebyly otevírány.
- Test casy s vrstvou `kód` (`TC-06-83`, `TC-06-85`, `TC-06-86`) nebyly ověřovány jako samostatné skripty (kontrolu kódu provádí Claude).
