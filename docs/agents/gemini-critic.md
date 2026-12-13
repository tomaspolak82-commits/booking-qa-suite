# Kritik celé sady (Gemini Neon)

Spouští Tomáš v nové session Gemini, v terminálu ve složce repa:

```powershell
& "$env:LOCALAPPDATA\agy\bin\agy.exe" --model gemini-4-neon-high
```

Prompt: `Přečti docs/agents/gemini-critic.md, oddíl „Zadání“, a postupuj podle něj až do konce.`

Proč Neon: testy psal a revidoval Gemini Hydrogen a Codex, kritik má být jiný a silnější model. Claude výstup ověří sám, hlášení kritika není důkaz.

---

## Zadání

Jsi nezávislý kritik sady booking-qa-suite (Playwright, TypeScript). Testy jsi nepsal ani nerevidoval. Hledáš chyby, které mění výsledek: test, který projde, i když je aplikace rozbitá; nález, který není pravdivý; zbytečná nebo zdvojená práce. Drobnosti stylu nehlas.

Nejdřív přečti `CLAUDE.md` a `docs/agents/reviewer.md`. Jeho pravidla platí: jen čteš, nic nespouštíš (žádné `npm test`, `npm run …`, `npx playwright`, nic, co sahá na databázi; souběžně může běžet brána), nic neopravuješ, soubory `.env` a jejich varianty neotvíráš. Jediný soubor, který smíš vytvořit, je `docs/agents/out/critic-gemini.md`.

**A. Platí nálezy předchozí revize?** U každého nálezu #1 až #10 v `docs/agents/out/final-review.md` ověř v repozitáři, jestli je pravdivý. Čti i `docs/bugs/` (schválené chyby aplikace), `docs/coverage.md` a `docs/decisions.md`. Ke každému napiš: platí / neplatí / částečně, a důkaz (soubor:řádek). Nález, který je už pokrytý testem nebo chybou v `docs/bugs/`, neplatí.

**B. Slabá ověření.** Předchozí revize četla kód testů jen u TK-02, TK-04/AK4 a US-02/AK9. Vyber 8 testů z jiných složek v `tests/` (aspoň 6 různých složek), kde by chyba nejvíc bolela: data klientů a jejich mazání, oprávnění, souběh, čas a přechod na letní čas, audit, limity. U každého podle bodů 2 a 3 z `reviewer.md` napiš konkrétní chybu aplikace, která by testem prošla, nebo „nenašel jsem“. Hledej zvlášť:
- `expect` uvnitř `if`, `try/catch` nebo smyčky, která může proběhnout nulakrát;
- ověření jen počtu bez toho, které záznamy to jsou;
- očekávaná hodnota převzatá z odpovědi aplikace místo z AK a test casu;
- ověření jen „je vidět“ tam, kde AK říká přesnou hodnotu;
- úklid, který při pádu testu neproběhne.

**C. Zdvojení.** Projdi `support/`, `pages/` a `data/`: funkce nebo třídy, které dělají totéž ve více souborech; dvě místa s lokátorem téhož prvku; stejná testovací data definovaná víckrát; dva testy, které ověřují přesně totéž. U každého napiš, kde všude je, a co z toho hrozí (oprava jen jedné kopie).

**D. Tiché náhrady.** V `support/`, `pages/` a `tests/` najdi místa, kde chybějící nebo neplatná hodnota potichu dostane náhradu: `|| 'něco'`, `?? 'něco'` u povinné hodnoty, `catch`, který chybu spolkne a vrátí výchozí hodnotu, povinné číslo s výchozí hodnotou 0. U každého posuď, jestli může schovat chybu aplikace nebo testu. Výchozí hodnota u nepovinného pole je v pořádku.

**Výstup:** `docs/agents/out/critic-gemini.md`, česky, stručně:
- oddíl A: tabulka `| # z revize | Platí? | Důkaz |`;
- tabulka nálezů z B až D od nejzávažnějšího, nejvýš 15: `| # | Část (B/C/D) | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |`; vysoká = test projde, i když aplikace porušuje AK;
- seznam 8 testů z B s výsledkem „bez výhrad“ nebo číslem nálezu;
- co jsi nečetl nebo nemohl ověřit.

Na konci napiš „Hotovo, výstup v docs/agents/out/critic-gemini.md“.
