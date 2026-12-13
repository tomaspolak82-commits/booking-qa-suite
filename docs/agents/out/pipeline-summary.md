# Pipeline — průběžný souhrn

Dokončeno 2026-12-13 podle `docs/agents/pipeline.md`. Zpracováno všech 19 dávek: **10 DONE, 7 čeká pouze na schválení reportu chyby, 2 BLOKOVÁNO sdílenými pomocníky TK-02**. Stav ověřen konečným `check:done` pro každý soubor. Reporty za Tomáše neschvaluji.

| Skupina | Dávky | Stav |
|---|---|---|
| 1a | TK-07-pristupnost | čeká na schválení BUG-004 a BUG-005; commit 1b79caf |
| 1b | TK-07-responzivita-a-uvodni-stranka | DONE; commit 1b79caf |
| 2 | US-05-odolnost-odeslani | DONE (schválený BUG-001), commit bd8a6ce |
| 3a | US-10-potvrzeni-a-zruseni | DONE, commit 44c1919 |
| 3b | US-10-smazani-rezervace | DONE, commit cc11a1b |
| 4a | US-11-hromadne-zruseni | čeká na schválení BUG-006; commit b7c0bf6 |
| 4b | US-11-hromadne-smazani | čeká na schválení BUG-006; commit 492dc6b |
| 5a | US-12-rucni-zapis-nove-rezervace | DONE; commit f6343b3 |
| 5b | US-12-upozorneni-a-potvrzeni-pravidel | čeká na schválení BUG-008; commit b752ae2 |
| 5c | US-12-uprava-existujici-rezervace | čeká na schválení BUG-007; commit dbb91c7 |
| 6a | US-13-zapis-a-ucinek-blokace | DONE; commit 2df804a |
| 6b | US-13-upozorneni-na-dotcene-rezervace | DONE; commit 3bc6283 |
| 7 | US-16-prirazeni-rezervace-ke-klientovi | čeká na schválení BUG-009; commit 2763e76 |
| 8a | US-17-karta-klienta | čeká na aktuální schválení existujícího BUG-002; commit f9241b5 |
| 8b | US-17-poznamky-a-smazani-klienta | DONE; commit 73b12b5 |
| 9a | US-18-vypis-a-obsah-zaznamu | DONE; commit 55039ea |
| 9b | US-18-strankovani-a-filtry | DONE; commit 55039ea |
| 10a | TK-02-ochrana-formularu | BLOKOVÁNO: sdílené tk02-perm-env.ts, tk02-http.ts; šest test casů doplněno, většina neověřena; commit c762bfc |
| 10b | TK-02-opravneni-spravy | BLOKOVÁNO: sdílené tk02-perm-env.ts, tk02-http.ts, us18-audit.ts; commit 8908ddd |

## Změny a ověření

- TK-07: opraveny vybrané nálezy 1, 8, 9; příprava dne, úklid přihlášení, kontrast bez zaokrouhlení, čekání na streamovaný obsah a nabídku, průchod nativního data klávesnicí, přímé aserce pro lint.
- US-11: správné čtení Flight `$undefined`, obecná kontrola absence varování, okamžité selhání při odpovědi před uvolněním zámku.
- US-16: vlastní úklid odeslání a řešení ALTCHA, příprava dne/pravidel/hodin, přímá aserce pro lint.
- US-17: telefon se po uložení ověřuje i po novém otevření karty; existující pád řádku 248 se neposunul.
- US-18: nová místní fixtura rozlišuje SQL NULL od JSON null, úklid registruje přejmenovanou rezervaci, kontrola viditelné stránky nečte skrytý detail z mezipaměti.
- TK-02: přidáno 80 testů v maticích pro šest chybějících TC-02-92 až 95, 98, 99. Čtyři nové veřejné větve prošly třikrát; funkčnost ostatních netvrdím. TC-02-71 zůstává kontrolním skriptem, nový Playwright test nemá.

`npx tsc --noEmit -p .`: exit 0. `npm run check:owner-guard`: exit 0, 59 exportů zařazeno, 34 hlídaných operací, 25 serverových akcí. `npm run test:scripts`: exit 0, 104/104. Ověřena existence všech plných cest record.json uvedených v 19 review.

Každá skupina má tři po sobě jdoucí běhy na konečném kódu. Výsledky celé skupiny v každém z nich:

| Tag | Výsledek každého konečného běhu |
|---|---|
| @TK-07 | 50/52, dva pády BUG-004 a 005 |
| @US-05 | 42/44, dva pády schváleného BUG-001 |
| @US-07 (TC-05-41 a 42) | 9/9 |
| @US-10 | 44/44 |
| @US-11 | 50/52, dva pády BUG-006 |
| @US-12 | 63/65, pády BUG-007 a 008 |
| @US-13 | 37/37 |
| @US-16 | 20/21, pád BUG-009 |
| @US-17 | 36/37, pád existujícího BUG-002 |
| @US-18 | 21/21 |
| @TK-02 | 8/134, 126 pádů pomocníků; BLOKOVÁNO |

