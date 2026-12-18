# Review testů: US-04 mezery mezi masážemi

Kontroloval subagent `test-reviewer` (Opus, čistý kontext) 2026-12-12 nad testy z commitu c06239d (TC-04-01 až TC-04-19, `tests/us-04/`, 19 mutantů). Reviewer sám nic nespouštěl, vycházel z kódu, test casu, `app_src` a záznamů běhů a mutantů. Jeho text zůstal jen v konverzaci, tento soubor ho shrnuje. Kromě slabých ověření hledal i věrohodné chyby v kódu aplikace, které by testy nechytily.

Reviewer potvrdil: všech 19 TC má test se svým tagem; tři běhy `@US-04` 19/19 se stejným `inputsHash` a bez opakování; všech 19 mutantů „killed at the expected line“. Vysoký nález nenašel.

Hlavní relace ověřila předpoklady nálezů 1, 2, 3, 4 a 8:
- `availability.ts:118` počítá pauzu na přesun symetricky (`input.location === "client_home" || booking.location === "client_home"`), ale žádný TC nemá dvojici „nová u nás, následující u klienta“ (nadpisy TC-04-03 až 19); chyba, která by pauzu počítala jen po návratu od klienta, by prošla (nález 1 platí);
- `playwright.config.ts` zatím `TZ` nenastavuje (nález 2 platí; změnu dělá údržba soudců podle `docs/decisions.md`, 2026-12-12);
- mutanti `US-04-AK7-pause-kept-around-block` a `US-04-AK7-travel-pause-around-block-for-every-place` mění týž řádek a ve všech testech AK7 je nová masáž u klienta, takže se chovají stejně; `expectFail` druhého míří na kontrolu nabídky (`block-without-pause.spec.ts:59`), ne na uložení (nález 3 platí);
- `US-04-AK2-pause-only-after-previous` a `US-04-AK6-home-pause-only-after-previous` mají shodný `find` i `replace` (nález 4 platí);
- `support/gaps.ts:88-89` volá `requireOnGrid` s konstantami (nález 8 platí).

Podle `critic.md`: vysoký nález není. Opravují se tři s nejlepším poměrem přínosu a ceny (3, 5, 8). Nález 1 mění schválený test case, návrh je níže a čeká na Tomáše. Nález 2 řeší údržba soudců; po ní se `@US-04/AK5` pustí znovu.

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | AK2 až AK4: chybí dvojice „nová masáž u nás, následující u klienta“. Chyba „pauza na přesun jen po návratu od klienta“ (`availability.ts:118`) projde všemi 19 testy. | střední | čeká na Tomáše: návrh TC-04-20 níže. Po schválení napíše builder test a mutant s touto chybou. |
| 2 | AK5 (TC-04-15, 16): server běží v pražském čase, takže výpočet dne v místním čase serveru (`availability.ts:119`, `sameDay`) testy nerozliší. | střední | opraveno v údržbě soudců (`TZ: 'UTC'`, commit 3c90644); tři běhy `@US-04` se serverem v UTC 19/19 (viz Uzavření). Že proces serveru `TZ` opravdu dostal, neověřeno. |
| 3 | Mutant `US-04-AK7-travel-pause-around-block-for-every-place` je duplicitní k `…pause-kept-around-block` a míří na pomocnou kontrolu nabídky; odeslání v AK7 nedokládá žádný mutant. | střední | pokus nevyšel (9ce1ab5): mutant `US-04-AK7-send-treats-block-as-booking-at-client` chybu chytil na správném ověření (uložení v TC-04-14), ale to leží v page objectu (`expectSaved`, `pages/booking-gaps.ts:83`) a Playwright hlásí pád tam, ne na řádku testu 62, takže verdikt je „killed elsewhere“. Posunout `expectFail` zakazuje pravidlo z 2026-12-11. Čeká na Tomáše: smazat tento mutant i duplicitní `…travel-pause-around-block-for-every-place`; jinak bránu shodí. |
| 4 | `…AK2-pause-only-after-previous` a `…AK6-home-pause-only-after-previous` jsou táž chyba aplikace hlídaná dvěma testy. | nízká | vědomě neřešeno: oba testy jsou různé (TC-04-04 a TC-04-17) a mutant dokládá každý z nich; různých chyb je tak 17, ne 19. |
| 5 | Odeslání v AK1, AK2 a AK5 nedokládá mutant; v AK5 chybí mutant pro konec dne. | nízká | opraveno (9ce1ab5): mutant `US-04-AK5-last-massage-at-client-needs-pause-before-closing`, „killed at the expected line“ (`first-and-last-massage.spec.ts:31`). Odeslání v AK1, AK2 a AK5 mutantem doložit nejde ze stejného důvodu jako u nálezu 3 (uložení ověřuje page object). Mutant na migraci ne: nástroj mutantů migrace neověřeně umí. |
| 6 | TC-04-06, 08, 11, 14 kontrolují nabídku po kouscích (`toContain`), Společné zásady (TC řádek 36) chtějí celý seznam. Testy se drží textu kroků, rozpor je v TC. | nízká | vědomě neřešeno: stejné rozložení dne kontrolují celým seznamem TC-04-05, 07, 10 a 13. |
| 7 | „Právě N rezervací dne“ se ověřuje nepřímo (počty podle začátku, ne celého dne). | nízká | vědomě neřešeno: odmítnutí klienti se ověřují podle jména, riziko malé. |
| 8 | `requireOnGrid('00:00', '23:00', 30)` v `support/gaps.ts:88-89` je tautologie. | nízká | opraveno (9ce1ab5): předpoklad se počítá z otevření a intervalu, které funkce nastavila. |

