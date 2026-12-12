# Test casy: Blokování hodin a dnů, zápis a účinek blokace

Story: US-13

## Rozsah

- US-13/AK1
- US-13/AK2
- US-13/AK3
- US-13/AK4
- US-13/AK5
- US-13/AK6
- US-13/AK7
- US-13/AK8
- US-13/AK14

## Odloženo

- US-13/AK9: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-21, TC-13-22, TC-13-30 a TC-13-31; story má 14 AK a jedna dávka by měla přes 20 test casů, proto jsou dvě podle tématu)
- US-13/AK10: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-23, TC-13-24, TC-13-28 a TC-13-29)
- US-13/AK11: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-25)
- US-13/AK12: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-26)
- US-13/AK13: dávka `docs/test-cases/US-13-upozorneni-na-dotcene-rezervace.md` (TC-13-27)

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich. Dávka navazuje na `docs/test-cases/US-08-prihlaseni-majitelky.md` (jak se pozná viditelná správa a přihlašovací formulář), `docs/test-cases/TK-02-opravneni-spravy.md` (vlastní session majitelky, kopie požadavků správy) a `docs/test-cases/US-02-nabidka-a-obsazenost.md` (jak se čte nabídka klienta a co dokazuje odmítnutí odeslání). Tady se ověřuje, co dělá majitelka: zápis a odstranění blokace, rozsah, audit. Že blokace obsazuje čas při tvorbě rezervace, ověřuje US-02 (blokace zapsaná přímo do databáze); tady je blokace zapsaná majitelkou a klientova strana se čte jen proto, aby bylo vidět účinek zápisu.

