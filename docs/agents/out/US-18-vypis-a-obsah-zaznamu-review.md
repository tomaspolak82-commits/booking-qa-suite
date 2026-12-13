# Review dávky US-18-vypis-a-obsah-zaznamu

Zkontrolované test casy: `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md` (TC-18-01 až TC-18-08) proti `docs/user-stories/US-18-prohlizeni-auditniho-logu.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | Prázdný opuštěný soubor testu `audit-list-and-content.spec.ts` v `tests/us-18/` | nízká | `tests/us-18/audit-list-and-content.spec.ts:1-3` | Soubor obsahuje jen `export {};` a komentář, že jde o opuštěný první návrh nahrazený `audit-list.spec.ts` a `audit-entry-contents.spec.ts` | Soubor smazat |
| 2 | Lokátor `savedValue` v `AuditBookingEdit` používá CSS selektor `dt:text-is(...) + dd` místo role/test-id | nízká | `pages/audit-booking-edit.ts:40-42` | `locator(\`dt:text-is("${term}") + dd\`)` — je ale zapouzdřen v `pages/` | Ponechat (v `pages/` přípustné), případně v aplikaci doplnit `data-testid` |

## Test casy bez výhrad

- **TC-18-01** (`@TC-18-01`, `tests/us-18/audit-list.spec.ts:29-120`)
- **TC-18-02** (`@TC-18-02`, `tests/us-18/audit-list.spec.ts:124-161`)
- **TC-18-03** (`@TC-18-03`, `tests/us-18/audit-entry-contents.spec.ts:27-77`)
- **TC-18-04** (`@TC-18-04`, `tests/us-18/audit-entry-contents.spec.ts:81-114`)
- **TC-18-05** (`@TC-18-05`, `tests/us-18/audit-entry-contents.spec.ts:118-164`)
- **TC-18-06** (`@TC-18-06`, `tests/us-18/audit-entry-contents.spec.ts:168-236`)
- **TC-18-07** (`@TC-18-07`, `tests/us-18/audit-list.spec.ts:165-197`)
- **TC-18-08** (`@TC-18-08`, `tests/us-18/audit-list.spec.ts:201-244`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
