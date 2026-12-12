# Test casy: Hromadné smazání zrušených rezervací ve dnech

Story: US-11

## Rozsah

- US-11/AK6
- US-11/AK7
- US-11/AK8
- US-11/AK9
- US-11/AK10
- US-11/AK11
- US-11/AK12
- US-11/AK13
- US-11/AK14
- US-11/AK15
- US-11/AK16
- US-11/AK17

## Odloženo

- US-11/AK1: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK2: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK3: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK4: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK5: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`
- US-11/AK18: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md`

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže. Dávka přebírá beze změny Společné zásady z `docs/test-cases/US-11-hromadne-zruseni.md` (stránka a prvky, dva kroky a otisk, co operace zasáhne, blok dnů a cizí data, čas, data a značení, čtení stavu, důkaz uložení, odpověď, která není očekávaná, selhání zápisu auditu a samotné změny řádku, úklid, pomocníci pro buildera) a tím i zásady US-10. Tady jsou jen doplňky a odchylky.

- **Formulář smazání.** „Smazat zrušené rezervace natrvalo“ (`delete-range-form.tsx`): pole „První den“ a „Poslední den“ (uvnitř formuláře, proto se hledají podle názvu formuláře), vysvětlující věta (`texts.admin.deleteRange.safety`) je na stránce vždy, tlačítko „Ukázat zrušené rezervace“ a po prvním kroku „Smazat natrvalo“. Texty z `data/` (zdroj `app_src/src/texts/cs.ts:179-198`, štítek `kód`): „Natrvalo smažete tyto zrušené rezervace:“, „Počet rezervací: N“, „Smazání nejde vrátit. Smaže všechny najednou, nebo žádnou. V auditu zůstane jen datum a čas.“, „Smazáno natrvalo:“, „Ve vybraných dnech není žádná zrušená rezervace.“ a věta o nezrušených (jednotné číslo, 2 až 4, 5 a víc: `cs.ts:191-195`, nadpis obsahuje počet a důvod „Z bezpečnostních důvodů je nejdřív zrušte formulářem výše, potom je smažete“) s dovětkem „Tyto rezervace smazání nezmění.“
- **Co smazání zasáhne (kód, `api.ts:813-851`, `repository.ts:45-59`).** Rezervace, které v rozmezí začínají (půlnoc prvního dne včetně, půlnoc po posledním dni ne), v jakémkoli stavu. Zrušené jsou ke smazání; čekající a potvrzené se jen vypíšou ve varování a nikdy se nesmažou (`api.ts:831-832`). Otisk (`api.ts:835`) je text `JSON.stringify({operation: "deleteRange", first, last, bookings: [[id, verze], …]})` jen se zrušenými rezervacemi; nezrušené v něm nejsou. První krok vrací obojí (seznam i nezrušené, `api.ts:836`). Když ve dnech není žádná zrušená rezervace, server otisk nezkoumá a vrátí `saved` s prázdným seznamem (`api.ts:834`); to je i odpověď na druhé odeslání téhož potvrzení po provedení.
- **Mazání a audit (kód, `api.ts:838-848`).** Zrušené se mažou po jedné v pořadí začátku a `id`, každé s vlastním záznamem `booking.deleted` (`actor = 'owner'`, `entity_id` = `id` smazané rezervace, `before` s klíči `status`, `startsAt` jako ISO, `location`, `serviceName`, `after` = null); celé v jedné transakci. Databáze dovolí v záznamu rezervace jen známé klíče s textovými hodnotami a odmítne jméno, telefon, adresu a poznámku (US-10, Společné zásady; obsah záznamů jako vlastnost patří TK-06, tady se ověřuje, že osobní údaje testu v záznamu nejsou). Selhání auditu při smazání se vyvolá pravidlem podle `entity_id` (po smazání už řádek `bookings` ve spouštěči neexistuje, pravidlo podle jména by nezabralo).
- **Blok dnů.** Blok test casu `TC-11-nn` je 14 dní od dne 100 + 14·nn od dneška, X leží ve dni 100 + 14·nn + 3 a kola začínají ve dni X + 4·(k − 1), stejně jako v první dávce (číslo nn je jedinečné v obou dávkách, bloky se tedy nekříží); dny „v minulosti“ (TC-11-23) leží 10 až 20 dní před dneškem. Dny přechodu času, zimní a letní den a pojistky jako v první dávce. Všechny zápisy a čtení jsou z `support/` a z fixtur; mazání, které provádí aplikace, se týká jen vlastních rezervací a kontrola prázdného bloku jí předchází (jinak `BLOKOVÁNO`).
- **Doplnění k zásadám první dávky (platí pro všechny test casy této dávky).** Kontrola cizích dat pokrývá sjednocení všech odeslaných rozsahů, zvětšené o sousední den na každé straně, a termíny pomocných rezervací, které test zapíše až po zobrazení seznamu (u test casů, kde se rozsah mění, je to uvedeno). Odchylka seznamu od vlastních rezervací před potvrzením zastaví test: `BLOKOVÁNO` jen když cizí položku doloží databáze, jinak je to pád testu (chybný výběr aplikace). Odpovědi se čtou jako strukturovaný výsledek (`status`, `affected`, `done`, `kept`, `fingerprint`; `admin-actions.ts:83-87, 296-305`) spárovaný s konkrétním POST; věty „odpověď s `"status":"…"`“ níže znamenají tento výsledek. Dočasný spouštěč je nový druh zásahu do testovací databáze, schválený Tomášem 2026-12-12 (první dávka).
- **Zrušená rezervace.** Příprava zapisuje zrušenou rezervaci přímo s `cancelled_by = 'owner'`; zrušené se smějí překrývat s jinými rezervacemi. U „P“ a „C“ (nezrušené) platí zákaz překryvu.

## TC-11-21: Výběr jednoho dne ukáže počet a seznam zrušených rezervací, které v něm začínají, a zeptá se

- **AK:** US-11/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; zrušené „Z1“ 09:00 až 10:00 u nás a „Z2“ 11:00 až 12:00 u klienta doma (adresa), čekající „P“ 13:00 až 14:00 a potvrzená „C“ 15:00 až 16:00 téhož dne; zrušená „Zd“ dne X-1 10:00 až 11:00 a zrušená „Zn“ dne X+1 10:00 až 11:00 (jiné dny).
- **Kroky:**
  1. Test přečte stav všech šesti rezervací.
  2. Majitelka otevře `/sprava/zrusit-dny`; test ověří, že ve formuláři „Smazat zrušené rezervace natrvalo“ je tlačítko „Ukázat zrušené rezervace“ a ještě není „Smazat natrvalo“.
  3. Majitelka vyplní „První den“ dnem X, „Poslední den“ nechá prázdné, test začne čekat na odpověď akce a majitelka klikne na „Ukázat zrušené rezervace“.
  4. Test vyhodnotí odpověď (HTTP 200, `"status":"confirm"`, otisk) a počká na „Počet rezervací: 2“.
  5. Test přečte seznam mazaných rezervací ve formuláři a stav všech šesti rezervací.
  6. Majitelka otevře jinou stránku správy a vrátí se; test ověří, že formulář je prázdný a „Smazat natrvalo“ není.
  7. Test přečte stav všech šesti rezervací.