- **Majitelka.** Přihlášení ověřuje US-08. Tady si test vyrobí vlastní platnou session (řádek v `sessions`, cookie vložená do kontextu prohlížeče přes `context.addCookies`) podle oddílu „Session a cookie“ v TK-02, takže nezávisí na heslu ani na tom, zda Chromium uloží cookie `Secure` z `http://127.0.0.1`. Když se správa po vložení cookie ukáže jako přihlašovací formulář, je výsledek `BLOKOVÁNO`, ne pád. Klient je druhý kontext prohlížeče bez cookie, s vlastní adresou v `x-forwarded-for`.
- **Hodiny serveru.** Každý test nastaví fixturou `serverClock` hodiny na dnešek 12:00 pražského času (dnešek = pražský den v okamžiku začátku testu), aby výsledek nezávisel na půlnoci; výjimky jsou v TC-13-07 a TC-13-08. Hodiny se nastaví před otevřením stránky klienta i majitelky (obě čtou `new Date()` serveru) a po testu se vrátí.
- **Den D a nastavení.** Den D je první den od pozítří (z dne hodin serveru), který je podle výchozího rozvrhu otevřený 9:00–17:00 (pondělí až pátek, `app_src/migrations/0004_settings.sql`, štítek `kód`); D2 je další otevřený den po D. Test rozvrh dne ověří (`testSettings.requireOpeningHours`), při rozdílu je výsledek `BLOKOVÁNO`. Pravidla zapíše `testSettings.useRules` s výchozími hodnotami (interval 30 minut, pauza na přesun 30, pauza u nás 0, uzávěrka 18, nejzazší termín 90 dní). Služba A je aktivní, jedinečně pojmenovaná, 60 minut; klient vybírá místo „U nás“. Nabídka dne D bez blokace má proto právě 15 časů: 09:00, 09:30, … , 16:00 (mřížka po 30 minutách od otevření, služba musí skončit do 17:00).
- **Výchozí stav a úklid.** Před testem nesmí v tabulce `blocks` žádný řádek zasahovat do dnů testu (D, D2 a případně D3 = další otevřený den po D2), jinak je výsledek `BLOKOVÁNO` (test cizí řádky nemaže). Totéž platí pro rezervace: každé uložení blokace čte všechny nezrušené rezervace v jejím rozsahu (`app_src/src/modules/bookings/api.ts:505`, `db/repository.ts:39`), takže před testem nesmí v `bookings` v těchto dnech (v TC-13-17 ani ve včerejšku a dnešku) být žádná nezrušená rezervace, kterou si test nepřipravil; jinak je výsledek `BLOKOVÁNO` (cizí rezervace by místo `saved` vrátila `confirm`). Před každou akcí majitelky test zaznamená ID všech řádků `blocks` a po ní dohledá nová ID v celé tabulce, ne jen v očekávaném dni (jediný worker, takže nový řádek je vždy jeho; chybně uložená blokace v jiném dni se tak neztratí). Po testu smaže řádky podle zaznamenaných nových ID, i když test spadl. Rezervace klienta se uklízejí podle jedinečného jména jako v US-02.
- **Formulář blokace.** Stránka `/sprava/blokace` má pole „Den“, zaškrtávátko „Celý den“, pole „Od (po 5 minutách)“ a „Do (po 5 minutách)“ (`type="time"`, `step=300`, `app_src/src/app/sprava/blokace/blocks-forms.tsx:36,40`), tlačítko „Zablokovat“ a seznam „Naplánované blokace“, v něm řádek `data-testid="block-row"` s tlačítkem „Odstranit“ (přístupný název „Odstranit: <popisek blokace>“, `blocks-forms.tsx:62`). Po uložení stojí ve formuláři prvek s rolí `status` s textem „Uloženo.“ (`app_src/src/texts/cs.ts:245`, štítek `kód`: spec znění nepředepisuje).
- **Každé kliknutí, které odesílá formulář, dokládá vlastní POST a odpověď serveru.** Platí pro „Zablokovat“, „Odstranit“ i „Odeslat rezervaci“ klienta; hláška na stránce ani stav databáze kliknutí samy nedokládají. Test před kliknutím začne čekat na odpověď serverové akce právě tohoto odeslání (POST s hlavičkou `next-action`, u majitelky na `/sprava/blokace`), spáruje ji s požadavkem tohoto kliknutí, ověří HTTP 200 a podle těla vlastní výsledek: u klienta `"status":"saved"` nebo `"status":"error"` s kódem (`savedMarkers`, `refusedMarkers` v `support/replay.ts`), u majitelky stav: uloženo `"status":"saved"`, odmítnuto `"status":"error"` s kódem `"code":"…"`, dotaz `"status":"confirm"` (`refusedMarkers` a obdoba v `support/replay.ts`; tvar těla se ověří na prvním odeslání a když tělo nenese žádný ze stavů `saved`, `confirm` ani `error`, je výsledek `BLOKOVÁNO`). Tělo se stavem `error` tvar rozpoznává: je-li jeho kód jiný, než test case očekává (např. `UNEXPECTED` z `admin-actions.ts:79-83`, `INVALID_INPUT` u platného zadání), je to pád testu, ne `BLOKOVÁNO`. Odpověď, která není HTTP 200, je pád testu, ne `BLOKOVÁNO`. Hledané značky jsou jen z ASCII (tělo čtené z prohlížeče má zkomolenou diakritiku, `docs/decisions.md`, „Odpověď serverové akce čtená z prohlížeče“). Hláška z předchozího odeslání další odeslání nedokládá a stav formuláře se do příští odpovědi nemění (`useActionState` nic nemaže, `blocks-forms.tsx:14`), takže při stejném kódu a textu se v DOM nic neobjeví ani nezmění: test čeká na odpověď serveru právě tohoto odeslání a hlášku čte až po ní.
- **Co dokazuje uložení nebo neuložení blokace.** Řádek v tabulce `blocks` (`starts_at`, `ends_at`), čtený jako pražský čas (`TestBlocks.onDay`), a řádek v seznamu majitelky. Hláška „Uloženo.“ sama nestačí. Očekávané okamžiky pro kontrolu délky si test nechá spočítat PostgreSQL (`… at time zone 'Europe/Prague'`), ne aplikací.
- **Co dokazuje, že se čas klientům nenabídne.** Klient otevře úvodní stránku, zvolí „U nás“, službu A a den a klikne na „Zobrazit volné časy“; test porovná celý seznam voleb ve skupině „Čas“ s očekávaným seznamem, který píše test z pravidel (mřížka, služba do 17:00, překryv po konec blokace bez pauzy, `app_src/src/modules/bookings/domain/availability.ts:69-70,113`), ne z aplikace. Kontrolní nabídka před zápisem blokace dokazuje, že chybějící časy zmizely kvůli blokaci.
- **Co dokazuje odmítnutí odeslání klientem.** Jako v US-02: prvek s rolí `alert` s celým textem hlášky `SLOT_TAKEN` (`errorAlertText` z `data/`, `app_src/src/texts/cs.ts:440`, štítek `kód`: spec znění nepředepisuje; věcná nepřesnost hlášky u blokace je v `docs/decisions.md`, „Nálezy z kódu“), žádné potvrzení a v `bookings` žádný řádek s jedinečným jménem odeslání. Server spotřebuje řešení ALTCHA už při odmítnutí, proto si klient po každém odmítnutí načte nabídku znovu („Zobrazit volné časy“). Každé odmítnutí má protějšek, který projde.
- **Audit.** Tabulka `audit_log` se po testech neuklízí, proto se čte podle `entity_id` blokace (ID řádku v `blocks`, jedinečné) a globální počty akcí `block.created` a `block.removed` se porovnávají jako rozdíl před a po (běží jediný worker).
- **Co sada zatím nemá (jen pojmenování pro buildera).** Fixtura `testOwner` (session podle TK-02); page object blokací (formulář, seznam, tlačítko „Odstranit“ podle popisku, `status` a `alert`); v `TestBlocks` zaznamenání ID všech blokací před akcí, dohledání přírůstku (nových ID) v celé tabulce, úklid podle těchto ID a kontrola „žádná blokace ve dnech testu“; v `TestAudit` čtení řádků podle `entity_id` a počtu akcí `block.created` a `block.removed`; čtení odpovědi serverové akce odeslání formuláře majitelky a zachycení tohoto požadavku pro kopie (`CapturedSubmission` už umí vyměnit pole `date`, `from`, `to`); výpočet nejbližší budoucí poslední neděle v březnu a v říjnu (`support/dates.ts`, plánovaný pro US-03 a US-04, nesmí vzniknout dvakrát); druhý kontext prohlížeče pro klienta a druhá stránka majitelky v téže session.

## TC-13-01: Blokace 13:00–15:00 se uloží a klientům se čas v ní nenabídne

- **AK:** US-13/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D, služba A, v den D žádná blokace ani rezervace; majitelka má vlastní session.
- **Kroky:**
  1. Klient otevře nabídku dne D pro službu A (U nás) a test přečte seznam časů (kontrolní nabídka).
  2. Majitelka otevře `/sprava/blokace`, zadá den D, od 13:00, do 15:00, nezaškrtne „Celý den“ a klikne na „Zablokovat“; test vyhodnotí odpověď serveru.
  3. Test přečte řádky `blocks` ve dni D a seznam blokací majitelky.
  4. Klient klikne na „Zobrazit volné časy“ znovu a test přečte seznam časů.
- **Očekávaný výsledek:** Kontrolní nabídka má všech 15 časů. Odpověď má stav `saved`, ve formuláři je „Uloženo.“ a v seznamu je jeden řádek blokace dne D s časem 13:00–15:00. Nová nabídka má právě 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 15:00, 15:30, 16:00; časy 12:30, 13:00, 13:30, 14:00 a 14:30 chybí, protože by masáž zasáhla do blokace (AK1). Čas 12:00 (končí přesně v 13:00) a 15:00 (začíná přesně v 15:00) se nabízejí, pauza kolem blokace se nevyžaduje (R-02/AK7).
- **Důkaz:** odpověď akce (200, `saved`); `blocks`: jediný nový řádek, začátek 13:00 a konec 15:00 pražského času dne D; seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu

