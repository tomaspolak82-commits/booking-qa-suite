# Review dávky US-12-rucni-zapis-nove-rezervace

Zkontrolované test casy: `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md` (TC-12-01 až TC-12-19) proti `docs/user-stories/US-12-rucni-zapis-a-uprava.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | `TC-12-19` neověřuje zásah pravidla selhání auditu nezávisle na aplikaci (vložením do `audit_log` ve vrácené transakci) | nízká | `tests/us-12/manual-write-limits.spec.ts:121-130` | Test spoléhá na to, že po prvním odeslání nevznikne rezervace (`expect(..., 'BLOKOVÁNO: the audit failure rule did not fire').toEqual([])`), přestože `US-12-rucni-zapis-nove-rezervace.md:319` požaduje nezávislé ověření pravidla | Ověřit pravidlo nezávisle v transakci s dočasnou rezervací a `rollback` (případně upravit poznámku v test casu) |

## Test casy bez výhrad

- **TC-12-01** (`@TC-12-01`, `tests/us-12/manual-write-saved.spec.ts:18-94`)
- **TC-12-02** (`@TC-12-02`, `tests/us-12/manual-write-saved.spec.ts:98-140`)
- **TC-12-03** (`@TC-12-03`, `tests/us-12/manual-write-saved.spec.ts:144-167`)
- **TC-12-04** (`@TC-12-04`, `tests/us-12/manual-write-validation.spec.ts:12-38`)
- **TC-12-05** (`@TC-12-05`, `tests/us-12/manual-write-validation.spec.ts:42-63`)
- **TC-12-06** (`@TC-12-06`, `tests/us-12/manual-write-validation.spec.ts:67-100`)
- **TC-12-07** (`@TC-12-07`, `tests/us-12/manual-write-validation.spec.ts:104-135`)
- **TC-12-08** (`@TC-12-08`, `tests/us-12/manual-write-saved.spec.ts:171-194`)
- **TC-12-09** (`@TC-12-09`, `tests/us-12/manual-write-validation.spec.ts:139-162`)
- **TC-12-10** (`@TC-12-10`, `tests/us-12/manual-write-validation.spec.ts:166-197`)
- **TC-12-11** (`@TC-12-11`, `tests/us-12/manual-write-validation.spec.ts:201-222`)
- **TC-12-12** (`@TC-12-12`, `tests/us-12/manual-write-duplicates.spec.ts:17-44`)
- **TC-12-13** (`@TC-12-13`, `tests/us-12/manual-write-duplicates.spec.ts:48-70`)
- **TC-12-14** (`@TC-12-14`, `tests/us-12/manual-write-duplicates.spec.ts:74-103`)
- **TC-12-15** (`@TC-12-15`, `tests/us-12/manual-write-duplicates.spec.ts:107-148`)
- **TC-12-16** (`@TC-12-16`, `tests/us-12/manual-write-limits.spec.ts:22-64`)
- **TC-12-17** (`@TC-12-17`, `tests/us-12/manual-write-limits.spec.ts:68-110`)
- **TC-12-18** (`@TC-12-18`, `tests/us-12/manual-write-validation.spec.ts:226-258`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
