# Review dávky US-17-poznamky-a-smazani-klienta

Zkontrolované test casy: `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (TC-17-51 až TC-17-71) proti `docs/user-stories/US-17-karta-klienta-a-poznamky.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | V `TC-17-68` (konec „smazání dřív“) se u přidání poznámky neověřuje hláška v UI, pouze kód odpovědi serverové akce | nízká | `tests/us-17/delete-client-race.spec.ts:329-330,357` | Po smazání karty už druhé okno nemá formulář, kam by se hláška vykreslila; test kontroluje `note1.answer.state()` === `{ status: 'error', code: 'CLIENT_NOT_FOUND' }` | Ponechat s odkazem na report, případně ověřit v prohlížeči chování aplikace po smazání karty |
| 2 | V `TC-17-65` až `TC-17-67` se nepřítomnost `UNEXPECTED` hlášky v UI kontroluje jen na okně rezervace/zápisu, na okně karty se kontroluje odpověď serverové akce | nízká | `tests/us-17/delete-client-race.spec.ts:84,112,163,191,257,287` | `expect(detail.alertWith(unexpected)).toHaveCount(0)` kontroluje jen `detailPage`/`manualPage`; na kartě se v `else` větvi kontroluje `deletion.answer.state()` === `{ status: 'error', code: 'CLIENT_HAS_BOOKINGS' }` | Volitelně doplnit i `await expect(card.deleteAlert).not.toHaveText(clientTexts.errors.unexpected)` |

## Test casy bez výhrad

- **TC-17-51** (`@TC-17-51`, `tests/us-17/notes.spec.ts:15-33`)
- **TC-17-52** (`@TC-17-52`, `tests/us-17/notes.spec.ts:37-55`)
- **TC-17-53** (`@TC-17-53`, `tests/us-17/notes.spec.ts:59-97`)
- **TC-17-54** (`@TC-17-54`, `tests/us-17/notes.spec.ts:101-123`)
- **TC-17-55** (`@TC-17-55`, `tests/us-17/notes.spec.ts:127-165`)
- **TC-17-56** (`@TC-17-56`, `tests/us-17/notes.spec.ts:169-194`)
- **TC-17-57** (`@TC-17-57`, `tests/us-17/notes.spec.ts:198-229`)
- **TC-17-58** (`@TC-17-58`, `tests/us-17/notes.spec.ts:233-267`)
- **TC-17-59** (`@TC-17-59`, `tests/us-17/note-audit.spec.ts:15-68`)
- **TC-17-60** (`@TC-17-60`, `tests/us-17/delete-client.spec.ts:25-59`)
- **TC-17-61** (`@TC-17-61`, `tests/us-17/delete-client.spec.ts:96-136`)
- **TC-17-62** (`@TC-17-62`, `tests/us-17/delete-client.spec.ts:140-179`)
- **TC-17-63** (`@TC-17-63`, `tests/us-17/delete-client-with-booking.spec.ts:43-83`)
- **TC-17-64** (`@TC-17-64`, `tests/us-17/delete-client-with-booking.spec.ts:87-126`)
- **TC-17-65** (`@TC-17-65`, `tests/us-17/delete-client-race.spec.ts:40-114`)
- **TC-17-66** (`@TC-17-66`, `tests/us-17/delete-client-race.spec.ts:119-193`)
- **TC-17-67** (`@TC-17-67`, `tests/us-17/delete-client-race.spec.ts:198-289`)
- **TC-17-69** (`@TC-17-69`, `tests/us-17/delete-client.spec.ts:183-223`)
- **TC-17-70** (`@TC-17-70`, `tests/us-17/note-audit.spec.ts:72-118`)
- **TC-17-71** (`@TC-17-71`, `tests/us-17/delete-client.spec.ts:64-92`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