## TC-13-02: Odeslání rezervace na zablokovaný čas neprojde, rezervace těsně před a za blokací ano

- **AK:** US-13/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01; jedinečné jméno a telefon klienta pro každé odeslání. Klient má nabídku dne D otevřenou už před zápisem blokace.
- **Kroky:**
  1. Klient (druhý kontext) otevře nabídku dne D pro službu A (U nás) a vybere čas 13:30 (v nabídce je a je volný).
  2. Majitelka zablokuje den D od 13:00 do 15:00 a test vyhodnotí odpověď serveru (`saved`).
  3. Klient vyplní jméno a telefon a klikne na „Odeslat rezervaci“; test počká na výsledek tohoto odeslání.
  4. Klient klikne na „Zobrazit volné časy“, test ověří, že čas 14:00 v nabídce není, doplní do skupiny „Čas“ přepínač s hodnotou 14:00 (jako v US-02), vybere ho, vyplní jméno a telefon a odešle formulář. Test z požadavku tohoto kliknutí přečte pole s časem a ověří, že skutečně nese `14:00` (jinak je to pád testu, příprava podvrženého času nezabrala), a teprve potom čeká na odpověď.
  5. Klient klikne na „Zobrazit volné časy“, vybere 12:00 (končí přesně v 13:00), vyplní jméno a telefon a odešle formulář.
  6. Klient klikne na „Zobrazit volné časy“, vybere 15:00 (začíná přesně v 15:00), vyplní jméno a telefon a odešle formulář.
  7. Každé z odeslání v krocích 3 až 6 má vlastní POST a odpověď (HTTP 200; kroky 3 a 4 `"status":"error"` s kódem `SLOT_TAKEN`, kroky 5 a 6 `"status":"saved"`); test po každém odeslání načte z `bookings` rezervace podle jména klienta toho odeslání.
- **Očekávaný výsledek:** Odeslání v krocích 3 a 4 neprojde: formulář ukáže hlášku obsazeného času a nic se neuloží (AK1: odeslání na zablokovaný čas neprojde, ani s nabídkou otevřenou před blokací, ani s podvrženým časem). Odeslání v krocích 5 a 6 projde a rezervace se uloží ve stavu `pending` (štítek `kód`: spec stav po klientském odeslání nepředepisuje, `pending` plyne z kódu) na 12:00 a na 15:00.
- **Důkaz:** odpověď každého ze čtyř odeslání (200, `SLOT_TAKEN` u prvních dvou, `saved` u dalších dvou); po krocích 3 a 4 prvek s rolí `alert` s textem `SLOT_TAKEN`, žádné potvrzení, žádný řádek s jménem toho odeslání v `bookings`; po krocích 5 a 6 řádky s `status = 'pending'` a začátkem 12:00 a 15:00 pražského času; v `blocks` pořád jediná blokace 13:00–15:00

## TC-13-03: Blokace s minutami mimo celé a půl hodiny se uloží přesně a vyřadí jen časy, do kterých zasahuje

- **AK:** US-13/AK1
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01. Úsek 12:55–13:05 přechází přes hranici mřížky 13:00 a jeho minuty 55 a 05 leží na 5minutovém kroku z AK1, ale mimo celé a půl hodiny; blokace zaokrouhlená na půlhodinu směrem dovnitř (13:00–13:00 nebo 13:00–13:30) by dala jiný seznam časů; zaokrouhlení ven na 12:30–13:30 by dalo stejné tři vyřazené časy, to chytí jen řádek v `blocks` (začátek 12:55, konec 13:05).
- **Kroky:**
  1. Majitelka zablokuje den D od 12:55 do 13:05; test vyhodnotí odpověď serveru.
  2. Test přečte řádky `blocks` ve dni D.
  3. Klient otevře nabídku dne D pro službu A (U nás) a test přečte seznam časů.
- **Očekávaný výsledek:** Blokace se uloží (`saved`) přesně s časy 12:55 a 13:05, bez zaokrouhlení na půlhodinu. Nabídka má právě 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 13:30, 14:00, 14:30, 15:00, 15:30, 16:00; časy 12:00, 12:30 a 13:00 chybí, protože masáž by zasáhla do blokace (12:00 končí v 13:00, tedy po začátku blokace 12:55). Čas 13:30 a 11:30 se nabízejí.
- **Důkaz:** `blocks`: začátek 12:55 a konec 13:05 pražského času (ne 12:30, 13:00 ani 13:30); seznam voleb ve skupině „Čas“ se přesně rovná očekávanému seznamu

## TC-13-04: Čas mimo 5minutový krok se z formuláře neuloží (server ho odmítne i při vypnuté kontrole prohlížeče)

- **AK:** US-13/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D; v den D žádná blokace; počet řádků `audit_log` s akcí `block.created` před testem.
- **Kroky:**
  1. Majitelka otevře `/sprava/blokace`, zadá den D, od 13:03, do 15:00 a test přečte stav pole „Od“ v prohlížeči (`validity.stepMismatch`, platnost formuláře).
  2. Test vypne kontrolu formuláře prohlížečem (`form.noValidate = true`, mění se jen stránka v prohlížeči testu, ne aplikace), majitelka klikne na „Zablokovat“; test vyhodnotí odpověď serveru a počká na hlášku s rolí `alert`.
  3. Test přečte řádky `blocks` ve dni D a počet řádků `audit_log` s akcí `block.created`.
  4. Majitelka opraví „Od“ na 13:05, odešle znovu a test vyhodnotí odpověď serveru (kontrolní větev).