- **Očekávaný výsledek:** Aplikace ukáže počet a seznam zrušených rezervací dne a zeptá se (tlačítko „Smazat natrvalo“); do potvrzení se nic nesmaže (AK6). Seznam mazaných obsahuje Z1 a Z2 se jménem a telefonem, neobsahuje P ani C (ty jsou jen ve varování, TC-11-26) ani zrušené jiných dnů.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"confirm"`, otiskem s operací smazání, dnem X a právě dvěma rezervacemi (Z1 a Z2 ve verzi 1); krok 5: počet 2, položky Z1 a Z2, ani jedno jméno P, C, Zd, Zn v seznamu mazaných; všechny rezervace existují beze změny; krok 7: stejně, žádný záznam `audit_log` žádné z nich

## TC-11-22: Rozmezí dní ukáže zrušené rezervace všech dnů v rozmezí

- **AK:** US-11/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, rozmezí X až X+2; zrušené „Z1“ dne X 09:00 až 10:00, „Z2“ dne X+1 11:00 až 12:00, „Z3“ dne X+2 14:00 až 15:00; mimo rozmezí zrušené „Zd“ dne X-1 10:00 až 11:00 a „Ze“ dne X+3 10:00 až 11:00.
- **Kroky:**
  1. Test přečte stav všech pěti rezervací.
  2. Majitelka vyplní „První den“ dnem X a „Poslední den“ dnem X+2, test začne čekat na odpověď akce a majitelka klikne na „Ukázat zrušené rezervace“.
  3. Test vyhodnotí odpověď a přečte počet a seznam.
  4. Test přečte stav všech pěti rezervací.
- **Očekávaný výsledek:** Seznam obsahuje zrušené rezervace všech tří dnů a nic z jiných dnů (AK6); nic se nesmaže.
- **Důkaz:** krok 3: odpověď HTTP 200 s `"status":"confirm"` a otiskem s prvním dnem X, posledním X+2 a rezervacemi Z1, Z2, Z3 v pořadí podle začátku; „Počet rezervací: 3“, tři položky se jmény a telefony Z1, Z2, Z3 a bez Zd a Ze; krok 4: všech pět existuje, `version = 1`, žádný záznam `audit_log`

## TC-11-23: Minulé dny jdou vybrat a ukáží zrušené rezervace

- **AK:** US-11/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů „V“ v minulosti: den Y asi 15 dní před dneškem a rozmezí Y až Y+2 (stále celé v minulosti); zrušené „Z1“ dne Y 09:00 až 10:00, „Z2“ dne Y+1 10:00 až 11:00, „Z3“ dne Y+2 10:00 až 11:00, zrušená „Zd“ dne Y-1 10:00 až 11:00 mimo rozmezí.
- **Kroky:**
  1. Test přečte stav všech čtyř rezervací.
  2. Majitelka vybere jen den Y, test začne čekat na odpověď akce a majitelka klikne na „Ukázat zrušené rezervace“; test vyhodnotí odpověď a přečte seznam.
  3. Majitelka vybere rozmezí Y až Y+2, test začne čekat na odpověď akce a majitelka klikne na „Ukázat zrušené rezervace“; test vyhodnotí odpověď a přečte seznam.
  4. Test přečte stav všech čtyř rezervací.
- **Očekávaný výsledek:** Minulé dny aplikace nezamítne: ukáže počet a seznam zrušených rezervací a zeptá se (AK6, „i minulé“); nic se nesmaže.
- **Důkaz:** krok 2: `"status":"confirm"`, „Počet rezervací: 1“, položka Z1; krok 3: `"status":"confirm"`, „Počet rezervací: 3“, položky Z1, Z2, Z3, bez Zd; krok 4: všechny existují beze změny, žádný záznam `audit_log`; žádná odpověď nenese `"status":"error"`

## TC-11-24: Do seznamu patří rezervace, které v rozmezí začínají, ne ty, které do něj jen zasahují

- **AK:** US-11/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; zrušené rezervace (zapsané s koncem po půlnoci, viz Pro buildera): „E“ dne X-1 23:30 až dne X 00:30, „Zin“ dne X 10:00 až 11:00, „H“ dne X 23:30 až dne X+1 00:30. Smazání bere rezervace, které v rozmezí začínají, na rozdíl od zrušení, které bere i ty, co do rozmezí zasahují (`repository.ts:43-44`); AK6 říká „které v těch dnech začínají“. Odeslaná rozmezí X-1, X, X+1, kontrola cizích dat X-2 až X+2.
- **Kroky:**
  1. Test přečte stav E, Zin a H.
  2. Majitelka vybere jen den X, ukáže zrušené rezervace; test vyhodnotí odpověď a přečte seznam.
  3. Majitelka vybere jen den X-1, ukáže zrušené rezervace; test vyhodnotí odpověď a přečte seznam.
  4. Majitelka vybere jen den X+1, ukáže zrušené rezervace; test vyhodnotí odpověď a přečte text ve formuláři.
  5. Test přečte stav E, Zin a H.
- **Očekávaný výsledek:** Den X ukáže Zin a H (začínají v něm), den X-1 jen E, den X+1 žádnou (nic v něm nezačíná, H do něj jen zasahuje) a aplikace to řekne. Nic se nesmaže.
- **Důkaz:** krok 2: „Počet rezervací: 2“, jména Zin a H, bez E; krok 3: „Počet rezervací: 1“, jméno E; krok 4: odpověď `"status":"saved"` s prázdným seznamem a text „Ve vybraných dnech není žádná zrušená rezervace.“ z `data/`, bez tlačítka „Smazat natrvalo“; krok 5: všechny tři existují beze změny, žádný záznam `audit_log`

## TC-11-25: Neplatné rozmezí při smazání nic nesmaže a vrátí chybu

- **AK:** US-11/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** blok dnů W, den X; zrušené „Z“ dne X 10:00 až 11:00 a zrušená „Zd“ dne X-1 10:00 až 11:00 (odeslaná rozmezí leží v X-1 až X, kontrola cizích dat X-2 až X+1). Požadavek prvního kroku formuláře smazání vznikne v prohlížeči, zachytí se a odeslání se zruší (US-10), pole `from` a `to` se v kopiích mění. Chyby jsou z kódu (`api.ts:819-823`, `cs.ts:378, 408`, štítek `kód`: AK6 jen říká, že se vybere den nebo souvislé rozmezí).
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X, test zachytil požadavek prvního kroku a přečte stav Z a Zd.
  2. Test pošle kopii s `from` = X a `to` = X-1.
  3. Test pošle kopii s `from` prázdným.
  4. Test pošle kopii s `from` = „neplatne“.
  5. Test pošle kopii s `from` = X a `to` = „zitra“.
  6. Po každém z kroků 2 až 5 test přečte stav Z a Zd.
  7. Kontrolní větev: test pošle kopii beze změny a přečte odpověď.
- **Očekávaný výsledek:** Neplatné rozmezí nic nesmaže ani nevypíše a aplikace vrátí chybu; platný požadavek vrátí seznam.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"error"` a `"code":"RANGE_ENDS_BEFORE_START"`; kroky 3 až 5: `"status":"error"` a `"code":"INVALID_INPUT"`; žádná nenese `"status":"confirm"` ani `"status":"saved"`; krok 6: Z a Zd `cancelled`, `version = 1`, žádný záznam `audit_log`; krok 7: `"status":"confirm"` s otiskem jen se Z

## TC-11-26: Nezrušené rezervace ve dnech se vypíšou ve varování s počtem a důvodem a zůstanou, zrušené se smažou

- **AK:** US-11/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; zrušená „Z1“ 09:00 až 10:00, čekající „P“ 11:00 až 12:00 a potvrzená „C“ 13:00 až 14:00.
- **Kroky:**
  1. Test přečte stav Z1, P a C.
  2. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď (HTTP 200, `"status":"confirm"`, otisk jen se Z1).
  3. Test přečte seznam mazaných a varování.
  4. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  5. Test vyhodnotí odpověď a přečte text formuláře (seznam smazaných a varování).
  6. Test přečte stav Z1, P a C.
- **Očekávaný výsledek:** K seznamu mazaných aplikace přidá varování s počtem a seznamem nezrušených rezervací a s důvodem, že se musí nejdřív zrušit (AK7). Zrušená Z1 se smaže i tak, čekající P a potvrzená C zůstanou.
- **Důkaz:** krok 3: seznam mazaných „Počet rezervací: 1“ s Z1; samostatný seznam nezrušených s nadpisem o dvou nezrušených rezervacích (text z `data/`, `cs.ts:191-195`), v něm jméno a telefon P a C, věta s důvodem (nejdřív zrušte formulářem výše) a „Tyto rezervace smazání nezmění.“, bez Z1; krok 5: odpověď `"status":"saved"`, „Smazáno natrvalo:“ se Z1 a nezrušené P a C znovu ve varování; krok 6: Z1 řádek není, právě jeden záznam `booking.deleted`; P `pending` a C `confirmed`, `version = 1`, žádný záznam `audit_log`

