# Test casy: formát

Test casy vznikají z akceptačních kritérií schválených user stories (postup 1 v `docs/plan.md`). Jeden soubor = jedna dávka (`US-nn-<nazev>.md`): kritéria, která se právě automatizují, a jejich test casy. Kontrolu formátu dělá `npm run check:tc -- <soubor>`, uzavření dávky `npm run check:done -- <soubor>`.

## Soubor dávky

```markdown
# Test casy: <název dávky>

Story: US-05, US-07

## Rozsah

- US-05/AK11
- US-07/AK1

## Odloženo

- US-05/AK4: proč a kdy (např. fáze 5)

## Otázky pro zadavatele

- **Q1:** Kód dělá X (`app_src/src/…:řádek`), specifikace mlčí a jde o rozpor s jiným AK. Návrh: …
  - **Odpověď (Tomáš, 2026-12-11):** …

## TC-05-01: Platná rezervace U nás se uloží a čeká na potvrzení

- **AK:** US-05/AK11, US-07/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem, den otevřený podle výchozího rozvrhu, …
- **Kroky:**
  1. Klient otevře úvodní stránku a vybere službu.
  2. …
- **Očekávaný výsledek:** … (z AK a specifikace, ne z běžící aplikace)
- **Důkaz:** obrazovka potvrzení; řádek rezervace v databázi se stavem `pending`
```

## Pravidla

- **Rozsah:** identifikátory `US-nn/AKn` nebo `TK-nn/AKn` ze schválených story; každý musí v story existovat. Story v řádku `Story:` jsou ty, ze kterých dávka bere AK.
- **Odloženo:** AK těchto story, která dávka vědomě nepokrývá, s důvodem. Nepovinné, ale co není v Rozsahu ani v Odloženo, nikdo neuvidí.
- **Otázky pro zadavatele:** jen to, co rozhodne zadavatel (rozpor kódu a specifikace, chybějící pravidlo, které nejde vzít z kódu). Kde specifikace mlčí a kód je jasný, rozhoduje kód (`docs/decisions.md`, 2026-12-10) a otázka se neklade. Každá otázka musí mít odpověď, jinak kontrola neprojde. Prázdný oddíl obsahuje `Žádné.`
- **ID:** `TC-<číslo story>-<pořadí>`, v souboru jedinečné. Test v `tests/` nese ID jako tag (`@TC-05-01`).
- **AK:** jen identifikátory z Rozsahu. Každé AK z Rozsahu má aspoň jeden test case.
- **Typ:** `pozitivní`, `negativní` nebo `hraniční`.
- **Vrstva:** `E2E`, `API`, `databáze`, `kód`, `ruční` (víc hodnot oddělit čárkou; význam v `docs/strategy.md`, oddíl 5). Test case s vrstvou E2E, API nebo databáze je automatizovaný a musí mít test.
- **Kroky:** číslované, jeden krok = jedna akce uživatele nebo testu.
- **Očekávaný výsledek:** z AK a specifikace. Hodnota opsaná z běžící aplikace sem nepatří.
- **Důkaz:** co přesně výsledek dokazuje (stav stránky, odpověď serveru, řádek v databázi). Uložení dokazuje databáze nebo pohled majitelky, ne hláška klientovi.

## Schválení a uzavření dávky

1. Analyst napíše soubor, `npm run check:tc -- <soubor> --draft` projde.
2. Tomáš odpoví na otázky a soubor schválí: `npm run approve -- docs/test-cases/<soubor>`.
3. Builder napíše testy, každý test projde 3× a spadne na mutantovi. Reviewer je zkontroluje; jeho nálezy a jak se s každým naložilo zapíše hlavní relace do `docs/reviews/<soubor dávky bez .md>-tests.md` s řádkem `Otisk vstupů: <hash>` (hash vypíše `check:done`), aby bylo vidět, ke které podobě testů review patří.
4. `npm run check:done -- docs/test-cases/<soubor>` ověří celou dávku (oddíl 6, postup 2 v plánu).

Test, který padá na chybě aplikace, uzavření nebrání, když má schválený report v `docs/bugs/` (formát tam v `README.md`).