- **Očekávaný výsledek:** V kroku 1 je pole „Od“ podle prohlížeče neplatné (krok 5 minut) a formulář neplatný. V kroku 2 server blokaci odmítne: odpověď má stav `error` s kódem `INVALID_INPUT`, `alert` má celý text „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ (`app_src/src/texts/cs.ts:378`, štítek `kód`) a blokace se neuloží (AK2). V kroku 4 se tatáž blokace s časem 13:05 uloží, takže příčinou odmítnutí byl jen čas 13:03.
- **Důkaz:** odpověď akce (200, `error`, `INVALID_INPUT`), text `alert`; `blocks` po kroku 2 bez řádku, počet `block.created` beze změny; po kroku 4 jeden řádek 13:05–15:00 a počet `block.created` o jedna vyšší

## TC-13-05: Server odmítne každý čas mimo 5minutový krok a prázdný čas, a nic nezapíše

- **AK:** US-13/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** den D a D2, v obou žádná blokace. Kód: server kontroluje čas regulárním výrazem na minuty `00` až `55` po pěti (`app_src/src/modules/bookings/contracts.ts:96-100`) a odmítne ho kódem `INVALID_INPUT` (`api.ts:497-498`). Zadání je z výpisu z kódu, spec jen říká, že blokace se neuloží.
- **Kroky:**
  1. Majitelka v prohlížeči zablokuje den D2 od 13:05 do 15:00; test zachytí požadavek tohoto odeslání (adresa, `next-action`, `content-type`, `origin`, `cookie`, tělo), ověří odpověď `saved`, smaže vzniklou blokaci dne D2 a teprve potom zapíše počet řádků `audit_log` s akcí `block.created` (základ pro nulový přírůstek se měří až po tomto přípravném úspěšném zápisu, který počítadlo dokazatelně zvýšil o jedna).
  2. Test pošle kopie požadavku mimo prohlížeč s týmiž hlavičkami a adresou, vždy se dnem D a těmito hodnotami „od“ a „do“: (a) 13:03 a 15:00; (b) 13:00 a 15:03; (c) 13:07 a 15:00; (d) prázdné „od“ a 15:00; (e) 13:00 a prázdné „do“. Test u každé zkontroluje odpověď.
  3. Test přečte řádky `blocks` ve všech dnech (nová ID oproti kroku 1) a počet řádků `audit_log` s akcí `block.created`.
  4. Kontrolní větev: test pošle kopii se dnem D, od 13:05, do 15:00 a zkontroluje odpověď a `blocks`.
- **Očekávaný výsledek:** Všechny kopie (a) až (e) skončí HTTP 200 se stavem `error` a kódem `INVALID_INPUT`; blokace se neuloží (AK2: čas, který není na 5minutovém kroku, a prázdný čas se neuloží). Kontrolní kopie projde (`saved`) a uloží blokaci 13:05–15:00, takže odmítnutí mělo jen příčinu v čase.
- **Důkaz:** těla odpovědí (200, `"status":"error"`, `"code":"INVALID_INPUT"` u kopií (a) až (e), `"status":"saved"` u kontrolní); `blocks` ve dni D po kroku 2 bez řádku, po kroku 4 jeden řádek 13:05–15:00; počet `block.created` po kroku 2 beze změny

## TC-13-06: Blokace celého dne zruší nabídku celého dne a nepřeteče do jiných dnů

- **AK:** US-13/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** dny D a D2, služba A; v obou dnech žádná blokace ani rezervace.
- **Kroky:**
  1. Klient otevře nabídku dne D pro službu A (U nás) a test přečte seznam časů (kontrolní nabídka).
  2. Majitelka otevře `/sprava/blokace`, zadá den D, zaškrtne „Celý den“ (časy nevyplňuje) a klikne na „Zablokovat“; test vyhodnotí odpověď serveru.
  3. Test přečte řádky `blocks` a seznam blokací majitelky.
  4. Klient klikne na „Zobrazit volné časy“ pro den D a test přečte stránku; pak totéž pro den D2.
- **Očekávaný výsledek:** Kontrolní nabídka dne D má všech 15 časů. Odpověď má stav `saved`; v seznamu je řádek blokace dne D s textem „celý den“ (ne „00:00–00:00“). Po blokaci stránka dne D nenabízí žádný čas a ukáže větu „V tento den není volný termín.“ (spec R-12/AK2; `app_src/src/texts/cs.ts:25`). Den D2 dál nabízí všech 15 časů (blokace nezasáhla další otevřený den; D2 nemusí být den hned po D, např. po pátku je to pondělí, přetečení do dne D+1 proto dokládá řádek v `blocks`).
- **Důkaz:** odpověď akce (200, `saved`); `blocks`: jediný nový řádek, `starts_at` a `ends_at` rovné půlnocím dne D a D+1 v pražském čase podle výpočtu PostgreSQL (rozdíl 24 hodin); seznam voleb dne D prázdný a věta o volném termínu; seznam voleb dne D2 se rovná 15 očekávaným časům

## TC-13-07: Blokace celého dne v den jarní změny času (23 hodin) pokryje celý den a nepřeteče do dalšího

