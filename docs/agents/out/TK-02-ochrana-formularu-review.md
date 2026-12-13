# Review dávky TK-02-ochrana-formularu

Zkontrolované test casy: `docs/test-cases/TK-02-ochrana-formularu.md` (TC-02-81 až TC-02-99) proti `docs/user-stories/TK-02-opravneni-a-ochrana-formularu.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | Chybí testy pro `TC-02-94` a `TC-02-95` (AK19: odeslání bez hlavičky `Origin` pro všech 25 akcí a 8 zapisujících kroků) | vysoká | `docs/test-cases/TK-02-ochrana-formularu.md:227-253` | Vyhledáním `@TC-02-94` a `@TC-02-95` v `tests/` nebyl nalezen žádný test; jde o jediná kritéria dokazující kontrolu aplikace (`isFromThisSite`), protože Next.js požadavek bez `Origin` propouští | Implementovat testy `@TC-02-94` a `@TC-02-95` v `tests/tk-02/` s použitím `Copy.withoutHeader('origin')` |
| 2 | Chybí testy pro `TC-02-92` a `TC-02-93` (AK18: odeslání s `Origin: null` pro všech 25 akcí a 8 zapisujících kroků) | vysoká | `docs/test-cases/TK-02-ochrana-formularu.md:199-225` | Vyhledáním `@TC-02-92` a `@TC-02-93` v `tests/` nebyl nalezen žádný test; AK18 nemá v `tests/` žádné pokrytí | Implementovat testy `@TC-02-92` a `@TC-02-93` v `tests/tk-02/` s hlavičkou `Origin: null` |
| 3 | Chybí testy pro `TC-02-98` a `TC-02-99` (AK20 a AK14–AK17: celá matice 25 akcí se správným i cizím `Origin`) | střední | `docs/test-cases/TK-02-ochrana-formularu.md:282-306` | Vyhledáním `@TC-02-98` a `@TC-02-99` v `tests/` nebyl nalezen žádný test; automatizováno je jen 13 z 19 test casů dávky | Implementovat testy `@TC-02-98` a `@TC-02-99` nad katalogem všech 25 akcí |

## Test casy bez výhrad

- **TC-02-81** (`@TC-02-81`, `tests/tk-02/tk02-forms-services.spec.ts:14-75`)
- **TC-02-82** (`@TC-02-82`, `tests/tk-02/tk02-forms-settings.spec.ts:14-66`)
- **TC-02-83** (`@TC-02-83`, `tests/tk-02/tk02-forms-settings.spec.ts:70-110`)
- **TC-02-84** (`@TC-02-84`, `tests/tk-02/tk02-forms-cards.spec.ts:15-110`)
- **TC-02-85** (`@TC-02-85`, `tests/tk-02/tk02-forms-cards.spec.ts:114-168`)
- **TC-02-86** (`@TC-02-86`, `tests/tk-02/tk02-forms-booking.spec.ts:21-67`)
- **TC-02-87** (`@TC-02-87`, `tests/tk-02/tk02-forms-booking.spec.ts:71-125`)
- **TC-02-88** (`@TC-02-88`, `tests/tk-02/tk02-forms-session.spec.ts:20-58`)
- **TC-02-89** (`@TC-02-89`, `tests/tk-02/tk02-forms-session.spec.ts:62-104`)
- **TC-02-90** (`@TC-02-90`, `tests/tk-02/tk02-forms-session.spec.ts:108-147`)
- **TC-02-91** (`@TC-02-91`, `tests/tk-02/tk02-forms-session.spec.ts:151-201`)
- **TC-02-96** (`@TC-02-96`, `tests/tk-02/tk02-forms-booking.spec.ts:129-165`)
- **TC-02-97** (`@TC-02-97`, `tests/tk-02/tk02-forms-session.spec.ts:205-250`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), chování za běhu (včetně odesílání bez hlavičky `Origin`) není ověřeno.
- Soubory `.env` a jejich varianty nebyly otevírány.
