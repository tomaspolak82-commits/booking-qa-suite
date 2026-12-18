# Review testů: US-03 lhůty pro rezervaci

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-12 nad testy z commitu 2055161 (TC-03-01 až TC-03-20, `tests/us-03/`). Reviewer sám nic nespouštěl, vycházel z kódu a ze záznamů běhů a mutantů. Jeho text zůstal jen v konverzaci, tento soubor ho shrnuje. Kromě slabých ověření hledal i věrohodné chyby v kódu aplikace, které by testy nechytily (podnět z druhého názoru Fable 5.2 k bráně, 2026-12-12).

Hlavní relace ověřila předpoklady nálezů 1, 3 a 4:
- počítač běží v pásmu Central Europe Standard Time a `TZ` serveru nenastavuje `playwright.config.ts` ani skripty spouštění (nález 1 platí);
- `tests/us-03/cutoff.spec.ts:20, 55, 91` připravuje jen zítřek (a den D), dnešek ne; commit i běhy jsou ze soboty 12. 12. (nález 3 platí);
- `reports/mutations/US-03-AK5-sunday-sending-refused-*`: první verze „zavřená neděle zavře pondělí“ skončila „killed elsewhere“, druhá je přepsaná na „od 17:30“ (nález 4 platí).

Podle `critic.md`: vysoký nález 1 je změna soudce (`playwright.config.ts`), proto jde Tomášovi do okna s odemčenými soudci. Z ostatních se opravují tři s nejlepším poměrem přínosu a ceny (3, 4, 5). Nálezy 2 a 9 změnily schválený test case; Tomáš doplnění odsouhlasil a schválil.

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | AK9: server běží v pásmu počítače (Praha), takže chyba, která počítá den v místním čase serveru místo v Praze, projde všemi testy. Mutanti AK9 používají UTC (`toISOString`), místní čas nepokrývají. | vysoká | opraveno v údržbě soudců: `TZ: 'UTC'` ve `webServer.env` (commit 3c90644); celá sada s `TZ=UTC` 124/126, padají jen TC-05-40 a TC-05-43 na schválený BUG-001 (`reports/runs/2026-12-12T09-00-39-760Z-all`). Že proces serveru `TZ` opravdu dostal, neověřeno. |
| 2 | AK8, AK10: nabídka dnů kolem přechodu času se netestuje, jen kontrola při odeslání. Chyba „dny po 24 hodinách“ v `availability.ts:47-50` by na jaře nabídla den 91 a na podzim zdvojila den. | střední | test case doplněný (Tomáš souhlasil a schválil, commity ecd645e a 7f4d8f1): nové TC-03-21 (jaro, X 23:30) a TC-03-22 (podzim, X 00:30) čtou nabídku dnů v prohlížeči; TC-03-15 a 16 zůstaly beze změny. Opraveno (023cc12): `tests/us-03/clock-change-offered-days.spec.ts`, mutanty `US-03-AK8-offered-days-in-24-hour-steps-from-now` a `…-from-midnight`. |
| 3 | AK1, AK5, AK6, AK7: den odeslání nemá v TC-03-01 až 03 nastavenou pracovní dobu, neděle je v testech vždy zavřená. V sobotu se uzávěrka na otevřeném dni neověřila. | střední | k opravě (test-builder): připravit dnešek jako otevřený den (`{ day: today }`) v TC-03-01 až 03; pro AK5 zvážit otevřenou neděli, pokud to test case dovolí. Opraveno (023cc12) pro TC-03-01 až 03; neděle zůstává zavřená, protože TC-03-08 až 10 ji výslovně předepisují. |
| 4 | Mutanti: `expectFail` u části mutantů míří na pomocný krok; `US-03-AK5-sunday-sending-refused` byl přepsán, aby obešel předpoklad; „spills“ a „also-closes“ jsou logicky totožní. | střední | k opravě (test-builder): nový mutant s původní věrohodnou chybou „zavřená neděle zavře pondělí“ a s poctivým `expectFail` na řádku, kde test padá; duplicitu nahradit chybou z nálezu 5. Mutanty s přesunutým `expectFail` (`…AK5-cutoff-spills…`, `…AK7-winter-time…`) maže Tomáš. Opraveno (023cc12): `US-03-AK5-closed-sunday-closes-monday`; Tomáš oba přesměrované smazal (7f4d8f1). Blízká dvojice `…AK5-cutoff-also-closes-day-after-tomorrow` a `…AK5-saturday-evening-closes-monday` zůstává, smazání je na Tomášovi. |
| 5 | Mutanti AK6 a AK7 „quarter-hour-early“ a „half-hour-early“ s přechodem času nesouvisí. | nízká | k opravě (test-builder): mutant „uzávěrka = půlnoc + 18 h“ (`availability.ts:56`), který se projeví jen ve dnech přechodu. Opraveno (023cc12): `US-03-AK6-…` a `US-03-AK7-cutoff-midnight-plus-18-hours`. |
| 6 | AK8: krok 6 TC-03-15 (den 91 v 00:00) nemá mutant. | nízká | vědomě neřešeno: krok je ověřený, chybí jen důkaz mutantem; mutant by vyžadoval změnu tvaru volání v aplikaci. |
| 7 | Hlídač minuty (50 s) nemůže zasáhnout, timeout testu je 30 s. | nízká | vědomě neřešeno: riziko nestability kolem 17:59/18:00 je podle revieweru nulové. |
| 8 | Potvrzení se ověřuje přes `toBeVisible`, ne jeho text. | nízká | vědomě neřešeno: uložení kryje kontrola databáze, text potvrzení ověřuje US-07. |
| 9 | Lhůty se ověřují jen pro místo „U nás“. | nízká | test case doplněný (schváleno v 7f4d8f1): nový TC-03-23 ověřuje lhůty pro „U vás doma“. Opraveno (023cc12): `tests/us-03/home-visit-deadlines.spec.ts`, mutanty `US-03-AK3-home-visit-today-accepted` a `US-03-AK4-home-visit-day-91-accepted`. |
| 10 | Krok (1) postupu B hlásí `BLOKOVÁNO` i tam, kde jde o chybu aplikace (uloženo na jiný den nebo čas). | nízká | vědomě neřešeno: test case to výslovně povoluje. |