- **AK:** US-13/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Y je nejbližší budoucí poslední neděle v březnu (u nás se na jaře přeskakuje ze 2:00 na 3:00); test den vypočte a ověří jako v `docs/test-cases/US-04-mrizka-zacatku.md` („Den přechodu a kontrolní den“): Y je neděle a pražský posun od UTC v sobotu před ním (12:00) se liší o hodinu od posunu v pondělí po něm (12:00); jinak `BLOKOVÁNO`, ne chyba aplikace. Hodiny serveru jsou na Y minus 10 dní 12:00 pražského času (`pragueInstant`), takže Y i Y+1 (pondělí) jsou v nabídce dnů. Test zapíše neděli Y a pondělí Y+1 jako otevřené od 00:00 do 24:00 (`testSettings.setWeekday`, po testu se vrátí); v obou dnech žádná blokace ani rezervace. Úplné datum se nikde nepíše natvrdo.
- **Kroky:**
  1. Klient otevře nabídku dne Y pro službu A (U nás) a test přečte seznam časů (kontrolní nabídka).
  2. Majitelka zablokuje celý den Y („Celý den“) a test vyhodnotí odpověď serveru.
  3. Test přečte řádek v `blocks` a seznam blokací majitelky.
  4. Klient klikne na „Zobrazit volné časy“ pro den Y a test přečte stránku; pak totéž pro den Y+1.
- **Očekávaný výsledek:** Kontrolní nabídka dne Y (otevřeno 00:00–24:00, služba 60 minut, krok 30 minut) má právě 45 časů: 00:00, 00:30, 01:00, 01:30 a 03:00 až 23:00 po půlhodinách; 02:00 a 02:30 chybí, protože tyto časy se přeskakují (R-16/AK4; seznam spočítal test z pravidel, `app_src/src/modules/bookings/domain/availability.ts:61-66,94-108,154`). Blokace se uloží (`saved`) a v seznamu je „celý den“. Po blokaci den Y nenabízí žádný čas (AK3: pokryje celý pražský den, i když má 23 hodin) a ukáže větu „V tento den není volný termín.“. Den Y+1 (obyčejný den) nabízí právě 47 časů 00:00 až 23:00 po půlhodinách, celý seznam, i s 00:00 a 00:30: blokace nezasáhla do pondělí.
- **Důkaz:** `blocks`: jediný nový řádek, `ends_at - starts_at` je přesně 23 hodin a `ends_at` je pražská půlnoc začátku dne Y+1 podle výpočtu PostgreSQL; kontrolní nabídka dne Y se přesně rovná 45 očekávaným časům, prázdný den Y s větou o volném termínu, nabídka dne Y+1 se přesně rovná 47 očekávaným časům

## TC-13-08: Blokace celého dne v den podzimní změny času (25 hodin) pokryje i poslední hodinu dne

- **AK:** US-13/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Y je nejbližší budoucí poslední neděle v říjnu (na podzim se ze 3:00 vrací na 2:00, den má 25 hodin); ověření dne, hodiny serveru (Y minus 10 dní 12:00) i otevření neděle Y od 00:00 do 24:00 jako v TC-13-07. V den Y žádná blokace ani rezervace.
- **Kroky:**
  1. Klient otevře nabídku dne Y pro službu A (U nás) a test přečte seznam časů (kontrolní nabídka).
  2. Majitelka zablokuje celý den Y a test vyhodnotí odpověď serveru.
  3. Test přečte řádek v `blocks` a seznam blokací majitelky.
  4. Klient klikne na „Zobrazit volné časy“ pro den Y a test přečte stránku.
- **Očekávaný výsledek:** Kontrolní nabídka dne Y (otevřeno 00:00–24:00, služba 60 minut, krok 30 minut) má právě 45 časů: 00:00, 00:30, 01:00, 01:30 a 03:00 až 23:00 po půlhodinách; 02:00 a 02:30 chybí, protože tyto časy se opakují (R-16/AK4; seznam spočítal test z pravidel, `availability.ts:61-66,94-108,154`). Blokace se uloží a v seznamu je „celý den“. Po blokaci den Y nenabízí žádný čas, tedy ani 23:00 v poslední hodině dne (jen ten čas by zůstal nabídnutý při chybné 24hodinové blokaci; 22:30 by do ní zasahoval také) (AK3: pokryje celý pražský den, i když má 25 hodin); stránka ukáže větu „V tento den není volný termín.“.
- **Důkaz:** `blocks`: jediný nový řádek, `ends_at - starts_at` je přesně 25 hodin a `ends_at` je pražská půlnoc začátku dne po Y podle výpočtu PostgreSQL; kontrolní nabídka dne Y se přesně rovná 45 očekávaným časům, prázdný den Y s větou o volném termínu

## TC-13-09: Po odstranění blokace se čas znovu nabízí a projde odeslání

- **AK:** US-13/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01; jedinečné jméno a telefon klienta.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00 a test vyhodnotí odpověď serveru.
  2. Klient otevře nabídku dne D pro službu A (U nás) a test přečte seznam časů (kontrola, že blokace platí).
  3. Majitelka v seznamu blokací klikne u řádku blokace na „Odstranit“ (název „Odstranit: <popisek>“); test vyhodnotí odpověď serveru.
  4. Test přečte řádky `blocks` ve dni D a seznam blokací majitelky.
  5. Klient klikne na „Zobrazit volné časy“, test přečte seznam časů, klient vybere 13:00, vyplní jméno a telefon a odešle formulář.
  6. Test vyhodnotí odpověď na vlastní POST tohoto odeslání (HTTP 200, `"status":"saved"`) a načte z `bookings` rezervace podle jména klienta.
- **Očekávaný výsledek:** V kroku 2 chybí časy 12:30 až 14:30. Odstranění vrátí `saved`, řádek z seznamu zmizí. Nová nabídka má všech 15 časů (AK4: čas se znovu nabízí). Odeslání na 13:00 projde a rezervace se uloží ve stavu `pending` (štítek `kód`: stav po klientském odeslání spec nepředepisuje) na 13:00.
- **Důkaz:** odpověď akce odstranění (200, `saved`); `blocks` ve dni D bez řádku; seznam voleb se po kroku 5 rovná 15 očekávaným časům; řádek v `bookings` s `status = 'pending'` a začátkem 13:00 pražského času