## Návrh TC-04-20 (nález 1, čeká na Tomáše)

Výpočet níže: služba 60 minut, rozvrh 9:00–17:00, mřížka 30 minut, pauza na přesun 30, pauza u nás 0 (Společné zásady). Nová masáž musí skončit nejpozději 11:30, aby před masáží u klienta od 12:00 zůstalo 30 minut, tedy začít nejpozději 10:30; po masáži 12:00–13:00 nejdřív 13:30. Štítek AK3 je předpoklad: AK3 mluví o masáži u nás po masáži u klienta, opačné pořadí plyne z AK2 („aspoň jedna masáž u klienta“, pauza platí před i za sousední rezervací) a z kódu (`availability.ts:69-70, 118`). Hraniční minutu 29/30 už pro následující rezervaci ověřuje TC-04-04, proto tady stačí mřížka.

```
## TC-04-20: Masáž u nás před následující masáží u klienta potřebuje pauzu na přesun

- **AK:** US-04/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** služba A; pauza na přesun 30, pauza u nás 0; klient vybírá „U nás“. V den D cizí rezervace u klienta (`client_home`, platná adresa, `pending`) od 12:00 do 13:00. V den D2 cizí rezervace u nás (`studio`, `pending`) od 12:00 do 13:00 jako protějšek, který ukáže, že pauzu způsobuje místo následující rezervace. Smysl: pauza na přesun platí i před následující masáží u klienta, ne jen po návratu od něj.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu A a den D a klikne na „Zobrazit volné časy“.
  2. Test přečte seznam nabízených časů.
  3. Test do skupiny časů doplní přepínač s hodnotou 11:00 a vybere ho, klient vyplní jméno a telefon a odešle formulář.
  4. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  5. Klient znovu načte nabídku pro „U nás“, službu A a den D (nové načtení), vybere 10:30, vyplní jméno a telefon a odešle formulář.
  6. Test počká na odpověď serverové akce na toto odeslání a načte z databáze rezervace podle jména klienta.
  7. Klient zvolí „U nás“, službu A a den D2 a klikne na „Zobrazit volné časy“.
  8. Test přečte seznam nabízených časů.
- **Očekávaný výsledek:** Den D: nabídne se právě 09:00, 09:30, 10:00, 10:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00 (11:00 až 13:00 se překrývá s masáží u klienta nebo před ní nenechá 30 minut). Podvržené 11:00 neprojde a nic se neuloží (AK3). Odeslání 10:30 projde. Den D2: obě masáže jsou u nás, pauza u nás je 0, takže se nabídne i 11:00; seznam je právě 09:00, 09:30, 10:00, 10:30, 11:00, 13:00, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00.
- **Důkaz:** seznam v kroku 2 se přesně rovná očekávanému seznamu a neobsahuje 11:00; po kroku 3 odpověď se stavem `error` a kódem `SLOT_TAKEN`, prvek s rolí `alert` s celým textem a žádné potvrzení; po kroku 4 žádný řádek s jménem klienta; po kroku 6 právě 1 řádek s jménem klienta: `status = 'pending'`, `location = 'studio'`, den D, začátek 10:30, konec 11:30 v pražském čase; seznam v kroku 8 se přesně rovná očekávanému seznamu a obsahuje 11:00
```

