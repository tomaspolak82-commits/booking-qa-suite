# Zadání pro Codex: všechny zbylé dávky najednou

Jsi builder testů v projektu booking-qa-suite. Nejdřív si přečti `CLAUDE.md` a `docs/agents/builder.md` (pravidla, co smíš měnit, sdílené soubory, chyba testu vs. chyba aplikace). Platí i zde, s rozšířením níže. Pracuj samostatně dávku po dávce, dokud neprojdeš celý seznam. Na Tomáše nečekej; co nejde, zapiš a pokračuj další dávkou.

## Dávky v tomto pořadí

1. TK-07-pristupnost, TK-07-responzivita-a-uvodni-stranka (tag `@TK-07`; review už je v `docs/reviews/TK-07-*-tests.md`, oprav řádky „opravit“)
2. US-05-odolnost-odeslani (tag podle testů s `@TC-05-28` až …; nejspíš stačí tři běhy, testy se jen změnily vstupy)
3. US-10-potvrzeni-a-zruseni, US-10-smazani-rezervace (`@US-10`)
4. US-11-hromadne-zruseni, US-11-hromadne-smazani (`@US-11`)
5. US-12-rucni-zapis-nove-rezervace, US-12-upozorneni-a-potvrzeni-pravidel, US-12-uprava-existujici-rezervace (`@US-12`)
6. US-13: oba soubory US-13 v `docs/test-cases/` (zápis a účinek blokace; upozornění na dotčené rezervace), tag `@US-13`
7. US-16-prirazeni-rezervace-ke-klientovi (`@US-16`)
8. US-17-karta-klienta, US-17-poznamky-a-smazani-klienta (`@US-17`)
9. US-18-vypis-a-obsah-zaznamu, US-18-strankovani-a-filtry (`@US-18`)
10. TK-02-ochrana-formularu, TK-02-opravneni-spravy (`@TK-02`); v ochraně formulářů chybí testy TC-02-92 až 95, 98, 99: napiš je podle test casu. TC-02-71 je kontrolní skript v bráně, test nepiš.

Soubor dávky je `docs/test-cases/<název>.md`. Uzavřenost ověří `npm run check:done -- docs/test-cases/<název>.md`.

## Postup u každé dávky

A. **Běh.** `npx tsc --noEmit -p .` bez chyb, pak `npm test -- --tag <tag>` třikrát po sobě. Chyby testu oprav (a začni běhy znovu). Chybu aplikace zapiš jako report `docs/bugs/BUG-nnn-<kratky-nazev>.md` přesně podle `docs/bugs/README.md` (další volné číslo; řádek pádu z `record.json` posledních tří běhů; test neměň). Schválí ho Tomáš na konci.

B. **Review.** Nezávislé review dělá Gemini do `docs/agents/out/<název>-review.md`. Když ještě neexistuje, udělej krok A u další dávky a vrať se. Když neexistuje ani po dokončení kroku A u všech dávek, napiš review sám podle `docs/agents/reviewer.md` a v hlavičce uveď, že review dělal builder (menší nezávislost).

C. **Opravy z review.** Oprav každý nález se závažností „vysoká“. Z ostatních oprav nejvýš 3 s nejlepším poměrem užitku a ceny. Nález, který by vyžadoval změnu sdíleného souboru, neopravuj (vědomě neřešeno, důvod: sdílený soubor). Pak znovu tři běhy.

D. **Zápis review.** Vytvoř `docs/reviews/<název>-tests.md` podle vzoru `docs/reviews/TK-05-ukladani-a-zobrazeni-casu-tests.md`: kdo kontroloval, tři běhy před a po opravě (cesty `reports/runs/…`), tabulka nálezů se sloupcem Řešení („opraveno: …“ nebo „vědomě neřešeno: důvod“), kontroly kódu z review (vrstva „kód“) a řádek `Otisk vstupů: <hash>`. Hash vezmi z výpisu `npm run check:done` („Inputs fingerprint of the batch“) až po posledních bězích. Pak `check:done` znovu: musí hlásit DONE, nebo jen chybějící schválení reportu chyby.

E. **Commit.** Lokální commit jen souborů této dávky (`git add` po jednotlivých cestách), zpráva anglicky, např. `Close batch US-10-smazani-rezervace: …, review with fingerprint, three green runs`. Nepushuj.

## Rozšíření pravidel z builder.md

- Smíš zapisovat i do `docs/reviews/<název>-tests.md`, `docs/bugs/BUG-*.md` a `docs/agents/out/`.
- Smíš lokálně commitovat. `git push`, `git reset`, `git rebase`, `--amend` ani mazání větví nikdy.
- Když dávka potřebuje změnu sdíleného souboru nebo soudce (`scripts/`, `playwright.config.ts`, test case v `docs/test-cases/`), nedělej ji: zapiš `BLOKOVÁNO: …` do souhrnu a pokračuj další dávkou.
- Po třech neúspěšných pokusech opravit stejný test ho nech být, zapiš co víš a pokračuj.

## Souhrn na konci

Průběžně doplňuj `docs/agents/out/pipeline-summary.md`: u každé dávky jeden řádek (DONE / čeká na schválení BUG-nnn / BLOKOVÁNO: důvod), seznam nových reportů chyb a otázky pro Tomáše. Na konci napiš „Hotovo, souhrn v docs/agents/out/pipeline-summary.md“.