## TC-13-10: Opakované odstranění téže blokace skončí chybou, nic dalšího se neodstraní a audit se nezdvojí

- **AK:** US-13/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01. Kód: odstranění neexistující blokace vrací `BLOCK_NOT_FOUND` a nezapíše audit (`app_src/src/modules/settings/api.ts:79-81`), text hlášky `app_src/src/texts/cs.ts:406` (štítek `kód`; spec o tomto případu mlčí). Hlášku „Blokace už neexistuje.“ test jako výsledek nevyžaduje: `removeBlockAction` po každé odpovědi, i chybové, obnoví stránky správy (`admin-actions.ts:253-258`, `revalidatePath`, Next.js vrací nový strom v téže odpovědi), seznam se bez X vykreslí znovu a `<li key=X>` s formulářem a hláškou (`blocks-section.tsx:33`, `blocks-forms.tsx:60`) se podle kódu odmontuje dřív, než by hláška byla vidět (neověřeno za běhu; builder to může ověřit a vést jako nález nízké závažnosti, ne jako pád testu). Test zapíše přes formulář dvě blokace dne D: X od 13:00 do 15:00 a Y od 09:00 do 10:00.
- **Kroky:**
  1. Majitelka otevře `/sprava/blokace` ve dvou stránkách téže session (A a B); v obou je vidět blokace X i Y.
  2. Na stránce A majitelka klikne u blokace X na „Odstranit“; test vyhodnotí odpověď serveru.
  3. Na stránce B (zastaralý seznam, blokace X je v něm pořád) majitelka klikne u blokace X na „Odstranit“; test vyhodnotí odpověď serveru. Hlášku s rolí `alert` test nečeká (viz předpoklady).
  4. Test počká, až řádek blokace X zmizí ze seznamu na stránce B, a přečte řádky `blocks` ve dni D a řádky `audit_log` obou blokací podle `entity_id`.
- **Očekávaný výsledek:** Krok 2 vrátí `saved`. Krok 3 vrátí stav `error` s kódem `BLOCK_NOT_FOUND`. Stránka B po odpovědi ukáže už jen blokaci Y. V `blocks` zůstane jen blokace Y (09:00–10:00); chybné odstranění nezasáhlo cizí blokaci.
- **Důkaz:** odpovědi akcí (200; `saved`, potom `error` s `BLOCK_NOT_FOUND`); `blocks`: jediný řádek Y; `audit_log`: pro X právě jeden řádek `block.created` a právě jeden `block.removed` (druhé odstranění nezapsalo nic), pro Y jeden `block.created` a žádný `block.removed`

## TC-13-11: Překrývající se blokace: po odstranění první zůstane čas druhé blokován, po odstranění obou ne

- **AK:** US-13/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01. Blokace B1 je 13:00–15:00 a B2 14:00–16:00 (obě dne D, uložené majitelkou přes formulář; že se překrývající blokace uloží, ověřuje TC-13-15).
- **Kroky:**
  1. Majitelka zapíše B1 a pak B2; test u obou vyhodnotí odpověď serveru.
  2. Klient otevře nabídku dne D pro službu A (U nás) a test přečte seznam časů.
  3. Majitelka odstraní B1 (tlačítko „Odstranit: …13:00–15:00“); test vyhodnotí odpověď serveru a přečte řádky `blocks`.
  4. Klient klikne na „Zobrazit volné časy“ a test přečte seznam časů.
  5. Majitelka odstraní B2; test vyhodnotí odpověď serveru a přečte řádky `blocks`.
  6. Klient klikne na „Zobrazit volné časy“ a test přečte seznam časů.
- **Očekávaný výsledek:** Po kroku 1 nabídka (krok 2) má právě 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 16:00 (12:30 až 15:30 se překrývají s B1 nebo B2). Po odstranění B1 zůstane jen B2 14:00–16:00: nabídka má právě 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 16:00; časy 13:30 až 15:30 chybí; 13:30 až 14:30 dřív kryly obě blokace, 15:00 a 15:30 kryje jen B2 (AK5: čas druhé blokace zůstane nenabízený). Po odstranění obou má nabídka všech 15 časů.
- **Důkaz:** `blocks` po kroku 3: jediný řádek 14:00–16:00; po kroku 5 žádný; seznamy voleb po krocích 2, 4 a 6 se přesně rovnají očekávaným seznamům

## TC-13-12: Překrývající se blokace: po odstranění druhé zůstane čas první blokován

- **AK:** US-13/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-11 (B1 13:00–15:00, B2 14:00–16:00), jen se odstraňují v opačném pořadí; jiné pořadí by odhalilo, že aplikace při odstranění „uvolní“ čas podle začátku nebo konce místo podle toho, co kryje druhá blokace.
- **Kroky:**
  1. Majitelka zapíše B1 a pak B2; test u obou vyhodnotí odpověď serveru.
  2. Majitelka odstraní B2 (tlačítko „Odstranit: …14:00–16:00“); test vyhodnotí odpověď serveru a přečte řádky `blocks`.
  3. Klient otevře nabídku dne D pro službu A (U nás) a test přečte seznam časů.
  4. Majitelka odstraní B1; test vyhodnotí odpověď serveru a přečte řádky `blocks`.
  5. Klient klikne na „Zobrazit volné časy“ a test přečte seznam časů.
- **Očekávaný výsledek:** Po odstranění B2 zůstane B1 13:00–15:00 a nabídka má právě 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 15:00, 15:30, 16:00 (časy 12:30 až 14:30 chybí; časy 15:00 a 15:30, které dřív kryla B2, se nabízejí). Po odstranění obou má nabídka všech 15 časů.
- **Důkaz:** `blocks` po kroku 2: jediný řádek 13:00–15:00; po kroku 4 žádný; seznamy voleb po krocích 3 a 5 se přesně rovnají očekávaným seznamům

