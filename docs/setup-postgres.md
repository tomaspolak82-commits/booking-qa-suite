# Instalace PostgreSQL pro testy

Jednorázová příprava databáze na tomto počítači. Žádné heslo nikdo nevymýšlí, nepíše ani neukládá do Bitwardenu (Tomáš 2026-12-10). Skript `scripts/setup/pg-install.mjs` vygeneruje náhodná hesla sám:

- heslo superuživatele `postgres` použije jen během instalace a pak ho zapomene (není uložené nikde),
- hesla testových rolí, heslo majitelky a klíč ALTCHA zapíše jen do `.env` v tomto repu (Git ho ignoruje, agent ho nečte).

Databáze poslouchá jen na tomto počítači a obsahuje jen vymyšlená testovací data.

## Postup

1. Otevři terminál ve VS Code ve složce `C:\git\projects\booking-qa-suite` a spusť `npm run db:install`. Když se Windows zeptá „Chcete povolit této aplikaci provádět změny?“, klikni na Ano. Instalace trvá pár minut.
   Povedlo se, když výpis končí řádkem `DONE.` a nad ním jsou dva řádky `✔ massage_app connects…` a `✔ massage_runtime connects…`.
2. Spusť `npm run approve -- --judges`, prohlédni si vypsané soubory a napiš `schvaluji`.
   Povedlo se, když se vypíše `judge manifest recorded`.
3. Napiš Claudovi „PostgreSQL běží“. Claude pak pustí `npm run db:setup`, smoke test a mutanta; bránu `npm run gate` potom spouštíš ty.

## Když něco selže

- **`.env already exists` nebo `service … already exists`:** skript nic nezměnil. Databáze už je připravená, nebo zbyla z dřívějška; postup v oddílu Znovu od začátku.
- **`winget install failed`:** nic dalšího se nezměnilo. Zkus krok 1 znovu; když selže podruhé, pošli Claudovi výpis.
- **`cannot sign in as postgres` nebo `service … is not running`:** PostgreSQL je nainstalovaný, ale databáze se nezaložila. Postup v oddílu Znovu od začátku.

## Co v databázi je a jak ji opravit

Databáze `booking_qa_test` obsahuje jen testovací data aplikace (služby, rezervace, nastavení), která si testy při každém běhu připraví a po sobě uklidí. Výsledky testů v ní nejsou, jsou v souborech ve složce `reports/`.

- **Rozbitá data nebo tabulky:** znovu `npm run db:setup`. Když to nestačí, Claude databázi smaže a založí znovu rolí `massage_app`, která ji vlastní a smí zakládat databáze. Heslo superuživatele k tomu není potřeba.
- **Smazaný `.env`, rozbité role nebo nastavení serveru:** tady by byl potřeba superuživatel, jehož heslo záměrně nikde není. Platí oddíl Znovu od začátku (asi 3 minuty).

## Znovu od začátku

Smaže PostgreSQL i testovou databázi a vytvoří všechno znovu s novými hesly.

1. V PowerShellu spuštěném jako správce: `winget uninstall --id PostgreSQL.PostgreSQL.18 --exact`. Povedlo se, když `Get-Service postgresql-x64-18` hlásí, že službu nenajde.
2. Smaž složku `C:\Program Files\PostgreSQL\18` (odinstalace v ní nechává data i staré heslo). Povedlo se, když `Test-Path "C:\Program Files\PostgreSQL\18"` vrátí `False`.
3. Smaž `.env` v tomto repu. Povedlo se, když `Test-Path .env` vrátí `False`.
4. Pokračuj krokem 1 oddílu Postup.
