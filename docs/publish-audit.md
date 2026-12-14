# Audit před zveřejněním repozitáře

Datum kontroly: 2026-12-14.
Rozsah: všechny sledované soubory (`git ls-files`, celkem 810 souborů) a celá historie gitu (`git log -p --all`). Soubory `.env*` nebyly otevírány.

## Ověřené čisté oblasti

- **`app_src/`**: není ve sledovaných souborech ani v historii gitu.
- **`.env` a varianty**: žádné soubory `.env*` nejsou ve sledovaných souborech ani v historii gitu.
- **Tajné klíče a tokeny**: v aktuálních souborech ani v historii gitu nebyly nalezeny žádné skutečné API klíče, tokeny (`sk-`, `ghp_`, `github_pat_`, `AKIA`) ani privátní klíče.
- **Připojovací řetězce k databázi**: všechny výskyty `postgres://` / `postgresql://` v repu (`scripts/lib/test-db.mjs`, `scripts/lib/env.test.mjs`, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md`) jsou testovací vzory pro lokální databázi nebo unit testy validátoru.
- **Kontakty a jména klientů**: telefonní čísla (`777 123 456`, `+420 602 111 222` aj.) a jména (`Dvořák`, `Hájek`, `Novák`) v `data/`, `tests/` a `docs/` jsou smyšlená testovací data.
- **`.gitleaksignore` (ř. 1–3)**: vyjímá pouze 3 řádky s SHA-256 otisky souborů v `docs/judges-manifest.json` (falešný poplach pravidla `generic-api-key`). Nejde o tajné údaje.

## Nálezy

| Závažnost | Soubor / commit | Řádek | Co tam je | Návrh řešení |
|---|---|---|---|---|
| Střední | `reports/hooks-verification/2026-12-11T07-52-08-544Z.json` (v historii od commitu `9ef9bc29`) | 64 | Absolutní cesta s uživatelským jménem Windows: `C:/Users/PC/AppData/Local/Temp/claude/qa-hooks-labs/qa-hooks-shell-4-FSALKY`. | Nahradit `C:/Users/PC/` zástupným `C:/Users/<user>/` (případně smazat starý log ověření). Jméno `PC` je obecné; pokud vadí i v historii, přepsat historii před zveřejněním. |
| Nízká | Všechny commity v historii gitu | — | E-mail autora v hlavičkách commitů: `Tomas Polak <tomaspolak82@gmail.com>`. | Ověřit, zda chce autor tento e-mail mít veřejně v historii commitů na GitHubu. |
| Nízká | `README.md`, `docs/decisions.md`, `docs/plan.md`, `docs/setup-postgres.md`, `docs/judges-brief-*.md` (a commity např. `fa304a1b`, `d1cd14c8`, `872314c8`) | `README.md:21`, `docs/decisions.md:5, 280`, `docs/plan.md:66`, `docs/setup-postgres.md:13` | Lokální cesty mimo uživatelský profil: `C:\git\projects\booking-qa-suite`, `C:\git\projects\massage-booking`, `C:\git\archived\booking-qa-suite-mutants`. | Z `README.md` odstranit (řeší přepis README). V `docs/` ponechat nebo zobecnit na relativní popis; neobsahují uživatelské jméno. |
| Nízká | `docs/plan.md`, `docs/decisions.md`, `docs/agents/out/gemini-core-2026-12-14.md`, `docs/test-cases/TK-07-pristupnost.md`, `scripts/verify-hooks.mjs`, `.claude/skills/locator-rules/SKILL.md` | `docs/plan.md:14, 30, 32, 182, 202`, `docs/decisions.md:64, 130, 281, 290, 392–394` | Interní poznámky k provozu a kontextu vzniku: zmínky o kurzu/lektorovi/úkolu, poskytovateli `Hostinger`, správci hesel `Bitwarden` a ceníku/rozpočtu GitHub Actions (`12 USD`, `0,006 USD/min`, `1 USD` za test hooků). | Nejde o osobní finance ani citlivé údaje, ale před zveřejněním jako portfolia může Tomáš rozhodnout o případném odstranění zmínek o kurzu a poskytovateli `Hostinger` z `docs/plan.md` a `docs/decisions.md`. |
| Info | `docs/hooks-verification.md` (od commitu `9ef9bc29`) | 56 | Anonymizovaná cesta `C:\Users\<účet>\.claude\`. | Bezpečné, již anonymizováno. |

## Rozhodnutí pro Tomáše před zveřejněním

1. Zda ponechat `C:/Users/PC/...` v `reports/hooks-verification/2026-12-11T07-52-08-544Z.json` (a v historii `9ef9bc29`), nebo soubor upravit / historii vyčistit.
2. Zda je e-mail `tomaspolak82@gmail.com` v historii commitů v pořádku pro veřejný repozitář.
3. Zda v `docs/plan.md` a `docs/decisions.md` ponechat poznámky o kurzu, lektorovi a serveru `Hostinger` jako autentický vývojový deník, nebo je před zveřejněním pročistit.
