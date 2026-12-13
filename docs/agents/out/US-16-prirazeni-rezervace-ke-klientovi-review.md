# Review dávky US-16-prirazeni-rezervace-ke-klientovi

Zkontrolované test casy: `docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md` (TC-16-01 až TC-16-21) proti `docs/user-stories/US-16-prirazeni-rezervace-ke-klientovi.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | Neúplný úklid po klientském odeslání v `TC-16-09`: chybí úklid `booking_submissions` a `altcha_used_challenges` | střední | `tests/us-16/booking-keeps-own-data.spec.ts:21,27` (`support/bookings.ts:271-281`) | Test v `TC-16-09` odesílá klientskou rezervaci přes `BookingPage.submit()`, čímž zapisuje do `booking_submissions` a `altcha_used_challenges`; `testBookings.removeTracked()` ale maže jen `bookings` podle jména | Přidat do úklidu `TC-16-09` mazání vlastních záznamů z `booking_submissions` a `altcha_used_challenges` i při pádu testu |
| 2 | Chybějící příprava/kontrola rozvrhu, pravidel a hodin serveru před klientskou nabídkou v `TC-16-09` | nízká | `tests/us-16/booking-keeps-own-data.spec.ts:28-34` | Test volá `firstOpenDayFromDayAfterTomorrow()` a `booking.showOffer(...)` bez `testSettings.useRules()`, kontroly otevírací doby dne, `requireEmptyDays` a `serverClock` | Před `booking.open()` nastavit výchozí pravidla (`testSettings.useRules()`), ověřit otevření dne, prázdnost dne (`requireEmptyDays`) a `serverClock` |

## Test casy bez výhrad

- **TC-16-01** (`@TC-16-01`, `tests/us-16/offer-groups.spec.ts:28-61`)
- **TC-16-02** (`@TC-16-02`, `tests/us-16/offer-groups.spec.ts:65-93`)
- **TC-16-03** (`@TC-16-03`, `tests/us-16/confirm-with-client.spec.ts:16-63`)
- **TC-16-04** (`@TC-16-04`, `tests/us-16/confirm-with-client.spec.ts:67-103`)
- **TC-16-05** (`@TC-16-05`, `tests/us-16/confirm-with-client.spec.ts:107-158`)
- **TC-16-06** (`@TC-16-06`, `tests/us-16/confirm-all-or-nothing.spec.ts:13-55`)
- **TC-16-07** (`@TC-16-07`, `tests/us-16/confirm-repeated.spec.ts:15-65`)
- **TC-16-08** (`@TC-16-08`, `tests/us-16/confirm-repeated.spec.ts:113-141`)
- **TC-16-10** (`@TC-16-10`, `tests/us-16/booking-keeps-own-data.spec.ts:63-122`)
- **TC-16-11** (`@TC-16-11`, `tests/us-16/manual-booking-client.spec.ts:14-53`)
- **TC-16-12** (`@TC-16-12`, `tests/us-16/manual-booking-client.spec.ts:57-97`)
- **TC-16-13** (`@TC-16-13`, `tests/us-16/manual-booking-client.spec.ts:101-139`)
- **TC-16-14** (`@TC-16-14`, `tests/us-16/manual-booking-forged.spec.ts:17-64`)
- **TC-16-15** (`@TC-16-15`, `tests/us-16/assign-client.spec.ts:13-62`)
- **TC-16-16** (`@TC-16-16`, `tests/us-16/assign-client.spec.ts:66-103`)
- **TC-16-17** (`@TC-16-17`, `tests/us-16/assign-refused.spec.ts:44-73`)
- **TC-16-18** (`@TC-16-18`, `tests/us-16/assign-refused.spec.ts:77-108`)
- **TC-16-19** (`@TC-16-19`, `tests/us-16/assign-stale-and-race.spec.ts:15-60`)
- **TC-16-20** (`@TC-16-20`, `tests/us-16/assign-stale-and-race.spec.ts:64-104`)
- **TC-16-21** (`@TC-16-21`, `tests/us-16/manual-booking-client.spec.ts:143-180`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
