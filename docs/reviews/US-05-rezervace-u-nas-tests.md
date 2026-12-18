# Review testů: US-05 rezervace U nás (jádro)

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-10 nad testy z commitu a4c02bf. Nálezy 1 a 2 ověřila hlavní relace v kódu (migrace 0010, soubory mutantů).

Opravy nálezů 1, 2, 3, 5 a 10 udělal `test-builder`. Hlavní relace je zkontrolovala čtením rozdílu v testech a v souborech mutantů: každý nový mutant nechává databázi platnou a `expectFail` míří na ověření AK. Reviewer opravenou podobu znovu nekontroloval. Tři běhy a 14 mutantů na opravené podobě ověřil `npm run check:done`.

Otisk vstupů: 2fc0d019bc01d094a314bb933a781230b7d9ff4d9ca9aa423d750a41174b3974

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Mutanti AK5 (`phone-not-normalized`, `phone-spaces-kept`) shazují test na nadpisu potvrzení, ne na ověření telefonu: databázová kontrola `bookings_phone_format` neupravený telefon odmítne. `expectFail` u `phone-spaces-kept` byl po verdiktu „killed elsewhere“ přepsán na pomocný řádek. | střední | opraveno: nový mutant mění jen telefon ve shrnutí potvrzení, databáze zůstává platná |
| 2 | Mutant pro AK2 „neuloží“ je stejná změna jako mutant AK11 a padá na nadpisu (kontrola `bookings_address_by_location`); ověření, že adresa v uloženém řádku není, nikdy nespadlo. | střední | opraveno: mutant ukládá adresu do poznámky |
| 3 | TC-05-01 až 06 mají podle test casu jedinečný telefon, testy používají pevný `777 123 456` (limit 2 rezervace na telefon). | střední | opraveno: generátor jedinečného telefonu; TC-05-07 až 09 drží telefon předepsaný test casem |
| 4 | TC-05-03/04: chybějící pole adresy v požadavku vede k pádu testu, ne k `BLOKOVÁNO`. | nízká | vědomě neřešeno: falešnou zelenou to nezpůsobí, pád se při triáži pozná podle řádku |
| 5 | TC-05-06: kontaktní odkaz se hledá jen podle role, `href` se neověřuje (odkaz by mohl vést na jiné číslo). | nízká | opraveno: lokátor svázaný s textem o zrušení, ověření `href` |
| 6 | TC-05-02: chybějící pole adresy se ověřuje podle přesného popisku. | nízká | vědomě neřešeno: odpovídá test casu; přehodnotit ve fázi 5 |
| 7 | AK11 „prázdná adresa“: žádný test nepošle u „U nás“ prázdné pole `address`. | nízká | mezera v test casu, doplnit ve fázi 5 |
| 8 | Úklid maže jen `bookings`, v `audit_log` a `booking_submissions` záznamy zůstávají. | nízká | vědomě neřešeno pro tuto dávku; řešit před testy auditního logu (US-18) |
| 9 | Volný den se odvozuje z výchozího rozvrhu, ne z databáze. | nízká | vědomě neřešeno: změna rozvrhu vede k viditelnému pádu, ne k falešné zelené |
| 10 | AK15 nemá vlastního mutanta. | nízká | opraveno: mutant měnící hlášku o přijetí |

## Review 2026-12-12 (rozdíl od d6d72fd, po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) nad rozdílem `d6d72fd..c46480c`. Spec soubory dávky se nezměnily; změnily se jen pomocníci a page objecty (rozdělení `booking-page.ts` beze změny lokátorů a textů, `TZ: 'UTC'` serveru). Žádné ověření AK nezmizelo ani nezesláblo; zmizel jen důkaz z mutantů. Opravy 1, 2, 3, 5 a 10 předchozího review platí. Opravy nálezů 1 a 2 udělal `test-builder`, hlavní relace je zkontrolovala čtením rozdílu; tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-05-01 krok 3: kontrola „potvrzení není vidět“ běžela hned po kliknutí a mohla projít na staré stránce. | nízká | opraveno: čekání na výměnu dokumentu před kontrolou |
| 2 | TC-05-05 neporovnával uložený telefon s potvrzením. | nízká | opraveno: `customerPhone` v kontrole databáze |
| 3 | TC-05-03, 04: chybějící pole `address` v požadavku vede k pádu, ne k `BLOKOVÁNO` (dřívější nález 4). | nízká | vědomě neřešeno (beze změny) |
| 4 | Žádný test nepošle u „U nás“ prázdné pole `address` (dřívější nález 7). | nízká | mezera v test casu (beze změny) |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Tři běhy na těchto vstupech prošly.

Otisk vstupů: a686b8ad8e6ceef315c10c73e44466935e5f450b0ecf9e86fdbfae059ab1e60c

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: e114bc799ec1406bc8655f95d2277a5359f94c27cefe6e2f84a00dce0a3f6342

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 7529d8618a4c57d812965bc6c94e8364d5d3a1d0627a542c187fe21f7d186938