## TC-11-27: Počet nezrušených rezervací ve varování: jedna, dvě a pět

- **AK:** US-11/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** tři kola, v každém nový blok dnů, den X a jedna zrušená „Z“ 08:00 až 09:00; nezrušené rezervace dne X po jedné hodině od 09:00 (nepřekrývají se), střídavě čekající a potvrzené: 1. kolo jedna, 2. kolo dvě, 3. kolo pět. Znění věty se mění podle počtu (jedna, 2 až 4, 5 a víc, `cs.ts:191-195`, štítek `kód`: AK7 říká jen „s jejich počtem“).
- **Kroky:**
  1. Test přečte stav všech rezervací kola.
  2. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď a přečte varování.
  3. Test přečte stav všech rezervací kola.
  4. Test uklidí a zopakuje kroky 1 až 3 pro další kolo.
- **Očekávaný výsledek:** Varování v každém kole obsahuje správný počet nezrušených rezervací, jejich seznam a důvod (AK7); nic se nesmaže.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"confirm"`, otisk jen se Z, „Počet rezervací: 1“ v seznamu mazaných; varování s nadpisem odpovídajícím 1, 2 a 5 nezrušeným rezervacím (text z `data/` pro daný počet) a se všemi jmény a telefony nezrušených; krok 3: beze změny, žádný záznam `audit_log`

## TC-11-28: Čekající a potvrzenou rezervaci jde smazat až po zrušení

- **AK:** US-11/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; zrušená „Z“ 09:00 až 10:00, čekající „P“ 11:00 až 12:00, potvrzená „C“ 13:00 až 14:00. Majitelka postupuje podle vysvětlující věty na stránce: nejdřív zrušit, pak smazat.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď (seznam jen se Z, varování s P a C).
  2. Majitelka ve formuláři zrušení ukáže rezervace dne X a zruší je („Zrušit vše“); test vyhodnotí obě odpovědi (seznam P a C, pak `"status":"saved"`).
  3. Test přečte stav Z, P a C.
  4. Majitelka ve formuláři smazání ukáže zrušené rezervace dne X; test vyhodnotí odpověď a přečte seznam mazaných a to, že varování není.
  5. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  6. Test vyhodnotí odpověď a přečte stav Z, P a C.
- **Očekávaný výsledek:** Nezrušené rezervace se nejdřív zruší (AK7, odkaz na AK3) a teprve pak jdou smazat spolu se zrušenou, varování zmizí, protože už žádná nezrušená není.
- **Důkaz:** krok 3: P a C `cancelled`, `cancelled_by = 'owner'`, `version = 2`, jeden záznam `booking.cancelled` u každé; krok 4: „Počet rezervací: 3“ se jmény Z, P, C, žádný seznam nezrušených; krok 6: odpověď `"status":"saved"`, žádná z tří rezervací v databázi, u každé právě jeden záznam `booking.deleted` (`before.status = 'cancelled'`), u P a C zůstal i původní záznam `booking.cancelled`

## TC-11-29: Nezrušená rezervace, která přibyla po zobrazení seznamu, se nesmaže nikdy

- **AK:** US-11/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; zrušená „Z“ 09:00 až 10:00; čekající „Pn“ 14:00 až 15:00 si test zapíše až po zobrazení seznamu (její termín se kontroluje před prvním zápisem). Čekající rezervace patří jen do `kept` a do otisku smazání nepatří (kód `api.ts:829-836`, štítek `kód`; AK7 a AK9: čekající ani potvrzenou hromadné smazání nikdy nesmaže, zrušené „jde smazat i tak“), proto se vyžaduje provedení už při prvním potvrzení.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď (`confirm`, otisk jen se Z, `kept` prázdné) a zapíše otisk.
  2. Test zapíše Pn přímo do databáze a přečte stav Z a Pn.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test vyhodnotí odpověď.
  4. Test přečte stav Z a Pn a záznamy `audit_log`.
- **Očekávaný výsledek:** Smazání proběhne hned: Z se smaže, Pn zůstane čekající a nevznikne o ní žádný záznam (AK7, AK9). Varování o nezrušených po provedení ukazuje i Pn.
- **Důkaz:** krok 3: odpověď HTTP 200 s výsledkem `saved` (ne `confirm`, ne `error`), `done` přesně se Z, `kept` přesně s Pn, v UI „Smazáno natrvalo:“ se Z a varování s Pn; krok 4: Z řádek není a právě jeden záznam `booking.deleted`; Pn `pending`, `version = 1`, beze změny, žádný záznam `audit_log`

## TC-11-30: Věta o tom, že jde smazat jen zrušené rezervace, je napsaná na stránce u tlačítka smazání

- **AK:** US-11/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** blok dnů W, den X; jedna zrušená „Z“ 09:00 až 10:00 (jen aby se po prvním kroku ukázalo „Smazat natrvalo“). Věta: „Z bezpečnostních důvodů jde smazat jen zrušené rezervace. Rezervaci, která čeká nebo je potvrzená, nejdřív zrušte formulářem výše.“ (z `data/`, `cs.ts:182`).
- **Kroky:**
  1. Majitelka otevře `/sprava/zrusit-dny` a hned, bez klikání, přejde na formulář „Smazat zrušené rezervace natrvalo“.
  2. Test ověří, že věta je ve formuláři viditelná jako běžný text (ne ve skrytém, sbaleném ani vyskakovacím prvku) a že ve stejném formuláři je tlačítko „Ukázat zrušené rezervace“.
  3. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď.
  4. Test ověří, že věta je viditelná i teď a že ve stejném formuláři je tlačítko „Smazat natrvalo“.
  5. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test vyhodnotí odpověď.
  6. Test ověří, že věta je viditelná i po provedení.
- **Očekávaný výsledek:** Věta, že z bezpečnostních důvodů jde smazat jen zrušené rezervace a že čekající nebo potvrzenou je nutné nejdřív zrušit, je při otevření stránky i dál viditelně napsaná ve formuláři smazání (AK8), jako text na stránce, ne jako ikona s nápovědou.
- **Důkaz:** pohled majitelky: ve všech třech okamžicích (po načtení, po prvním kroku, po provedení) prvek s touto větou je viditelný, uvnitř formuláře smazání, s úplným zněním z `data/`; věta není jen v atributu `title` nebo `aria-label` (prvek je odstavec s textem, ověří se jeho textový obsah); krok 5: odpověď HTTP 200 s `"status":"saved"`

## TC-11-31: Potvrzení smaže všechny zrušené rezervace ze seznamu, každá dostane záznam bez osobních údajů

- **AK:** US-11/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, rozmezí X až X+1; zrušená „Z1“ dne X 09:00 až 10:00 u nás s jedinečnou poznámkou; zrušená „Z2“ dne X+1 11:00 až 12:00 u klienta doma s jedinečnou adresou a poznámkou; čekající „P“ dne X 13:00 až 14:00 (zůstane) a zrušená „Zout“ dne X+2 10:00 až 11:00 (mimo rozmezí, zůstane).
- **Kroky:**
  1. Test přečte stav všech čtyř rezervací a zapíše si jejich okamžiky začátku.
  2. Majitelka ukáže zrušené rezervace X až X+1; test vyhodnotí odpověď (HTTP 200, `"status":"confirm"`, otisk se Z1 a Z2).
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  4. Test vyhodnotí odpověď a přečte text formuláře.
  5. Test přečte stav všech čtyř rezervací a všechny záznamy `audit_log` Z1 a Z2.
  6. Majitelka znovu ukáže zrušené rezervace X až X+1; test vyhodnotí odpověď a text.
- **Očekávaný výsledek:** Obě zrušené rezervace ze seznamu jsou smazané natrvalo, každá má vlastní záznam `booking.deleted` a v záznamu nejsou osobní údaje klienta (AK9). Čekající P a mimo rozmezí Zout zůstanou.
- **Důkaz:** krok 4: odpověď `"status":"saved"`, text „Smazáno natrvalo:“ s položkami Z1 a Z2; krok 5: řádky Z1 a Z2 v `bookings` nejsou; u každé právě jeden záznam `booking.deleted` s `actor = 'owner'`, `entity_id` = její `id`, `after` null a `before` přesně rovné objektu `{status: 'cancelled', startsAt: <původní začátek jako ISO text>, location: 'studio' (u Z2 'client_home'), serviceName: <název služby>}` bez dalšího klíče (porovnání celého objektu, `api.ts:841-846`); celý záznam (všechna pole jako text) neobsahuje jméno, telefon (v uloženém tvaru ani bez mezer), adresu ani poznámku; žádný jiný záznam těchto dvou rezervací než `booking.deleted`; P `pending` a Zout `cancelled`, `version = 1`, žádný záznam; krok 6: text, že ve vybraných dnech není žádná zrušená rezervace, a ve varování P

## TC-11-32: Hranice dne v běžný zimní a letní den: půlnoc po posledním dni se nesmaže

- **AK:** US-11/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě kola. 1. kolo: zimní den X (první 10. leden nejméně 100 dní po dnešku; pražský čas je o hodinu před UTC), 2. kolo: letní den X (první 10. červenec nejméně 100 dní po dnešku; o dvě hodiny před UTC). V každém kole rozmezí jen den X a zrušené rezervace (jedna hodina): „B0“ dne X-1 23:30 až dne X 00:30 (začíná předchozí den), „B1“ dne X 00:00 až 01:00 (začíná přesně o půlnoci prvního dne), „B2“ dne X 23:30 až dne X+1 00:30, „B3“ dne X+1 00:00 až 01:00 (začíná přesně o půlnoci dne po rozmezí). Správný výklad hranice je pražská půlnoc, ne půlnoc UTC (v zimě by se B3 dostala dovnitř a B1 vypadla, v létě podobně). Časy fixtur se zapisují jako okamžiky UTC: pražská půlnoc dne X je v zimě 23:00 UTC dne X-1, v létě 22:00 UTC dne X-1. Odpověď prvního kroku musí být HTTP 200 s výsledkem `confirm` a přesný seznam položek (B1 a B2) se porovná ve `affected` i v UI.
- **Kroky:**
  1. Test přečte stav B0 až B3.
  2. Majitelka vybere jen den X a ukáže zrušené rezervace; test vyhodnotí odpověď a přečte seznam.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test vyhodnotí odpověď.
  4. Test přečte stav B0 až B3 a záznamy `audit_log`.
  5. Test uklidí a zopakuje kroky 1 až 4 pro druhé kolo.
- **Očekávaný výsledek:** V obou kolech se smažou B1 a B2 a nesmažou se B0 a B3: rezervace začínající o půlnoci dne po rozmezí se nesmaže (AK10); hranice se počítají od půlnoci do půlnoci pražského času.
- **Důkaz:** krok 2: „Počet rezervací: 2“, jména B1 a B2; krok 3: `"status":"saved"`; krok 4: B1 a B2 nejsou v `bookings`, u každé právě jeden záznam `booking.deleted`; B0 a B3 `cancelled`, `version = 1`, žádný záznam

## TC-11-33: Hranice dne v den přechodu na letní čas

- **AK:** US-11/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jarní den S (poslední neděle března, den dlouhý 23 hodin, ve 2:00 se čas posune na 3:00); rozmezí jen S; den S trvá od 23:00 UTC předchozího dne do 22:00 UTC (23 h). Zrušené rezervace (každá jedna hodina, časy fixtur jako okamžiky UTC, „24:00“ je 00:00 dalšího dne): „S0“ od 22:30 UTC dne S-1 (23:30 pražského času před dnem), „S1“ od 23:00 UTC dne S-1 (00:00 dne S), „S2“ od 01:00 UTC dne S (03:00 letního času, první hodina po vynechané), „S3“ od 21:30 UTC dne S (23:30 letního času, konec po půlnoci), „S4“ od 22:00 UTC dne S (00:00 dne S+1, přesně půlnoc po dni přechodu). Hranice vypočtená jako 24 hodin od začátku dne by do seznamu zařadila S4.
- **Kroky:**
  1. Test přečte stav S0 až S4.
  2. Majitelka vybere jen den S a ukáže zrušené rezervace; test vyhodnotí odpověď (HTTP 200 a výsledek `confirm`, jiný stav je pád) a přesně porovná seznam položek ve `affected` i v UI.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test vyhodnotí odpověď.
  4. Test přečte stav S0 až S4 a záznamy `audit_log`.
- **Očekávaný výsledek:** Smažou se S1, S2 a S3, nesmažou se S0 a S4 (AK10): i v den přechodu času se hranice počítají od půlnoci do půlnoci pražského času.
- **Důkaz:** krok 2: „Počet rezervací: 3“, jména S1, S2, S3; krok 4: S1, S2, S3 nejsou v `bookings`, u každé právě jeden záznam `booking.deleted`; S0 a S4 `cancelled`, `version = 1`, žádný záznam

## TC-11-34: Hranice dne v den přechodu na zimní čas

- **AK:** US-11/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** podzimní den A (poslední neděle října, den dlouhý 25 hodin, ve 3:00 se čas vrátí na 2:00); rozmezí jen A; den A trvá od 22:00 UTC předchozího dne do 23:00 UTC (25 h). Zrušené rezervace (každá jedna hodina, časy fixtur jako okamžiky UTC): „A0“ od 21:30 UTC dne A-1 (23:30 letního času před dnem), „A1“ od 22:00 UTC dne A-1 (00:00 dne A), „A2“ od 00:30 UTC dne A (02:30 letního času) a „A3“ od 01:30 UTC dne A (02:30 zimního času; opakovaná hodina), „A4“ od 22:30 UTC dne A (23:30 zimního času, konec po půlnoci), „A5“ od 23:00 UTC dne A (00:00 dne A+1, přesně půlnoc po dni přechodu). Hranice vypočtená jako 24 hodin od začátku dne by vyřadila A4.
- **Kroky:**
  1. Test přečte stav A0 až A5.
  2. Majitelka vybere jen den A a ukáže zrušené rezervace; test vyhodnotí odpověď (HTTP 200 a výsledek `confirm`, jiný stav je pád) a přesně porovná seznam položek ve `affected` i v UI.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test vyhodnotí odpověď.
  4. Test přečte stav A0 až A5 a záznamy `audit_log`.
- **Očekávaný výsledek:** Smažou se A1, A2, A3 a A4, nesmažou se A0 a A5 (AK10); obě opakované noční hodiny jsou v dni přechodu.
- **Důkaz:** krok 2: „Počet rezervací: 4“, jména A1 až A4; krok 4: A1 až A4 nejsou v `bookings`, u každé právě jeden záznam `booking.deleted`; A0 a A5 `cancelled`, `version = 1`, žádný záznam

## TC-11-35: Zrušená rezervace pozdě poslední den rozmezí (23:30) se smaže

- **AK:** US-11/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě kola, v každém nový blok dnů. 1. kolo: rozmezí X až X+2; zrušené „K0“ dne X 09:00 až 10:00, „K1“ dne X+2 23:30 až dne X+3 00:30, „K2“ dne X+2 23:59 až dne X+3 00:59, „K3“ dne X+3 00:00 až 01:00 (po rozmezí). 2. kolo: jen den X (pole „Poslední den“ prázdné); zrušené „K4“ dne X 23:30 až dne X+1 00:30 a „K5“ dne X+1 00:00 až 01:00.
- **Kroky:**
  1. Test přečte stav rezervací kola.
  2. Majitelka vybere rozmezí kola a ukáže zrušené rezervace; test vyhodnotí odpověď a přečte seznam.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test vyhodnotí odpověď.
  4. Test přečte stav rezervací kola a záznamy `audit_log`.
  5. Test uklidí a zopakuje kroky 1 až 4 pro druhé kolo.
- **Očekávaný výsledek:** Rezervace začínající pozdě v poslední den rozmezí se smaže (AK11). 1. kolo: smažou se K0, K1, K2, nesmaže se K3. 2. kolo: smaže se K4, nesmaže se K5.
- **Důkaz:** 1. kolo: seznam „Počet rezervací: 3“; K0, K1, K2 nejsou v `bookings`, u každé právě jeden záznam `booking.deleted`; K3 `cancelled`, `version = 1`, žádný záznam; 2. kolo: „Počet rezervací: 1“; K4 není, jeden záznam `booking.deleted`; K5 beze změny

## TC-11-36: Dny bez zrušené rezervace nic nesmažou a aplikace to řekne

- **AK:** US-11/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** tři kola, v každém nový blok dnů a den X. 1. kolo: den X bez jakékoli rezervace. 2. kolo: den X jen s čekající „P“ 09:00 až 10:00 a potvrzenou „C“ 11:00 až 12:00 (nezrušené se hromadně nemažou, AK7). 3. kolo: den X bez rezervace, zrušená „Zd“ dne X-1 23:30 až dne X 00:30 (zasahuje do dne, ale nezačíná v něm) a zrušená „Zn“ dne X+1 00:00 až 01:00 (hned po dni).
- **Kroky:**
  1. Test přečte stav rezervací kola.
  2. Majitelka vybere jen den X, test začne čekat na odpověď akce a majitelka klikne na „Ukázat zrušené rezervace“.
  3. Test vyhodnotí odpověď a přečte text formuláře.
  4. Test přečte stav rezervací kola a záznamy `audit_log`.
  5. Test uklidí a zopakuje kroky 1 až 4 pro další kolo.
- **Očekávaný výsledek:** Když ve vybraných dnech není žádná zrušená rezervace, nic se nesmaže a aplikace to řekne (AK12); „Smazat natrvalo“ se nenabídne. Ve 2. kole je ve varování vidět P a C, protože zůstaly.
- **Důkaz:** krok 3: odpověď HTTP 200 s `"status":"saved"` (ne `confirm`, ne `error`), prvek s rolí `status` s textem „Ve vybraných dnech není žádná zrušená rezervace.“ z `data/`; žádný seznam mazaných a tlačítko „Smazat natrvalo“ není; ve 2. kole nezrušené P a C ve varování; krok 4: všechny rezervace existují, `version = 1`, žádný záznam `audit_log`

## TC-11-37: Potvrzení smazání k jinému rozmezí dní nic nesmaže a aplikace ukáže nový seznam

- **AK:** US-11/AK13
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** blok dnů W, původní rozmezí X až X+1; zrušené „Z1“ dne X 09:00 až 10:00 a „Z2“ dne X+1 10:00 až 11:00; dny X-1 a X+2 jsou prázdné (kopie s rozšířeným rozmezím tak mají stejný seznam, liší se jen rozmezí). Požadavek druhého kroku („Smazat natrvalo“, s polem `confirm` s otiskem rozmezí X až X+1) vznikne v prohlížeči a odeslání se zruší (US-10). Kód: otisk obsahuje první a poslední den (`api.ts:835`, štítek `kód`: AK13 říká „k jinému rozmezí“). Odeslaná rozmezí sahají od X-1 do X+2, proto kontrola cizích dat pokrývá X-2 až X+3 a provádí se před prvním zápisem testu.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace X až X+1, test počká na „Smazat natrvalo“, majitelka klikne a odeslání se zruší; test zachytil požadavek a zapsal otisk A.
  2. Test pošle kopii s `to` = X+2 (rozšíření o prázdný den) a přečte odpověď.
  3. Test pošle kopii s `from` = X-1 (rozšíření o prázdný den před) a přečte odpověď.
  4. Test pošle kopii s `to` = X (zkrácení) a přečte odpověď.
  5. Test pošle kopii s `from` = X+1 a `to` = X+2 (posun) a přečte odpověď.
  6. Test pošle kopii s `to` vyjmutým (jen den X) a přečte odpověď.
  7. Po každém z kroků 2 až 6 test přečte stav Z1 a Z2.
  8. Kontrolní větev: test pošle zachycený požadavek beze změny a přečte odpověď.
  9. Test přečte stav Z1 a Z2.
- **Očekávaný výsledek:** Potvrzení k jinému rozmezí nic nesmaže a aplikace ukáže nový seznam pro nové rozmezí (AK13). Původní potvrzení pro původní rozmezí smaže obě rezervace.
- **Důkaz:** kroky 2 až 6: odpověď HTTP 200 s `"status":"confirm"`, jiným otiskem než A (rozmezí v otisku odpovídá novému rozmezí) a seznamem: krok 2 a 3 se Z1 i Z2, krok 4 jen Z1, krok 5 jen Z2, krok 6 jen Z1 (přesné dvojice `id` a verze v otisku a přesná množina `id` v `affected`; do UI se tu nic nepřekresluje, protože kopie posílá test, UI ověřuje TC-11-48); `first` a `last` v otisku odpovídají novému rozmezí; žádná nenese výsledek `saved` ani `error`; krok 7: Z1 a Z2 `cancelled`, `version = 1`, žádný záznam `audit_log`; krok 8: `"status":"saved"`; krok 9: Z1 a Z2 nejsou, u každé jeden záznam `booking.deleted`

## TC-11-38: Seznam zrušených se mezi zobrazením a potvrzením změnil: nic se nesmaže a aplikace ukáže nový seznam

- **AK:** US-11/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** tři kola, v každém nový blok dnů, den X a majitelka ve dvou záložkách A a B téhož kontextu. V záložce A je po zobrazení seznam s „Smazat natrvalo“. Všechna kola mají „Z1“ zrušenou 09:00 až 10:00 a „Z2“ zrušenou 10:00 až 11:00. Změna 1. kolo: test zapíše přímo další zrušenou „Z3“ 11:00 až 12:00 (seznam přibyl). 2. kolo: v záložce B majitelka smaže Z2 jednotlivě (US-10: dvojí odeslání na detailu; seznam se zmenšil). 3. kolo: v prvním kroku je navíc čekající „P“ 13:00 až 14:00 (jen ve varování) a v záložce B ji majitelka zruší („Ruším já“); P se stane zrušenou a přijde do seznamu.
- **Kroky:**
  1. V záložce A majitelka ukáže zrušené rezervace dne X; test zapíše otisk A.
  2. Provede se změna kola (zápis testu, nebo záložka B; každé odeslání v B má vlastní odpověď, kterou test přečte; u zrušení ověří HTTP 200 a `"status":"saved"`, u jednotlivého smazání druhé odeslání nenese strukturovaný výsledek, protože `deleteBookingAction` po úspěchu přesměruje na `/sprava` (`admin-actions.ts:276`): test ověří HTTP 200 s hlavičkou `x-action-redirect` s cílem `/sprava` (hodnota má tvar `<cesta>;<typ>`, porovnává se část před středníkem) (u akce volané z prohlížeče Next.js vrací přesměrování jako odpověď 200 s touto hlavičkou, ne HTTP 303; ověřeno v `action-handler.js` nainstalovaného Next.js) a že stránka skončí na `/sprava`) a test počká, až se změna projeví. Termín Z3 a P se kontroluje před prvním zápisem testu.
  3. Test přečte stav rezervací kola.
  4. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  5. Test vyhodnotí odpověď a přečte seznam.
  6. Test přečte stav rezervací kola.
  7. V záložce A test začne čekat na odpověď akce a majitelka klikne na nové „Smazat natrvalo“; test vyhodnotí odpověď a přečte stav rezervací kola.
  8. Test uklidí a zopakuje kroky 1 až 7 pro další kolo.
- **Očekávaný výsledek:** Zastaralé potvrzení nic nesmaže a aplikace ukáže nový seznam (AK13): v 1. kole se třemi rezervacemi, ve 2. kole jen se Z1, ve 3. kole se Z1, Z2 a P. Po novém potvrzení se smažou rezervace z nového seznamu.
- **Důkaz:** krok 5: odpověď HTTP 200 s výsledkem `confirm`, bez kódu chyby, s otiskem jiným než A; přesné dvojice `id` a verze v otisku, přesná množina `id` v `affected` a přesná jména a telefony v UI: 1. kolo Z1, Z2, Z3 (verze 1), 2. kolo jen Z1, 3. kolo Z1, Z2 (verze 1) a P (verze 2, zrušená); „Počet rezervací“ 3, 1, 3; krok 6: žádná rezervace se nezměnila proti kroku 3 a nevznikl žádný záznam `booking.deleted` (ve 2. kole jediný záznam `booking.deleted` u Z2 ze záložky B; ve 3. kole jediný `booking.cancelled` u P); krok 7: `"status":"saved"`, rezervace z nového seznamu nejsou, u každé právě jeden záznam `booking.deleted`

## TC-11-39: Potvrzení pro stejné rezervace, z nichž se jedna změnila, nic nesmaže

- **AK:** US-11/AK14
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě kola, v každém nový blok dnů a den X; zrušené „Z1“ 09:00 až 10:00 a „Z2“ 11:00 až 12:00 (stejná `id` v seznamu před změnou i po ní). Aplikace zrušenou rezervaci upravit neumí (`api.ts:320`, ALREADY_CANCELLED), proto změnu nahradí příprava: test přímo v databázi zvýší `version` Z2 o 1 a v 1. kole k tomu změní poznámku (jako by ji někdo upravil); 2. kolo zvýší jen `version`. Specifikace M-12/AK4: potvrzení platí jen pro stejný seznam „v jejich verzích“.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď a zapíše otisk A (Z1 a Z2 ve verzi 1).
  2. Test změní Z2 podle kola a přečte stav Z1 a Z2.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  4. Test vyhodnotí odpověď a přečte seznam.
  5. Test přečte stav Z1 a Z2.
  6. Test začne čekat na odpověď akce a majitelka klikne na nové „Smazat natrvalo“; test vyhodnotí odpověď.
  7. Test přečte stav Z1 a Z2.
  8. Test uklidí a zopakuje kroky 1 až 7 pro 2. kolo (jiný blok dnů, změna jen verze Z2).
- **Očekávaný výsledek:** Stejná čísla rezervací, ale jedna změněná: nic se nesmaže a aplikace ukáže nový seznam (AK14). Po novém potvrzení se smažou obě. Platí v obou kolech.
- **Důkaz:** v každém kole krok 4: odpověď HTTP 200 s `"status":"confirm"`, otiskem jiným než A, ve kterém jsou přesně stejná `id` Z1 (verze 1) a Z2 (verze 2) a nic dalšího (verze jsou jen v otisku; `affected` má tatáž `id` a UI jména a telefony), „Počet rezervací: 2“; krok 5: Z1 a Z2 existují, Z2 `version = 2` (v 1. kole se změněnou poznámkou), žádný záznam `booking.deleted`; krok 7: `"status":"saved"`, obě nejsou v `bookings`, u každé jeden záznam `booking.deleted`

## TC-11-40: Potvrzení vydané pro hromadné zrušení smazání nespustí

- **AK:** US-11/AK15
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** blok dnů W, den X; zrušená „Z“ 09:00 až 10:00 a čekající „P“ 11:00 až 12:00. Požadavky vznikají v prohlížeči a zachytí se podle US-10. Dvě podoby cizího otisku: (a) skutečný otisk formuláře zrušení pro den X, (b) otisk smazání se změněnou operací. Otisk je prostý text bez podpisu (`api.ts:274-276`, štítek `kód`), takže jde (b) vyrobit jednoduchou náhradou slova. Samostatně se (b) zkouší proto, že ve skutečném průběhu se otisk zrušení a smazání liší už seznamem rezervací (zrušení nese P, smazání Z) a samotná operace by se bez (b) nikdy neprověřila.
- **Kroky:**
  1. Majitelka ve formuláři zrušení ukáže rezervace dne X a test zapíše otisk FC (seznam jen s P); nic nepotvrzuje.
  2. Majitelka ve formuláři smazání ukáže zrušené rezervace dne X, počká na „Smazat natrvalo“, klikne na něj a odeslání se zruší; test zachytil požadavek smazání a zapsal otisk FD (seznam jen se Z).
  3. Test přečte stav Z a P.
  4. Test pošle kopii požadavku smazání s polem `confirm` = FC a přečte odpověď.
  5. Test pošle kopii s polem `confirm` = FD, v němž je slovo `deleteRange` nahrazeno slovem `cancelRange` (nic jiného se nemění) a přečte odpověď.
  6. Po každém z kroků 4 a 5 test přečte stav Z a P.
  7. Kontrolní větev: test pošle zachycený požadavek smazání beze změny a přečte odpověď.
  8. Test přečte stav Z a P.
- **Očekávaný výsledek:** Potvrzení vydané pro zrušení smazání nic nesmaže (AK15): ani skutečné z formuláře zrušení, ani otisk, který se od správného liší jen operací. Správný otisk Z smaže.
- **Důkaz:** kroky 4 a 5: odpověď HTTP 200 s `"status":"confirm"` a otiskem rovným FD (bez `"status":"saved"`, bez kódu chyby); krok 6: Z `cancelled`, P `pending`, `version = 1`, žádný záznam `audit_log`; krok 7: `"status":"saved"`; krok 8: Z není a jeden záznam `booking.deleted`, P `pending`, `version = 1`, žádný záznam

## TC-11-41: Při selhání zápisu auditu u jedné rezervace se nesmaže žádná

- **AK:** US-11/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; zrušené „Z1“ 09:00 až 10:00, „Z2“ 11:00 až 12:00 a „Z3“ 14:00 až 15:00 (v pořadí zpracování poslední); pravidlo selhání auditu pro akci `booking.deleted` a `entity_id` = `id` Z3 (Společné zásady; po smazání už řádek `bookings` ve spouštěči neexistuje, proto podle `entity_id`). Kód: mazání a audit všech jsou v jedné transakci a chyba se zachytí v akci a vrátí `UNEXPECTED` (`api.ts:838-848`, `admin-actions.ts:77-82`, štítek `kód`).
- **Kroky:**
  1. Test zapíše pravidlo, doloží zásah (vložení záznamu `booking.deleted` s `entity_id` Z3 v transakci vrácené zpět musí skončit chybou spouštěče) a přečte stav Z1, Z2 a Z3.
  2. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď (otisk se třemi rezervacemi).
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  4. Test vyhodnotí odpověď a hlášku formuláře.
  5. Test přečte stav Z1, Z2 a Z3.
  6. Test pravidlo smaže, majitelka znovu ukáže rezervace a klikne na „Smazat natrvalo“; test vyhodnotí obě odpovědi.
  7. Test přečte stav Z1, Z2 a Z3.
- **Očekávaný výsledek:** Když selže zápis auditu u jedné rezervace, nesmaže se žádná (AK16): ani Z1 a Z2, které byly v pořadí dřív. Majitelka dostane obecnou chybovou hlášku. Po odstranění příčiny se smažou všechny tři.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"error"` a `"code":"UNEXPECTED"`, prvek s rolí `alert` s textem `UNEXPECTED` z `data/`, bez „Smazat natrvalo“; krok 5: všechny tři existují, `cancelled`, `version = 1`, žádný záznam `booking.deleted`; jakákoli změna proti kroku 1 je **pád testu**, ne `BLOKOVÁNO`; `BLOKOVÁNO: pravidlo selhání auditu nezabralo` jen když zásah v kroku 1 chybu nevyvolal; krok 7: všechny tři nejsou, u každé právě jeden záznam `booking.deleted`

