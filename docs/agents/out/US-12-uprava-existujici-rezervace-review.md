# Review dávky US-12-uprava-existujici-rezervace

Zkontrolované test casy: `docs/test-cases/US-12-uprava-existujici-rezervace.md` (TC-12-21 až TC-12-40, TC-12-64 až TC-12-67) proti `docs/user-stories/US-12-rucni-zapis-a-uprava.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | `TC-12-67` v UI neověřuje chybovou hlášku `„Rezervace už je zrušená a nejde upravit.“` požadovanou v Důkazu test casu | nízká | `tests/us-12/us12-edit-version-and-no-change.spec.ts:242-253` | Test kontroluje v odpovědi kód `ALREADY_CANCELLED` (ř. 244) a v UI stav `zrušená` a text `cancelledNote` (ř. 251–252), ale neověřuje zobrazení hlášky `EDIT_TEXT.alreadyCancelled` z `data/us12-edit.ts:9` | Doplnit v page objectu detailu kontrolu viditelnosti hlášky `EDIT_TEXT.alreadyCancelled` po kroku 3 |

## Test casy bez výhrad

- **TC-12-21** (`@TC-12-21`, `tests/us-12/us12-edit-warnings-time.spec.ts:17-64`)
- **TC-12-22** (`@TC-12-22`, `tests/us-12/us12-edit-warnings-time.spec.ts:68-109`)
- **TC-12-23** (`@TC-12-23`, `tests/us-12/us12-edit-warnings-time.spec.ts:113-175`)
- **TC-12-24** (`@TC-12-24`, `tests/us-12/us12-edit-warnings-time.spec.ts:179-232`)
- **TC-12-25** (`@TC-12-25`, `tests/us-12/us12-edit-warnings-place-and-hours.spec.ts:16-52`)
- **TC-12-26** (`@TC-12-26`, `tests/us-12/us12-edit-warnings-place-and-hours.spec.ts:56-140`)
- **TC-12-27** (`@TC-12-27`, `tests/us-12/us12-edit-warnings-place-and-hours.spec.ts:144-235`)
- **TC-12-28** (`@TC-12-28`, `tests/us-12/us12-edit-phone.spec.ts:16-62`)
- **TC-12-29** (`@TC-12-29`, `tests/us-12/us12-edit-phone.spec.ts:67-119`)
- **TC-12-30** (`@TC-12-30`, `tests/us-12/us12-edit-audit.spec.ts:19-83`)
- **TC-12-31** (`@TC-12-31`, `tests/us-12/us12-edit-audit.spec.ts:87-119`)
- **TC-12-32** (`@TC-12-32`, `tests/us-12/us12-edit-service-snapshot.spec.ts:18-62`)
- **TC-12-33** (`@TC-12-33`, `tests/us-12/us12-edit-service-snapshot.spec.ts:68-116`)
- **TC-12-34** (`@TC-12-34`, `tests/us-12/us12-edit-service-snapshot.spec.ts:120-161`)
- **TC-12-35** (`@TC-12-35`, `tests/us-12/us12-edit-service-snapshot.spec.ts:165-206`)
- **TC-12-36** (`@TC-12-36`, `tests/us-12/us12-edit-version-and-no-change.spec.ts:21-52`)
- **TC-12-37** (`@TC-12-37`, `tests/us-12/us12-edit-version-and-no-change.spec.ts:56-111`)
- **TC-12-38** (`@TC-12-38`, `tests/us-12/us12-edit-version-and-no-change.spec.ts:115-168`)
- **TC-12-39** (`@TC-12-39`, `tests/us-12/us12-edit-version-and-no-change.spec.ts:172-208`)
- **TC-12-40** (`@TC-12-40`, `tests/us-12/us12-edit-service-change-overview.spec.ts:20-126`)
- **TC-12-64** (`@TC-12-64`, `tests/us-12/us12-edit-audit.spec.ts:123-165`)
- **TC-12-65** (`@TC-12-65`, `tests/us-12/us12-edit-audit.spec.ts:169-207`)
- **TC-12-66** (`@TC-12-66`, `tests/us-12/us12-edit-warnings-time.spec.ts:236-277`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
