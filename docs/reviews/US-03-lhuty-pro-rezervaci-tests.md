# Review testů: US-03 lhůty pro rezervaci

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-12 nad testy z commitu 2055161 (TC-03-01 až TC-03-20, `tests/us-03/`). Reviewer sám nic nespouštěl, vycházel z kódu a ze záznamů běhů a mutantů. Jeho text zůstal jen v konverzaci, tento soubor ho shrnuje. Kromě slabých ověření hledal i věrohodné chyby v kódu aplikace, které by testy nechytily (podnět z druhého názoru Fable 5.2 k bráně, 2026-12-12).

Hlavní relace ověřila předpoklady nálezů 1, 3 a 4:
- počítač běží v pásmu Central Europe Standard Time a `TZ` serveru nenastavuje `playwright.config.ts` ani skripty spouštění (nález 1 platí);
- `tests/us-03/cutoff.spec.ts:20, 55, 91` připravuje jen zítřek (a den D), dnešek ne; commit i běhy jsou ze soboty 12. 12. (nález 3 platí);
- `reports/mutations/US-03-AK5-sunday-sending-refused-*`: první verze „zavřená neděle zavře pondělí“ skončila „killed elsewhere“, druhá je přepsaná na „od 17:30“ (nález 4 platí).

Podle `critic.md`: vysoký nález 1 je změna soudce (`playwright.config.ts`), proto jde Tomášovi do okna s odemčenými soudci. Z ostatních se opravují tři s nejlepším poměrem přínosu a ceny (3, 4, 5). Nálezy 2 a 9 mění schválený test case a rozhoduje o nich Tomáš.

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | AK9: server běží v pásmu počítače (Praha), takže chyba, která počítá den v místním čase serveru místo v Praze, projde všemi testy. Mutanti AK9 používají UTC (`toISOString`), místní čas nepokrývají. | vysoká | čeká na Tomáše: návrh pouštět server v testech s `TZ=UTC` (změna `playwright.config.ts`, soudce). Zařadit do zadání pro okno s odemčenými soudci. |
| 2 | AK8, AK10: nabídka dnů kolem přechodu času se netestuje, jen kontrola při odeslání. Chyba „dny po 24 hodinách“ v `availability.ts:47-50` by na jaře nabídla den 91 a na podzim zdvojila den. | střední | čeká na Tomáše: doplnit do TC-03-15 a TC-03-16 krok E2E, který při hodinách X 23:30 a X 00:30 přečte nabídku dnů (90 hodnot, poslední den 90, bez duplicit). Mění schválený test case. |
| 3 | AK1, AK5, AK6, AK7: den odeslání nemá v TC-03-01 až 03 nastavenou pracovní dobu, neděle je v testech vždy zavřená. V sobotu se uzávěrka na otevřeném dni neověřila. | střední | k opravě (test-builder): připravit dnešek jako otevřený den (`{ day: today }`) v TC-03-01 až 03; pro AK5 zvážit otevřenou neděli, pokud to test case dovolí. |
| 4 | Mutanti: `expectFail` u části mutantů míří na pomocný krok; `US-03-AK5-sunday-sending-refused` byl přepsán, aby obešel předpoklad; „spills“ a „also-closes“ jsou logicky totožní. | střední | k opravě (test-builder): nový mutant s původní věrohodnou chybou „zavřená neděle zavře pondělí“ a s poctivým `expectFail` na řádku, kde test padá; duplicitu nahradit chybou z nálezu 5. Mutanty s přesunutým `expectFail` (`…AK5-cutoff-spills…`, `…AK7-winter-time…`) maže Tomáš. |
| 5 | Mutanti AK6 a AK7 „quarter-hour-early“ a „half-hour-early“ s přechodem času nesouvisí. | nízká | k opravě (test-builder): mutant „uzávěrka = půlnoc + 18 h“ (`availability.ts:56`), který se projeví jen ve dnech přechodu. |
| 6 | AK8: krok 6 TC-03-15 (den 91 v 00:00) nemá mutant. | nízká | vědomě neřešeno: krok je ověřený, chybí jen důkaz mutantem; mutant by vyžadoval změnu tvaru volání v aplikaci. |
| 7 | Hlídač minuty (50 s) nemůže zasáhnout, timeout testu je 30 s. | nízká | vědomě neřešeno: riziko nestability kolem 17:59/18:00 je podle revieweru nulové. |
| 8 | Potvrzení se ověřuje přes `toBeVisible`, ne jeho text. | nízká | vědomě neřešeno: uložení kryje kontrola databáze, text potvrzení ověřuje US-07. |
| 9 | Lhůty se ověřují jen pro místo „U nás“. | nízká | čeká na Tomáše: rozšíření test casu o „U vás doma“. |
| 10 | Krok (1) postupu B hlásí `BLOKOVÁNO` i tam, kde jde o chybu aplikace (uloženo na jiný den nebo čas). | nízká | vědomě neřešeno: test case to výslovně povoluje. |
