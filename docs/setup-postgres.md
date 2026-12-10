# Instalace PostgreSQL pro testy

Jednorázová příprava databáze na tomto počítači. Žádné heslo nikdo nevymýšlí, nepíše ani neukládá a nikde na disku žádné neleží (Tomáš 2026-12-10, `docs/decisions.md`: Databáze bez uložených hesel):

- správce databáze (`postgres`) se přihlašuje jen tvým účtem Windows; heslo, které mu dá instalátor, skript hned po nastavení zruší,
- testové role dostanou nová náhodná hesla na začátku každého běhu testů a po běhu je zase ztratí,
- heslo majitelky a klíč ochrany formuláře vznikají při každém běhu a po něm zaniknou.

Databáze přijímá připojení jen z tohoto počítače a obsahuje jen vymyšlená testovací data. Výsledky testů v ní nejsou, ty jsou v souborech ve složce `reports/`.

## Postup

1. Otevři terminál ve VS Code ve složce `C:\git\projects\booking-qa-suite` a spusť `npm run db:install`. Když se Windows zeptá „Chcete povolit této aplikaci provádět změny?“, klikni na Ano. Instalace trvá pár minut.
   Povedlo se, když výpis končí řádkem `DONE. No password is stored anywhere.`
2. Spusť `npm run approve -- --judges`, prohlédni si vypsané soubory a napiš `schvaluji`.
   Povedlo se, když se vypíše `judge manifest recorded`.
3. Napiš Claudovi „PostgreSQL běží“. Claude pak pustí smoke test a mutanta; bránu `npm run gate` potom spouštíš ty.

## Když něco selže

- **`winget install failed`:** nic dalšího se nezměnilo. Zkus krok 1 znovu; když selže podruhé, pošli Claudovi výpis.
- **`service … is not running`:** spusť službu (Start → Služby → `postgresql-x64-18` → Spustit) a zopakuj krok 1. Skript už nic neinstaluje, jen zkontroluje a opraví role a databázi.
- **`sign-in with your Windows account did not work`:** přihlášení přes účet Windows nefunguje, takže databázi nikdo nespravuje. Postup v oddílu Znovu od začátku a pošli Claudovi výpis (podle něj upraví nastavení, aby se to neopakovalo).
- **Rozbitá testová data nebo tabulky:** `npm run db:setup`, nebo znovu `npm run db:install` (opraví role i databázi). Reinstalace není potřeba.

## Znovu od začátku

Jen když nefunguje přihlášení přes účet Windows. Smaže PostgreSQL i testovou databázi.

1. V PowerShellu spuštěném jako správce: `winget uninstall --id PostgreSQL.PostgreSQL.18 --exact`. Povedlo se, když `Get-Service postgresql-x64-18` hlásí, že službu nenajde.
2. Smaž složku `C:\Program Files\PostgreSQL\18` (odinstalace v ní nechává data). Povedlo se, když `Test-Path "C:\Program Files\PostgreSQL\18"` vrátí `False`.
3. Pokračuj krokem 1 oddílu Postup.