## Uzavření

2026-12-12 (hlavní relace):
- opravy nálezů 2, 3, 4, 5 a 9 v commitu 023cc12 (test-builder), kontrola typů `tsc --noEmit` exit 0;
- tři běhy `@US-03` 23/23 se serverem v `TZ=UTC` (`reports/runs/2026-12-12T09-32-09-763Z-_US-03`, `…09-32-54-719Z…`, `…09-33-38-869Z…`; tři běhy před změnou pásma také 23/23), sdílené page objecty: `@US-02` 32/32 (`reports/runs/2026-12-12T09-05-55-788Z-_US-02`);
- všech 29 mutantů US-03 „killed at the expected line“ s čistým během (`reports/mutations/US-03-*-2026-12-12T09-*`);
- celá sada se serverem v `TZ=UTC` (okno údržby soudců): US-03 bez pádu.

Otisk vstupů: 2fc0d019bc01d094a314bb933a781230b7d9ff4d9ca9aa423d750a41174b3974

Zbývá brána (`npm run gate`), tu pouští Tomáš.

## Review 2026-12-12 (rozdíl od 3518206, po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) nad rozdílem `3518206..c46480c`. Žádný spec soubor `tests/us-03/` se nezměnil; sdílené soubory (`support/clock-days.ts`, `support/dates.ts`, `pages/booking-page.ts`, `data/`) jen přibraly funkce pro US-04 a hlášení chybějících dat časové zóny. V testech US-03 `expectFail` nebyl, žádné ověření nezmizelo. Opravy 1, 2, 3 a 9 předchozího review platí. Všech 23 automatizovaných TC má test se svým tagem. Tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Test case (`docs/test-cases/US-03-lhuty-pro-rezervaci.md:30`) chce `BLOKOVÁNO`, když nejde ověřit den přechodu času; `support/clock-days.ts:45` od 729ed83 hlásí obyčejnou chybu (`BLOKOVÁNO` jen při chybějících datech zóny, rozhodnuto v review US-04). | nízká | vědomě neřešeno: platí novější rozhodnutí; text schváleného test casu se opraví při nejbližší úpravě schvalování (údržba soudců), aby se neztratilo schválení |
| 2 | Odstraněním mutantů zmizel nezávislý důkaz síly ověření (TC-03-15 krok 6, TC-03-18 krok 4); testy se od posledního měření (023cc12) nezměnily. | nízká | vědomě neřešeno: mutanti v této sadě nejsou (Tomáš 2026-12-12) |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: fd1c5d0717f7e46697599fc65d516b7fe9cc3769e5f4a87420e8d6d27c0b0e66

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 952b202c12bb15e4af6f79faaf1f8ad7b7109f06aa0b1152f9c84f2f0ae0e595

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 8cf3d71cacc27c7e4ebd2a1dba59219279d2fbc853cf4a297b7245ac33f087f5