## TC-11-42: Při selhání samotného smazání u jedné rezervace se nesmaže žádná

- **AK:** US-11/AK16
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-11-41, ale bez pravidla auditu: dočasný spouštěč odmítne `DELETE` řádku Z3 (Společné zásady první dávky, „Selhání samotné změny řádku“; pomocník sada nemá). Kód: chyba smazání vrátí celou transakci a akce vrátí `UNEXPECTED` (`api.ts:839`, štítek `kód`).
- **Kroky:**
  1. Test založí spouštěč omezený na `id` Z3, doloží zásah z druhého spojení (smazání Z3 v transakci vrácené zpět skončí chybou) a přečte stav Z1, Z2 a Z3. Jde o nový druh zásahu do testovací databáze (jen do ní), schválený Tomášem 2026-12-12. Spouštěč se odstraní před úklidem fixtur i při pádu.
  2. Majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  4. Test vyhodnotí odpověď a hlášku formuláře.
  5. Test přečte stav Z1, Z2 a Z3 a záznamy `audit_log`.
  6. Test spouštěč odstraní, majitelka znovu ukáže rezervace a klikne na „Smazat natrvalo“; test vyhodnotí odpovědi.
  7. Test přečte stav Z1, Z2 a Z3.
- **Očekávaný výsledek:** Když selže smazání jedné rezervace, nesmaže se žádná (AK16). Po odstranění příčiny se smažou všechny tři.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"status":"error"` a `"code":"UNEXPECTED"`, `alert` s textem `UNEXPECTED`; krok 5: všechny tři existují, `version = 1`, žádný záznam `booking.deleted`; chybějící zásah spouštěče v kroku 1 je `BLOKOVÁNO`, změna po zásahu pád; krok 7: všechny tři nejsou, u každé právě jeden záznam `booking.deleted`

## TC-11-43: Totéž potvrzení smazání odeslané podruhé nesmaže nic dalšího a aplikace nespadne

- **AK:** US-11/AK17
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** blok dnů W, den X; zrušené „Z1“ 09:00 až 10:00 a „Z2“ 11:00 až 12:00; později si test zapíše zrušenou „Z3“ 14:00 až 15:00. Požadavek druhého kroku („Smazat natrvalo“) vznikne v prohlížeči a odeslání se zruší (US-10); obě odeslání jsou kopie z Node. Druhé odeslání po provedení vidí prázdný seznam zrušených, vrátí `saved` s prázdným seznamem a o otisku nerozhoduje (`api.ts:834`, štítek `kód`: AK17 říká „nesmaže nic dalšího a nespadne“).
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X, počká na „Smazat natrvalo“, klikne a odeslání se zruší; test zachytil požadavek.
  2. Test pošle kopii zachyceného požadavku a přečte odpověď (první odeslání).
  3. Test přečte stav Z1 a Z2 a záznamy `audit_log`.
  4. Test pošle totéž znovu a přečte odpověď (druhé odeslání).
  5. Test přečte stav Z1 a Z2 a záznamy `audit_log`.
  6. Majitelka obnoví stránku a znovu ukáže zrušené rezervace dne X; test vyhodnotí odpověď (aplikace dál funguje).
  7. Test zapíše Z3, pošle totéž potvrzení potřetí a přečte odpověď.
  8. Test přečte stav Z3.
- **Očekávaný výsledek:** Druhé odeslání téhož potvrzení nic dalšího nesmaže a aplikace nespadne (AK17); nevznikne žádný další záznam. Potvrzení, které platilo pro jiný seznam, nesmaže ani později přibyvší Z3.
- **Důkaz:** krok 2: odpověď HTTP 200 s `"status":"saved"` a oběma rezervacemi; krok 3: Z1 a Z2 nejsou, u každé právě jeden záznam `booking.deleted`; krok 4: odpověď HTTP 200 s `"status":"saved"`, prázdným seznamem smazaných, bez `"status":"error"` a bez `UNEXPECTED`; krok 5: stejné záznamy jako v kroku 3 (počet záznamů `booking.deleted` se nezvýšil); krok 6: odpověď `"status":"saved"` s textem, že žádná zrušená rezervace není; krok 7: odpověď HTTP 200 s `"status":"confirm"` (nový otisk se Z3); krok 8: Z3 `cancelled`, `version = 1`, žádný záznam

## TC-11-44: Potvrzení smazání odeslané ze druhé záložky po provedení v první nic nesmaže a stránka nespadne

- **AK:** US-11/AK17
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; zrušené „Z1“ 09:00 až 10:00 a „Z2“ 11:00 až 12:00; majitelka ve dvou záložkách A a B téhož kontextu; obě mají po zobrazení seznamu tlačítko „Smazat natrvalo“ se stejným otiskem.
- **Kroky:**
  1. V záložce A majitelka ukáže zrušené rezervace dne X, v záložce B totéž; test zapíše otisky obou (musí být stejné).
  2. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test vyhodnotí odpověď.
  3. Test přečte stav Z1 a Z2 a záznamy `audit_log`.
  4. V záložce B test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“ (stejné potvrzení podruhé).
  5. Test vyhodnotí odpověď a přečte stránku v záložce B.
  6. Test přečte stav Z1 a Z2 a záznamy `audit_log`.
- **Očekávaný výsledek:** Druhé odeslání téhož potvrzení nic dalšího nesmaže a aplikace nespadne (AK17): záložka B ukáže, že žádná zrušená rezervace není, bez chyby.
- **Důkaz:** krok 2: `"status":"saved"` se dvěma rezervacemi; krok 3: Z1 a Z2 nejsou, u každé jeden záznam `booking.deleted`; krok 5: odpověď HTTP 200 s `"status":"saved"`, prázdným seznamem; záložka B ukazuje text „Ve vybraných dnech není žádná zrušená rezervace.“, žádný prvek s rolí `alert` s chybou a stránka se vykreslila (formulář je použitelný); krok 6: stejné záznamy jako v kroku 3

## TC-11-45: Dvě totožná potvrzení smazání odeslaná souběžně smažou rezervace jen jednou

- **AK:** US-11/AK17
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** blok dnů W, den X; zrušené „Z1“ 09:00 až 10:00 a „Z2“ 11:00 až 12:00. Souběh se vynutí podle TK-04: zámek zápisů `pg_advisory_xact_lock(4210001)` drží a pozoruje spojení testu mimo pool aplikace (vlastní spojení vlastníka databáze); test odešle dvě totožné kopie zachyceného druhého kroku a v `pg_locks` čeká (`expect.poll`, limit 5 s) na dvě čekající žádosti o tento zámek od dvou různých PID (a různých od PID spojení, které zámek drží); teprve pak zámek uvolní. Zámek se uvolní a spojení ukončí i při vypršení limitu nebo pádu (blok `finally`) a test počká na obě kopie. Pool aplikace má 2 spojení, souběh jde proto doložit právě pro tyto 2 transakce. Rozlišení: když přijde odpověď některé kopie, zatímco test zámek drží, je to pád „aplikace nečeká na zámek zápisů“; když kopie vůbec nedorazí (chyba spojení, vypršení), je to také pád s uvedením, kolik žádostí čekalo a kolik odpovědí přišlo, ale s jiným textem („kopie nedorazila“), ne `BLOKOVÁNO`. Pořadí vyřízení se nepředpokládá. Kód: obě transakce berou zámek hned na začátku (`api.ts:828`) a druhá už vidí výsledek první.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X, počká na „Smazat natrvalo“, klikne a odeslání se zruší; test zachytil požadavek a přečte stav Z1 a Z2.
  2. Test vezme zámek zápisů na vlastním spojení, odešle dvě totožné kopie a počká na dvě čekající žádosti od dvou různých PID; žádná odpověď nesmí přijít dřív.
  3. Test zámek uvolní, počká na obě odpovědi a přečte je jako strukturovaný výsledek každé kopie.
  4. Test přečte stav Z1 a Z2 a záznamy `audit_log`.
- **Očekávaný výsledek:** Souběžné totožné potvrzení smaže rezervace jen jednou a žádná z odpovědí není chyba (AK17): jedna odpověď smazala obě rezervace, druhá nic.
- **Důkaz:** krok 3: obě odpovědi HTTP 200 s `"status":"saved"`, bez `"status":"error"` a bez `UNEXPECTED`; v poli `done` právě jedné odpovědi jsou přesně `id` Z1 a Z2 (ne jen jména) a `done` druhé odpovědi je prázdné; krok 4: Z1 a Z2 nejsou, u každé právě jeden záznam `booking.deleted`

## TC-11-46: Požadavek na smazání bez platného otisku nic nesmaže

- **AK:** US-11/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** blok dnů W, den X; zrušené „Z1“ 09:00 až 10:00 a „Z2“ 11:00 až 12:00. Požadavek druhého kroku („Smazat natrvalo“, s polem `confirm`) vznikne v prohlížeči a odeslání se zruší (US-10). Otisk se porovnává přesným textem (`api.ts:274-275, 835-836`, štítek `kód`: AK6 říká „do potvrzení se nic nesmaže“). Analogie TC-11-02 pro smazání.
- **Kroky:**
  1. Majitelka ukáže zrušené rezervace dne X, počká na „Smazat natrvalo“, klikne a odeslání se zruší; test zachytil požadavek a zapsal otisk z odpovědi prvního kroku.
  2. Test pošle kopii s polem `confirm` vyjmutým a přečte odpověď.
  3. Test pošle kopii s polem `confirm` prázdným a přečte odpověď.
  4. Test pošle kopii s polem `confirm` o hodnotě `x` a přečte odpověď.
  5. Po každém z kroků 2 až 4 test přečte stav Z1 a Z2 a záznamy `audit_log`.
  6. Kontrolní větev: test pošle zachycený požadavek beze změny (platný otisk) a přečte odpověď.
  7. Test přečte stav Z1 a Z2 a záznamy `audit_log`.
- **Očekávaný výsledek:** Bez platného potvrzení se nic nesmaže (AK6): server znovu žádá o potvrzení. Požadavek s původním otiskem smaže, takže ostatní pole byla v pořádku a rozhodl otisk.
- **Důkaz:** kroky 2 až 4: odpověď HTTP 200 s výsledkem `confirm` a otiskem rovným otisku z prvního kroku (bez `saved`, bez kódu chyby); krok 5: Z1 a Z2 `cancelled`, `version = 1`, žádný záznam `booking.deleted`; krok 6: výsledek `saved`, `done` přesně Z1 a Z2; krok 7: Z1 a Z2 nejsou, u každé právě jeden záznam `booking.deleted`

## TC-11-47: Když před potvrzením zmizí poslední zrušená rezervace ze seznamu, nic se nesmaže a aplikace to řekne

- **AK:** US-11/AK13
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, den X; jediná zrušená „Z“ 09:00 až 10:00 a čekající „P“ 11:00 až 12:00 (jen ve varování); majitelka ve dvou záložkách A a B. Kód: když při potvrzení už není žádná zrušená rezervace, server otisk nezkoumá a vrátí prázdné `saved` (`api.ts:834`, štítek `kód`: AK13 říká „ukáže nový seznam“, nový seznam je prázdný).
- **Kroky:**
  1. V záložce A majitelka ukáže zrušené rezervace dne X; test vyhodnotí odpověď (`confirm`, otisk jen se Z, `kept` jen s P).
  2. V záložce B majitelka smaže Z jednotlivě (dvojí odeslání na detailu podle US-10); test u každého ze dvou odeslání přečte vlastní odpověď (HTTP 200; první odeslání je `"status":"confirm"`, druhé přesměrování na `/sprava` bez strukturovaného výsledku, hlavička `x-action-redirect`, viz TC-11-38) a počká na adresu `/sprava`.
  3. Test přečte stav P a záznamy `audit_log` Z a P.
  4. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  5. Test vyhodnotí odpověď a přečte text formuláře.
  6. Test přečte stav P a záznamy `audit_log` Z a P.
- **Očekávaný výsledek:** Seznam se změnil, zastaralé potvrzení nic nesmaže (AK13) a aplikace řekne, že žádná zrušená rezervace není; P zůstane.
- **Důkaz:** krok 5: odpověď HTTP 200 s výsledkem `saved`, prázdným `done` a `kept` s P, text „Ve vybraných dnech není žádná zrušená rezervace.“ z `data/`; kroky 3 a 6: Z není, právě jeden záznam `booking.deleted` (ze záložky B, po kroku 4 nepřibyl), P `pending`, `version = 1`, žádný záznam

## TC-11-48: Změna dnů ve formuláři po zobrazení seznamu: potvrzení smazání nic nesmaže a formulář ukáže nový seznam

- **AK:** US-11/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** blok dnů W, původní rozmezí X až X+1, po změně X až X+2; zrušené „Z1“ dne X 09:00 až 10:00, „Z2“ dne X+1 10:00 až 11:00 a „Z3“ dne X+2 10:00 až 11:00. Kontrola cizích dat pokrývá X-1 až X+3 a provede se před prvním zápisem testu. Doplňuje TC-11-37, které stejnou věc ověřuje na úrovni požadavků: tady jde o skutečné chování formuláře, kdy majitelka po zobrazení seznamu přepíše pole „Poslední den“ a klikne na „Smazat natrvalo“ (tlačítko odešle pole `from`, `to` i `confirm` z jednoho formuláře, `delete-range-form.tsx:39-50`). Specifikace M-12/AK4, AK13 („k jinému rozmezí“).
- **Kroky:**
  1. Test přečte stav Z1, Z2 a Z3.
  2. Majitelka vyplní „První den“ dnem X a „Poslední den“ dnem X+1 a ukáže zrušené rezervace; test vyhodnotí odpověď (HTTP 200, `"status":"confirm"`) a zapíše otisk A (Z1 a Z2).
  3. Majitelka přepíše „Poslední den“ na X+2 a seznam znovu neukazuje.
  4. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  5. Test vyhodnotí odpověď, přečte seznam a pole formuláře.
  6. Test přečte stav Z1, Z2 a Z3.
  7. Test začne čekat na odpověď akce a majitelka klikne na nové „Smazat natrvalo“; test vyhodnotí odpověď.
  8. Test přečte stav Z1, Z2 a Z3 a záznamy `audit_log`.
- **Očekávaný výsledek:** Potvrzení k jinému rozmezí, než pro které se ukázal seznam, nic nesmaže a aplikace ukáže nový seznam pro nové rozmezí se třemi rezervacemi (AK13). Po novém potvrzení se smažou všechny tři.
- **Důkaz:** krok 5: odpověď HTTP 200 s `"status":"confirm"`, bez kódu chyby, s otiskem jiným než A, jehož `first` je X a `last` X+2 a `bookings` jsou přesně dvojice `id` a verze Z1, Z2 a Z3 (verze 1), `affected` přesně s těmito třemi `id`; v UI „Počet rezervací: 3“ a jména a telefony Z1, Z2, Z3; pole „Poslední den“ ukazuje X+2; krok 6: všechny tři existují, `cancelled`, `version = 1`, žádný záznam `audit_log`; krok 8: odpověď kroku 7 `"status":"saved"` s `done` přesně Z1, Z2, Z3, žádná z nich není v `bookings`, u každé právě jeden záznam `booking.deleted`