## TC-13-13: Vytvoření i odstranění blokace se zapíše do auditního logu

- **AK:** US-13/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01; počty řádků `audit_log` s akcemi `block.created` a `block.removed` před testem. Kód: audit se zapisuje se změnou a obsahuje začátek a konec jako ISO čas (`app_src/src/modules/settings/api.ts:68-74,82-88`), text akcí „Blokace přidána“ a „Blokace odstraněna“ je v `app_src/src/texts/cs.ts:318-319`.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00; test vyhodnotí odpověď serveru, přečte ID řádku v `blocks` a řádky `audit_log` podle tohoto ID.
  2. Majitelka otevře stránku auditu (`/sprava/audit`), v poli „Typ záznamu“ zvolí „Blokace přidána“, klikne na „Zobrazit“ a test přečte první řádek výpisu (`data-testid="audit-row"`, nejnovější nahoře).
  3. Majitelka odstraní blokaci; test vyhodnotí odpověď serveru a přečte řádky `audit_log` podle téhož ID.
  4. Majitelka zvolí v auditu typ „Blokace odstraněna“, klikne na „Zobrazit“ a test přečte první řádek výpisu.
- **Očekávaný výsledek:** Po kroku 1 je v `audit_log` právě jeden řádek `block.created` této blokace, `actor = 'owner'`, bez hodnoty „před“, s hodnotou „po“ obsahující začátek a konec rovné 13:00 a 15:00 dne D v pražském čase; `block.removed` zatím není. První řádek výpisu v kroku 2 je „Blokace přidána“, kdo „majitelka“, ve změně začátek s dnem D a 13:00 a konec s 15:00. Po kroku 3 přibude právě jeden řádek `block.removed` téhož ID, `actor = 'owner'`, s hodnotou „před“ shodnou s původním rozsahem a bez hodnoty „po“. První řádek výpisu v kroku 4 je „Blokace odstraněna“, majitelka, se stejným začátkem a koncem (AK6: obě akce se zapíšou).
- **Důkaz:** `audit_log`: řádky podle `entity_id` (akce, `actor`, `before`, `after` porovnané s časy spočítanými PostgreSQL), počty `block.created` a `block.removed` se každý zvýšily přesně o jedna; první řádky výpisu auditu na stránce majitelky

## TC-13-14: Blokace s koncem před začátkem nebo se stejným koncem se neuloží, o 5 minut delší ano

- **AK:** US-13/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** den D, v den D žádná blokace; počet řádků `audit_log` s akcí `block.created` před testem. Kód: kód chyby `BLOCK_ENDS_BEFORE_START` (`app_src/src/modules/bookings/domain/prague-time.ts:70`), hláška „Blokace musí končit později, než začíná.“ (`app_src/src/texts/cs.ts:405`, štítek `kód`: spec znění nepředepisuje). Oba časy jsou platné na 5minutovém kroku, takže prohlížeč formulář pustí.
- **Kroky:**
  1. Majitelka zadá den D, od 15:00, do 13:00 a klikne na „Zablokovat“; test vyhodnotí odpověď serveru a počká na hlášku s rolí `alert`.
  2. Test přečte řádky `blocks` ve dni D.
  3. Majitelka změní „Od“ na 13:00 a „Do“ na 13:00 a odešle znovu; test vyhodnotí odpověď serveru (kód i text hlášky jsou stejné jako v kroku 1 a `alert` v DOM zůstává, takže nové odeslání dokládá jen odpověď).
  4. Test přečte řádky `blocks` ve dni D a počet `block.created`.
  5. Kontrolní větev: majitelka změní „Do“ na 13:05 a odešle znovu; test vyhodnotí odpověď serveru a přečte `blocks`.
- **Očekávaný výsledek:** Kroky 1 a 3 skončí stavem `error` s kódem `BLOCK_ENDS_BEFORE_START` a hláškou „Blokace musí končit později, než začíná.“; nic se neuloží (AK7). Krok 5 blokaci 13:00–13:05 uloží (konec o 5 minut později, nejmenší krok), takže příčinou odmítnutí byl jen konec.
- **Důkaz:** odpovědi akcí (200, `error`, `BLOCK_ENDS_BEFORE_START`; potom `saved`); `blocks` po krocích 2 a 4 bez řádku, po kroku 5 jeden řádek 13:00–13:05; počet `block.created` po kroku 4 beze změny, po kroku 5 vyšší o jedna

## TC-13-15: Blokace, která se překrývá s jinou blokací, se uloží

- **AK:** US-13/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01. Spec M-5/AK2: blokace se smějí překrývat navzájem.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00; test vyhodnotí odpověď serveru.
  2. Majitelka zablokuje den D od 14:00 do 16:00 (překryv 14:00–15:00); test vyhodnotí odpověď serveru a ověří, že se neukázalo žádné upozornění ani chyba.
  3. Test přečte řádky `blocks` ve dni D a seznam blokací majitelky.
- **Očekávaný výsledek:** Obě odeslání vrátí stav `saved`, ve formuláři je „Uloženo.“, žádný `alert`. V `blocks` jsou dvě blokace, 13:00–15:00 a 14:00–16:00, a v seznamu dva řádky (AK8: blokace se uloží).
- **Důkaz:** odpovědi akcí (200, `saved` obě); `blocks` ve dni D: právě dva nové řádky s uvedenými časy

## TC-13-16: Shodná, vnořená a navazující blokace se uloží také