## Uzavření

2026-12-12 (hlavní relace):
- opravy nálezů 5 a 8 v commitu 9ce1ab5, kontrola typů `tsc --noEmit` exit 0; nález 3 čeká na Tomáše (viz tabulka);
- tři běhy `@US-04` 19/19 se serverem v `TZ=UTC` (`reports/runs/2026-12-12T09-34-23-715Z-_US-04`, `…09-35-23-394Z…`, `…09-36-23-166Z…`);
- mutanty US-04: 20 z 21 „killed at the expected line“ s čistým během (`reports/mutations/US-04-*-2026-12-12T09-*`), `US-04-AK7-send-treats-block-as-booking-at-client` „killed elsewhere“ (nález 3);
- TC-04-20 (nález 1) čeká na Tomášovo schválení, pak test a mutant.

Otisk vstupů: 2fc0d019bc01d094a314bb933a781230b7d9ff4d9ca9aa423d750a41174b3974

Zbývá brána (`npm run gate`), tu pouští Tomáš.

## Review 2026-12-12 (rozdíl od 3518206, po odstranění mutantů)

Kontroloval subagent `test-reviewer` (Sonnet, čistý kontext) nad rozdílem `3518206..c46480c`. Přibyl TC-04-20 (`studio-before-client-home.spec.ts`), kroky i ověření sedí na test case. Žádný z 13 dřívějších testů dávky se nezměnil; v nich se odstraněním mutantů nic neztratilo. Opravy 1, 2 a 8 předchozího review platí. Opravu komentáře (nález 5) udělal `test-builder`. Tři běhy ověřil `npm run check:done`.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | AK7 (TC-04-13, 14) se zkouší jen s pauzou u nás 0 a novou masáží u klienta; chyba „kolem blokace se počítá pauza u nás“ projde. | střední | vědomě neřešeno teď: mezera v test casu, ne v testu; nový TC změní schválený soubor, doplní se po změně schvalování v údržbě soudců (zapsáno v `docs/decisions.md`) |
| 2 | Počet nezrušených rezervací dne v TC-04-01 a 02 se ověřuje jen nepřímo. | nízká | vědomě neřešeno: falešnou zelenou pro AK1 nezpůsobí |
| 3 | TC-04-15, 16: u cizí rezervace se po odeslání znovu nečte `status` a `location`. | nízká | vědomě neřešeno: přepis cizí rezervace při odeslání je málo věrohodný |
| 4 | TC-04-05, 10, 13, 20 čtou zpět hodnotu, kterou test sám zapsal. | nízká | vědomě neřešeno: předepisuje to test case, nic neubírá |
| 5 | Hlavička `data/offer-times.ts` tvrdila, že soubor patří jen dávce US-02 (z review mřížky). | nízká | opraveno |

## Potvrzení po doplňku soudců běhu (2026-12-12)

Review výše platí i pro aktuální vstupy: testy dávky se nezměnily, změnili se soudci běhu a sdílená fixtura, která se v dávce nepoužívá (podrobně `docs/reviews/delta-2026-12-12-run-judges.md`). Nový test TC-04-40: `docs/reviews/US-04-mezery-mezi-masazemi-tc-04-40-tests.md`. Tři běhy na těchto vstupech prošly.

Otisk vstupů: 02d93521ffb893a0b34a563a334a1fb4bd05c116ce6a0021fe24bd62adb38fbb

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: 56635edf88b52dbff1f1f16247baf23e7b1e886e0eb1e644a0a6397a468bfef1

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: ff9b6ca39334505ef297eee243f12dbcf288d7b9e2b6bb8be2f37532aa01efcc