Přesné cesty všech trojic, otisky, vypořádání každého nálezu a omezení jsou v `docs/reviews/<název>-tests.md`. Výstupy buildera jsou v `docs/agents/out/<tag bez @>-builder.md`. Původní dodaná review podle pipeline od Gemini zůstala zachována; TK-07 má dřívější review Codexu se sníženou nezávislostí. Nové opravy a matice nezávislý reviewer znovu nekontroloval.

Lokální commity jsou vytvořené; nic nebylo pushováno. Aplikace, soudci, test casy a původní sdílení pomocníci zůstali při této práci nezměněni.

## Nové reporty chyb

| Report | Problém | Dávky čekající na schválení |
|---|---|---|
| BUG-004 | Hláška jména z mezer nevysvětlí prázdné jméno | TK-07 přístupnost |
| BUG-005 | Hláška délky služby neurčí pole a povolené hodnoty | TK-07 přístupnost |
| BUG-006 | Návrat navigací nevyprázdní formuláře dnů | obě US-11 |
| BUG-007 | Audit změny služby vynechá nezměněnou délku a cenu | US-12 úprava |
| BUG-008 | Úprava přijme neexistující pražský čas | US-12 upozornění |
| BUG-009 | Opakované potvrzení neukáže hlášku odmítnutí | US-16 |

Existující **BUG-002** je aktualizovaný novou trojicí důkazů a potřebuje aktuální schválení kvůli změně souboru testů. **BUG-001** se neduplikuje a jeho existující schválení check:done uznává. **BUG-003** ani TK-06 se neměnily.

## Otázky pro Tomáše

1. Posoudit a případně schválit reporty BUG-004 až BUG-009 a aktuální BUG-002 obvyklým `npm run approve -- docs/bugs/<soubor>`. Bez schválení nelze sedm uvedených dávek označit DONE.
2. Pro pokračování TK-02 je nutné samostatné zadání údržby společných pomocníků: vložení cookie (`support/tk02-perm-env.ts:112`), dekódování chybového rámce a RSC (`support/tk02-http.ts:58,212`), příprava SQL NULL (`support/us18-audit.ts`). Pipeline jejich změnu nyní výslovně zakazuje. Po odblokování je potřeba novou matici skutečně dokončit během a znovu provést tři běhy i kontrolu nových testů.

## TK-02 (Gemini)

| Skupina | Dávky | Stav |
|---|---|---|
| 10a (Gemini) | TK-02-ochrana-formularu | DONE (review čeká na krok 2 v `docs/agents/gemini-final.md`); commit 1fd81f8 |
| 10b (Gemini) | TK-02-opravneni-spravy | čeká na schválení BUG-010 (review čeká na krok 2 v `docs/agents/gemini-final.md`); commit dd151b0 |

- Ověřovací běh `npm test -- --tag @TC-02-81` proběhl po spuštění `postgresql-x64-18` (`reports/runs/2026-12-13T11-51-07-652Z-_TC-02-81/record.json`).
- Opraveny pomocné soubory TK-02 (`support/tk02-perm-env.ts`, `support/tk02-http.ts`, `pages/tk02-perm-owner.ts`, `support/tk02-origin-effects.ts`, `support/tk02-perm-fixtures.ts`, nový `support/tk02-audit.ts` místo změny sdíleného `support/us18-audit.ts`) a dva testy (`tests/tk-02/perm-audit-and-card-pages.spec.ts`, `tests/tk-02/perm-owner-pages.spec.ts`).
- `npx tsc --noEmit -p .`: exit 0; `check:done` lint čistý.
- Tři po sobě jdoucí běhy celé skupiny `@TK-02` na konečném kódu:
  - `reports/runs/2026-12-13T12-27-08-437Z-_TK-02/record.json` — 132/134 passed, 2 failed (`BUG-010`), 0 skipped, 0 missing
  - `reports/runs/2026-12-13T12-31-22-219Z-_TK-02/record.json` — 132/134 passed, 2 failed (`BUG-010`), 0 skipped, 0 missing
  - `reports/runs/2026-12-13T12-35-41-555Z-_TK-02/record.json` — 132/134 passed, 2 failed (`BUG-010`), 0 skipped, 0 missing
- Nový report chyby aplikace: `docs/bugs/BUG-010-unknown-owner-detail-returns-200.md` (neexistující detail rezervace `/sprava/rezervace/<id>` v TC-02-62 a karta klienta `/sprava/klienti/<id>` v TC-02-77 po přihlášení vrací HTTP 200 místo 404).
- Zůstává otevřené: schválení `BUG-010` Tomášem (`npm run approve -- docs/bugs/BUG-010-unknown-owner-detail-returns-200.md`) a kontrolní review nových/upravených testů v kroku 2 `docs/agents/gemini-final.md`.