- **AK:** US-13/AK8
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-13-01. Kód: tabulka ani aplikace nehlídají překryv blokací, jen konec po začátku (`app_src/migrations/0004_settings.sql:5`, `app_src/src/modules/settings/api.ts:65`), takže ani úplné překrytí nesmí vadit.
- **Kroky:**
  1. Majitelka zablokuje den D od 13:00 do 15:00; test vyhodnotí odpověď serveru.
  2. Majitelka zablokuje den D od 13:00 do 15:00 podruhé (shodný rozsah); test vyhodnotí odpověď serveru.
  3. Majitelka zablokuje den D od 13:30 do 14:30 (celá uvnitř první); test vyhodnotí odpověď serveru.
  4. Majitelka zablokuje den D od 15:00 do 16:00 (začíná přesně tam, kde první končí); test vyhodnotí odpověď serveru.
  5. Test přečte řádky `blocks` ve dni D.
- **Očekávaný výsledek:** Všechna čtyři odeslání vrátí `saved`. V `blocks` jsou čtyři řádky: dvakrát 13:00–15:00, 13:30–14:30 a 15:00–16:00 (AK8).
- **Důkaz:** odpovědi akcí (200, `saved` všechny); `blocks` ve dni D: čtyři nové řádky s uvedenými časy

## TC-13-17: Blokace dne a úseku v minulosti se uloží

- **AK:** US-13/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** hodiny serveru dnešek 12:00; ve včerejším dnu a ve dnešních hodinách 10:00–11:00 žádná blokace (jinak `BLOKOVÁNO`). Kód: aplikace datum blokace nekontroluje (`app_src/src/modules/bookings/api.ts:497-518`) a seznam majitelky ukazuje jen blokace, které ještě neskončily (`api.ts:539`), takže uloženou minulou blokaci majitelka v seznamu nenajde (nález v `docs/decisions.md`, „Nálezy z kódu“); test to jako požadované chování nezapisuje a řádky nacházejí a mažou se v databázi.
- **Kroky:**
  1. Majitelka zablokuje celý včerejší den (den −1 od dneška v pražském čase); test vyhodnotí odpověď serveru.
  2. Majitelka zablokuje dnešní den od 10:00 do 11:00 (před hodinami serveru 12:00); test vyhodnotí odpověď serveru.
  3. Test přečte řádky `blocks` včerejšího a dnešního dne a řádky `audit_log` podle ID těchto blokací.
- **Očekávaný výsledek:** Obě odeslání vrátí stav `saved` a ve formuláři je „Uloženo.“ (AK14: blokace dne i úseku v minulosti se uloží). V `blocks` je včerejší blokace od půlnoci do půlnoci a dnešní 10:00–11:00.
- **Důkaz:** odpovědi akcí (200, `saved` obě); `blocks`: dva nové řádky s uvedenými časy (půlnoc až půlnoc pražského času spočítaná PostgreSQL u včerejška); u každého jeden řádek `block.created` v `audit_log`

## TC-13-18: Blokace přes půlnoc v témže dni se neuloží: 23:55–00:00 pro server končí před začátkem, 23:55–24:00 server nepřijme

- **AK:** US-13/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** dny D a D2, v obou žádná blokace. Kód (ověřeno čtením): „do“ 00:00 se v témže dni počítá jako půlnoc na začátku dne D, tedy před začátkem 23:55, a skončí `BLOCK_ENDS_BEFORE_START` (`app_src/src/modules/bookings/domain/prague-time.ts:63-70`, `app_src/src/modules/bookings/api.ts:499-500`); hodnota „24:00“ neprojde výrazem pro čas, který končí na 23:55 (`contracts.ts:96`), a skončí `INVALID_INPUT` už při kontrole vstupu (`api.ts:497-498`). Spec o půlnoci mlčí, AK7 říká jen „konec před začátkem“ (štítek `kód`).
- **Kroky:**
  1. Majitelka v prohlížeči zablokuje den D2 od 13:05 do 15:00; test zachytí požadavek, ověří odpověď `saved`, smaže vzniklou blokaci a teprve potom zapíše počet řádků `audit_log` s akcí `block.created` a ID všech blokací.
  2. Majitelka zadá den D, od 23:55, do 00:00 (obě hodnoty prohlížeč pustí) a klikne na „Zablokovat“; test vyhodnotí odpověď serveru a počká na hlášku s rolí `alert`.
  3. Test pošle mimo prohlížeč kopii zachyceného požadavku z kroku 1 se dnem D, od 23:55 a do 24:00 a zkontroluje, že odeslané tělo skutečně nese `24:00`.
  4. Test přečte řádky `blocks` (nová ID oproti kroku 1 v celé tabulce) a počet `block.created`.
  5. Kontrolní větev: test pošle mimo prohlížeč kopii téhož zachyceného požadavku z kroku 1 se dnem D, od 23:50 a do 23:55 (jen tyto dvě hodnoty a den se liší od kroku 3) a zkontroluje odpověď.
  6. Test přečte řádky `blocks` (nová ID oproti kroku 1) a počet `block.created`.
- **Očekávaný výsledek:** Krok 2 skončí stavem `error` s kódem `BLOCK_ENDS_BEFORE_START` a hláškou „Blokace musí končit později, než začíná.“. Krok 3 skončí HTTP 200, stavem `error` a kódem `INVALID_INPUT`. Nic se neuloží a audit se nezmění (AK7: konec před začátkem se neuloží). Kontrolní kopie z kroku 5 projde (`saved`) a uloží blokaci 23:50–23:55 dne D, takže odmítnutí v kroku 3 mělo příčinu jen v hodnotě `24:00`, ne v poškozené kopii.
- **Důkaz:** odpovědi akcí (200, `BLOCK_ENDS_BEFORE_START`; 200, `INVALID_INPUT`; 200, `saved`); `blocks` po kroku 4 bez nového řádku, počet `block.created` beze změny oproti kroku 1; po kroku 6 jediný nový řádek 23:50–23:55 pražského času dne D a počet `block.created` vyšší o jedna
