# Dokumentace sady

Rozcestník dokumentů. Nahoře jsou výsledky a pravidla sady, dole pracovní záznamy, které dokládají, jak sada vznikala.

## Výsledky

| Dokument | Co v něm je |
|---|---|
| [test-report.md](test-report.md) | závěrečná testovací zpráva: rozsah, pokrytí, chyby, rizika, co se netestovalo |
| [coverage.md](coverage.md) | pokrytí akceptačních kritérií po položkách (generuje `npm run coverage`) |
| [bugs/](bugs/) | reporty chyb aplikace s krokem, očekáváním, skutečností a důkazem |
| [core-selection.md](core-selection.md) | výběr 148 testů jádra `@core` a důvody |
| [one-off-failures.md](one-off-failures.md) | ojedinělé pády, které nešlo zopakovat |
| [dashboard-screenshots/](dashboard-screenshots/) | náhledy přehledu výsledků |

## Požadavky a návrh testů

| Dokument | Co v něm je |
|---|---|
| [user-stories/](user-stories/) | 18 user stories a 8 technických kritérií se 414 akceptačními kritérii, soupis specifikace v `inventory.md` |
| [test-cases/](test-cases/) | 42 dávek test casů, formát v `test-cases/README.md` |
| [strategy.md](strategy.md) | testovací strategie: rozsah, rizika, vrstvy ověření, lokátory, data |
| [plan.md](plan.md) | plán fází a pořadí práce |
| [decisions.md](decisions.md) | deník rozhodnutí se shrnutím klíčových rozhodnutí na začátku |

## Prostředí a ochrany

| Dokument | Co v něm je |
|---|---|
| [setup-postgres.md](setup-postgres.md) | instalace lokální databáze pro testy |
| [hooks-verification.md](hooks-verification.md) | ověření, že hooky opravdu blokují, včetně pokusů oklikou |
| `approvals.json`, `judges-manifest.json` | otisky schválených souborů a skriptů-soudců (zapisuje jen `npm run approve`) |
| `judges-brief-*.md` | zadání údržby soudců: změny kontrol, které smí provést jen člověk |

## Pracovní záznamy agentů

Tyto soubory jsou surové výstupy AI agentů a modelů, ponechané jako důkaz postupu. Nejsou to výsledky sady; co z nich platí, rozhodl a zapsal Claude do `decisions.md`, test casů a testů.

| Složka | Co v ní je |
|---|---|
| [reviews/](reviews/) | nezávislá review test casů (`*-tc.md`) a testů (`*-tests.md`) a druhé názory Codexu a Gemini |
| [agents/](agents/) | zadání pro agenty a modely (builder, reviewer, kritik) a záznamy oprav po kritice |
| [agents/out/](agents/out/) | výstupy agentů: hlášení builderů, review dávek, kritika celé sady, hledání duplicit |
| [tools/](tools/) | zdroj stránky přehledu pokrytí |
