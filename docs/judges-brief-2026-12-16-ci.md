# Zadání údržby soudců: krok B1 a B2, jádro v GitHub Actions (2026-12-16)

**Proč:** `docs/plan.md`, oddíl 0, krok B. Sada musí běžet na Linuxu a jít spustit na pokyn v GitHub Actions.

Změny jsou v `judges-brief-2026-12-16-ci.patch` (13 souborů).

## Co se mění

| Soubor | Změna |
|---|---|
| `scripts/lib/test-db.mjs` | mimo Windows se správce databáze přihlašuje heslem z `PGPASSWORD`; služba se kontroluje (`sc.exe`) jen na Windows; SQL pro role a databázi je tady (dřív v `pg-install.mjs`) |
| `scripts/lib/config.mjs` | mimo Windows `psql` z PATH |
| `scripts/setup/pg-install.mjs` | bere SQL pro role z `test-db.mjs` |
| `scripts/lib/run-suite.mjs` | pád buildu je označený (`stage: 'build'`) |
| `scripts/lib/ci-result.mjs` a test | stav běhu `ok`, `known_bug`, `test_fail`, `build_fail`, `infra_fail` |
| `scripts/ci-run.mjs` | jádro `@core` a zápis `reports/result.json` |
| `scripts/ci-setup-db.mjs` | role a databáze na prázdném serveru; jen v GitHub Actions |
| `scripts/ci/retry.sh`, `scripts/ci/db-up.sh` | opakování přípravy (nejvýš 3×) a kontejner PostgreSQL 18 |
| `.github/workflows/e2e-core.yml` | workflow na pokyn |
| `playwright.config.ts` | HTML report jen s `QA_HTML_REPORT` |
| `.gitignore` | `reports/result.json` |

**Heslo databáze v Actions** vzniká náhodně v každém jobu, patří jen kontejneru dostupnému z runneru a s jobem zaniká. V repu ani v nastavení GitHubu žádný tajný údaj není.

**Veřejné repo:** výsledek běhu (artefakt `e2e-core`, 14 dní) si může stáhnout kdokoli přihlášený na GitHubu. Trace obsahují jen vymyšlená data a jednorázové hodnoty toho běhu.

## Ověřeno 2026-12-16 (na kopii repa)

- Testy skriptů 109/110. Jeden („planted type error“) v kopii neprošel, protože v ní nejsou nainstalované závislosti.
- Patch jde použít na čistý klon (`git apply --check`), YAML workflow se načte, `bash -n` u obou skriptů projde.

## Neověřeno

- Nic z toho ještě neběželo na Linuxu (na PC není Docker ani WSL). Ukáže to první běh v Actions.
- Runner má čas UTC, jiné písmo a jiné řazení textů v databázi než tento PC. Testy, které na tom závisejí, mohou spadnout až tam.

## Postup (Tomáš, až doběhnou rozběhnuté testy)

1. `git apply docs/judges-brief-2026-12-16-ci.patch`
2. `npm run test:scripts`: všechny testy zelené.
3. `npm run approve -- --judges`, potom commit s `PROTECTED_PATHS_UNLOCK=1`.
4. Push, potom spuštění workflow „E2E core“ třikrát po sobě (záložka Actions, tlačítko Run workflow, nebo `gh workflow run e2e-core.yml`).

**Důsledek:** `test-db.mjs` a `playwright.config.ts` patří do otisku vstupů, takže záznamy běhů všech dávek přestanou platit. Pro `check:done` a bránu je potom potřeba pustit celou sadu znovu třikrát.
