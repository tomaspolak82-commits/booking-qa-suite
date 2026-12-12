# Test casy: Oprávnění správy (bez přihlášení, cizí a prošlá relace, soukromí kartotéky)

Story: TK-02

## Rozsah

- TK-02/AK1
- TK-02/AK2
- TK-02/AK3
- TK-02/AK4
- TK-02/AK5
- TK-02/AK6
- TK-02/AK7
- TK-02/AK8
- TK-02/AK9
- TK-02/AK11
- TK-02/AK13

## Odloženo

- TK-02/AK10: dávka `docs/test-cases/TK-02-ochrana-formularu.md` (ochrana formulářů hlavičkou Origin; platná cookie, cizí Origin)
- TK-02/AK12: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK14: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK15: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK16: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK17: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK18: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK19: dávka `docs/test-cases/TK-02-ochrana-formularu.md`
- TK-02/AK20: dávka `docs/test-cases/TK-02-ochrana-formularu.md`

## Otázky pro zadavatele

- **Q1:** AK2 říká, že server při potvrzení bez přihlášení „vrátí chybu“. Potvrzení z přehledu rezervací (`confirmAction`, `app_src/src/app/actions.ts:99-110`) žádnou chybu nevrací: bez přihlášení modul potvrzení odmítne (`app_src/src/modules/bookings/api.ts:631-632`), akce nic nevrátí a stránka se jen znovu vykreslí, takže ukáže přihlašovací formulář (komentář v kódu: „the refreshed page shows the real state: the login form without a session“). Potvrzení z detailu rezervace (`confirmFromDetailAction`, `app_src/src/app/sprava/admin-actions.ts:159`) chybu vrací (kód `NOT_LOGGED_IN`, „Přihlášení vypršelo. Přihlaste se prosím znovu.“). AK1 u výpisu připouští „chybu nebo přihlašovací formulář“, AK2 jen „chybu“. Návrh: u potvrzení z přehledu stačí, že rezervace zůstane čekající, nevznikne auditní záznam ani karta klienta a odpověď žádnou chybu o rezervaci neprozradí (TC-02-64); přihlašovací formulář v překreslené stránce se bere jako odmítnutí stejně jako u AK1. Kdyby AK2 mělo platit doslova (odpověď s chybou i u potvrzení z přehledu), TC-02-64 spadne a vznikne report chyby aplikace. Podklad: noční rozhodnutí (C) v `docs/decisions.md`, oddíl „TK-02 Q1, potvrzení z přehledu bez přihlášení“ (druhý názor Codex a Gemini, Tomáš ho může změnit): TC-02-64 přijme přihlašovací formulář jen se všemi invarianty (rezervace čekající, žádný audit ani karta, odpověď bez dat rezervace); kdyby Tomáš zvolil doslovné čtení, TC-02-64 bude čekat chybovou odpověď a padat na schváleném reportu chyby.
  - **Odpověď (Tomáš, 2026-12-12):** souhlas s Návrhem („určitě nechceme připouštět chybu, souhlas s tebou“): přihlašovací formulář v překreslené stránce se bere jako odmítnutí, jen když platí všechny invarianty (TC-02-64). AK2 je sjednocené s AK1 („vrátí chybu nebo přihlašovací formulář“).

## Společné zásady dávky

Platí pro všechny test casy níže, aby se neopakovaly v každém z nich.

- **Číslování.** TK-02 používá čísla od 61, protože kontrola test casů přijímá jen tvar `TC-nn-nn` a TK-02 tak sdílí číslo s US-02 (stejně jako TK-04 v `docs/test-cases/TK-04-integrita-dat-a-soubezna-odeslani.md`). Tato dávka má `TC-02-61` až `TC-02-80`, druhá dávka TK-02 od `TC-02-81`.
- **Navázání na US-08.** Jak vzniká a končí přihlášení, jak se pozná viditelná správa a přihlašovací formulář (nadpis „Přihlášení“, pole „Heslo“; navigace „Správa“, tlačítko „Odhlásit“, `overview-day`) a jak se posouvá `expires_at` řádku session, popisuje `docs/test-cases/US-08-prihlaseni-majitelky.md` (Společné zásady). Tady se to neopakuje. Přihlášení a vypršení z pohledu majitelky ověřuje US-08, tady se ověřuje, že každá operace a každý výpis správy odmítne požadavek, který přihlášení nemá. Kontrola v kódu: každá operace modulů `bookings`, `clients`, `services`, `settings` a `audit` volá `requireOwner` jako první věc (`app_src/src/modules/auth/api.ts:56-59`, kontrola v bráně v TC-02-71); platnost session pak rozhoduje databáze (`app_src/src/modules/auth/db/repository.ts:54-61`, štítek `kód` u všech podrobností, které spec nepředepisuje).
- **Požadavek mimo prohlížeč.** Stránky se čtou požadavkem `GET` fixturou `request` Playwrightu, bez prohlížeče. Operace správy jsou serverové akce Next.js (`POST`, hlavička `next-action`, tělo `multipart/form-data`); ve vlastním prohlížeči se neoprávněná tlačítka nezobrazí (kontext TK-02), takže test pošle kopii požadavku (`support/replay.ts`, `CapturedSubmission`, postup jako v `docs/test-cases/US-05-odolnost-odeslani.md`, „Zachycený požadavek a jeho opakování“). Postup: (1) test vloží do databáze vlastní platnou session (viz „Session a cookie“) a nastaví ji do kontextu prohlížeče; (2) majitelka v prohlížeči provede operaci nad **vzorovým** záznamem a test zachytí její požadavek (adresa, `next-action`, `content-type` s hranicí, `origin`, tělo); (3) test pošle kopii s vyměněnými poli (`withFields`: id, `version`, případně nová hodnota) a **bez cookie** nebo s cookie podle test casu, s tou samou adresou v `x-forwarded-for`, na **cílový** záznam, který připravil zvlášť a který se při správném chování nesmí změnit. Operace, jejíž první odeslání jen ptá (smazání rezervace, klienta, dnů, hromadné zrušení), se zachycuje z odeslání, které opravdu mění (druhé, s polem `confirm`), protože první odeslání pole `confirm` nemá a `withFields` pole nikdy nepřidá.
- **Co sada zatím nemá (jen pojmenování pro buildera).** (a) `withHeaders` / `withoutHeader` u `CapturedSubmission` (kopie bez hlavičky `cookie`, s jinou hodnotou `cookie`, s jiným `origin`); dnes `of()` bere všechny hlavičky včetně cookie a `send()` je neumí měnit. (b) fixtura `testOwner` v `support/`: vloží řádek do `sessions` (viz níže), vrátí hodnotu cookie, umí `expire`, číst řádek a po testu session smaže; dále funkce na `login_attempts` podle adresy podle US-08. (c) zápis karet klientů a poznámek (`clients`, `client_notes`) a řádku `audit_log` přímo do databáze s úklidem; `support/clients.ts` dnes umí jen jedinečné jméno a telefon. (d) page objecty správy (výpis, detail, služby, nastavení, blokace, ruční zápis, rušení dnů, kartotéka, audit), jediné místo s lokátory. (e) zachycení požadavku z formulářů správy (`next-action`, pole podle jména). (f) **Izolovaný klient kopie:** nový `APIRequestContext` bez uložených cookie a bez sdíleného `storageState` pro každou kopii (cookie jen výslovně v hlavičce; jinak by `request` fixture nebo předchozí `Set-Cookie` mohly cookie doplnit sami); změna, nahrazení a odebrání hlaviček `cookie`, `origin` (`withHeader`, `withoutHeader`); odeslání **bez následování přesměrování** (`maxRedirects: 0`); **zachycení hlaviček odpovědi** (`set-cookie`, `x-action-redirect`, `location`, `content-type`), dnes `Answer` v `support/replay.ts` nese jen stav a text. (g) **Ověření vzorové kopie u každé akce:** než se kopie použije, pomocník ověří, že vzorový požadavek je `POST` s `next-action`, `content-type` `multipart/form-data` a že pole, která test mění (`bookingId`, `version`, `serviceId`, `clientId`, `noteId`, `confirm`, hodnoty), jsou v těle právě jednou (`withFields` to hlídá); jinak `BLOKOVÁNO`. (h) **Katalog akcí:** `next-action` ID a tvar polí všech 22 akcí správy se zachytí jednou za běh a sdílí; cíle, data a cookie má každý test case vlastní. (i) **Kontrola zdroje v bráně** pro TC-02-71 píše hlavní relace v údržbě soudců (viz tam, „Pro buildera“); seznam akcí pokrytých HTTP testy TC-02-65 až 67 musí být v `data/`, aby ho četl test i kontrola.
- **Session a cookie.** Platnou session si test vyrobí sám: náhodný obsah cookie (`randomBytes(32)` v base64url), do `sessions` vloží `token_hash` = SHA-256 (hex) obsahu, `expires_at = now() + 1 hodina`, `password_set_at` = `owner.updated_at` (`app_src/src/modules/auth/db/schema.ts:19-24`, `repository.ts:40-61`), a po testu řádek smaže. Nepoužívá se heslo majitelky, takže test nezávisí na tom, zda Chromium uloží cookie `Secure` z `http://127.0.0.1` (`docs/test-cases/US-08-prihlaseni-majitelky.md`, bod o cookie `Secure`): cookie se do kontextu prohlížeče vloží přes `context.addCookies` s hodnotou z databáze. Kdyby kontext cookie `__Host-session` po vložení nepoužil (správa se po obnovení ukáže jako přihlašovací formulář), je výsledek `BLOKOVÁNO`, ne pád. Do požadavku mimo prohlížeč se cookie dává hlavičkou `Cookie: __Host-session=<hodnota>`. Neplatné varianty cookie (vymyšlená, prošlá, po odhlášení) jsou v TC-02-65 až TC-02-67.
- **Co je odmítnutí.** Požadavek, který má správu odmítnout, musí dát obě věci dohromady: (1) odpověď (níže) a (2) databázi beze změny. Odpověď samotná nestačí, protože odpověď „OK“ bez zápisu i zápis s chybovou odpovědí jsou dvě různé chyby. Databáze se čte před požadavkem a po něm; cílový záznam má jedinečné jméno a jedinečné ID, takže jeho `audit_log` se hledá podle `entity_id` (tabulka není uklizená po jiných testech, proto se nepoužívá absolutní počet kromě jedinečných ID).
- **Odpověď na akci bez přihlášení.** U akcí se stavem (`AdminFormState`, `app_src/src/app/sprava/admin-actions.ts:68-88`) HTTP 200, tělo nese `"status":"error"` a `"code":"NOT_LOGGED_IN"` (`refusedMarkers('NOT_LOGGED_IN')` v `support/replay.ts`) a nenese `"status":"saved"` ani `"status":"confirm"`; kód chyby a jeho text („Přihlášení vypršelo. Přihlaste se prosím znovu.“, `app_src/src/texts/cs.ts:385`) jsou štítek `kód`, AK říká jen „chyba“. Kód chyby `NOT_LOGGED_IN` (ne `INVALID_INPUT` nebo `STALE`) dokazuje, že odmítnutí je kvůli přihlášení, ne kvůli rozbité kopii požadavku. Odpověď nesmí obsahovat údaje, které by akce po přihlášení vrátila: jména a telefony dotčených rezervací, otisk (`fingerprint`), počet poznámek (v odpovědi hledá test jedinečné hodnoty cílového záznamu). Odpověď, která není HTTP 200, je pád testu, ne `BLOKOVÁNO`; `BLOKOVÁNO` je jen odpověď, která nenese ani stav `saved`/`confirm`, ani `error` při kontrolní větvi níže.
- **Kontrolní větev (kopie je platná).** Test před odmítnutím ověří na tomtéž cíli, že kopie s platnou cookie (jinak shodná) operaci přijme: odpověď má stav `saved` nebo `confirm` (první odeslání mazacích operací jen ptá), u akcí s přesměrováním nebo bez stavu odpověď podle bodu „Odpovědi akcí, které nevrací `saved`“. Odpověď se stavem `error` s jiným kódem než `NOT_LOGGED_IN` nebo bez stavu znamená chybný požadavek a je `BLOKOVÁNO` (test nic nedokazuje). Kontrolní větev se dělá na **zvláštním** třetím záznamu, aby cíl zůstal netknutý, a u operací, které se při přijetí provedou (zrušení, úprava, uložení nastavení), se provede jen na tomto třetím záznamu. Tvar odpovědi se ověří na odpovědi prvního (vzorového) odeslání z prohlížeče; kdyby nenesla stav, je výsledek `BLOKOVÁNO` (tvar odpovědi serverové akce se z kódu určit nedá).
- **Odpovědi akcí, které nevrací `saved` (oprava kontrolních větví).** Kontrolní větev nesmí u každé akce čekat `"status":"saved"`. Podle kódu: `loginAction` po úspěchu nastaví cookie a volá `redirect("/sprava")` (`app_src/src/app/actions.ts:81-88`); `logoutAction` smaže session a cookie a volá `redirect("/sprava")` (:91-97); `confirmAction` nic nevrací (`void`) a jen překreslí stránku (:99-110); `createManualBookingAction` po uložení volá `redirect` na `/sprava/rezervace/<id>` (`app_src/src/app/sprava/admin-actions.ts:228-233`), `deleteBookingAction` na `/sprava` (:264-278), `deleteClientAction` na `/sprava/klienti` (:366-378); první odeslání mazání, hromadného zrušení a smazání dnů a ruční zápis s varováním nebo s volbou klienta vrací `"status":"confirm"`; ostatní akce správy vrací `"status":"saved"`. Očekávaná odpověď přijaté kopie je tedy u akcí s přesměrováním **hlavička přesměrování** (`x-action-redirect` nebo `location` s uvedenou cestou; přesměrování se nenásleduje, tvar hlavičky z kódu neplyne a test ho přečte z odpovědi vzorového odeslání v prohlížeči, jinak `BLOKOVÁNO`) a u `confirmAction` HTTP 200 bez stavu; účinek v databázi se ověřuje vždy zvlášť: nová nebo změněná řádka u ruční rezervace (id z cesty přesměrování) a u potvrzení, smazaná řádka u smazání rezervace i klienta, smazaná session u odhlášení, nová session u přihlášení. **Odmítnutá** kopie takových akcí vrací stav `error` s `NOT_LOGGED_IN` (akce se stavem, `run` vrací chybu před přesměrováním: `state.status === "saved"` je false), bez hlavičky přesměrování; u `confirmAction` platí Q1.
- **Matice operací správy (AK3, AK4).** „Operace správy“ jsou všechny. **Stránky (čtení):** `/sprava`, `/sprava/rezervace/<id>`, `/sprava/rezervace/nova`, `/sprava/sluzby`, `/sprava/nastaveni`, `/sprava/blokace`, `/sprava/zrusit-dny`, `/sprava/klienti`, `/sprava/klienti/<id>`, `/sprava/audit`; ty společně volají čtecí exporty `ownerOverview`, `bookingDetail`, `bookingNames`, `ownerBlocks`, `clientBookings`, `clientsWithBookings`, `clientChoices`, `clientList`, `clientCard`, `listAllServices`, `getOwnerSettings` a `listAudit`; výpis 17 exportů modulu rezervací ověřuje TC-02-71. **Akce (zápis), celkem 22:** `confirmAction` (`app_src/src/app/actions.ts:99`) a 21 akcí v `app_src/src/app/sprava/admin-actions.ts`: `saveServiceAction`, `setServiceActiveAction`, `deleteServiceAction`, `saveScheduleAction`, `saveRulesAction`, `saveContactAction`, `confirmFromDetailAction`, `cancelBookingAction`, `updateBookingAction`, `createManualBookingAction`, `addBlockAction`, `removeBlockAction`, `deleteBookingAction`, `cancelRangeAction`, `deleteRangeAction`, `assignClientAction`, `updateClientAction`, `addNoteAction`, `updateNoteAction`, `deleteNoteAction`, `deleteClientAction`. Každá akce má vlastní cílový záznam a **dotčený řádek**, který se před a po porovná celý: rezervace (`status`, `version`, `client_id`, jméno, telefon, začátek a konec, `updated_at`), služba (všechna pole a `active`), rozvrh a pravidla a kontakt (všechny řádky), blokace (řádek a počet), karta a poznámka (všechna pole a `version`), počet karet a rezervací s jedinečným jménem; k tomu řádky `audit_log` podle `entity_id` cíle (0 před i po). Vícefázové akce (smazání, hromadné operace) se v kopii posílají **dvěma způsoby**: první odeslání (ptá se) a druhé s platným otiskem z oprávněného prvního odeslání; obě bez přihlášení musí skončit `NOT_LOGGED_IN`. U kopií, které posílají nové hodnoty, se hodnoty volí rozlišitelné od uložených.
- **Ozvěna vlastního vstupu a únik dat.** Akce správy při odmítnutí vracejí zpět **odeslané** hodnoty formuláře (`run` vrací `values`, `app_src/src/app/sprava/admin-actions.ts:61-84`), aby formulář nezůstal prázdný. To není únik. Test proto v odpovědi hledá jen (a) hodnoty, které sám neposlal a které leží v databázi (jméno, telefon, adresa, poznámka a název služby cílového záznamu, texty poznámek, otisk, `noteCount`, seznam dotčených rezervací) a (b) zakázaná pole (`fingerprint`, `noteCount`, `affected`, `kept`, `violations`). Hodnoty, které kopie sama obsahuje (např. nové jméno v úpravě), se nehledají; test je z hledání výslovně vyloučí a ověří kontrolní větví, že by jinak byly nalezeny.
- **Výpis a stránky bez přihlášení.** Stránka správy bez přihlášení odpoví HTTP 200 a místo správy vykreslí formulář „Přihlášení“ (`app_src/src/app/sprava/admin-section.tsx:47`; stránky jsou v aplikaci všechny stejné, `LoginForm`). Test prohledá celý obsah, který prohlížeč dostal, jako v dávce `docs/test-cases/US-02-pracovni-doba-a-soukromi.md` (Společné zásady, „Co všechno prohlížeč dostane“): (1) HTML dokumentu (`response.text()`), (2) data pro React v HTML (`reactDataIn` z `support/exposure.ts`), (3) tentýž `GET` s hlavičkou `RSC: 1` (odpověď musí mít typ `text/x-component`, jinak `BLOKOVÁNO`). Hledané hodnoty jsou jedinečné, jen z ASCII (`requireSearchableTexts`), v zápisech jako ve zmíněné dávce (u telefonu čtyři zápisy, `ACCEPTED_PHONE_SPELLINGS`). Kontrolní větev: tentýž požadavek s platnou cookie musí v každém obsahu zvlášť najít aspoň jednu z hledaných hodnot (jinak `BLOKOVÁNO`: příprava dat nebo hledání nefunguje). Stránka bez přihlášení musí navíc obsahovat nadpis „Přihlášení“ a nesmí obsahovat tlačítko „Odhlásit“ ani navigaci „Správa“.
- **Rozlišitelná data.** Každý test si připraví vlastní záznamy s jedinečnými hodnotami (jméno „QA Sprava jmeno <jedinečný>“, telefon z `uniquePhone`, poznámka, název služby, adresa, jen ASCII). Rezervace se píše přímo do databáze (`insertOccupying`, stav `pending` nebo `confirmed`) na den D = první otevřený den od pozítří a uklízí se po testu; služby přes `testServices.create`; ostatní podle pomocníků výše. Čas se tu neřeší hodinami serveru; platnost session (databázový `now()`) se řeší posunem `expires_at` v databázi (`docs/decisions.md`, „Řízení času aplikace“, bod 3).
- **Počet řádků audit_log a sessions.** `audit_log` ani `booking_submissions` se nečte absolutně, jen podle jedinečného `entity_id` cílového záznamu (nula řádků před i po). `login_attempts` se tu nepoužívá.

## TC-02-61: Výpis rezervací správy bez cookie nevydá žádná data

- **AK:** TK-02/AK1
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** den D; v databázi čekající rezervace „R1“ a potvrzená „R2“ na den D s jedinečnými údaji (jméno, telefon, název služby), obě neaktivní nebo vlastní služba testu; žádná cookie. Kód: výpis je stránka `/sprava` (ne serverová akce), která v `AdminSection` volá `ownerOverview(token, …)` a při chybě vykreslí formulář (`app_src/src/app/sprava/admin-section.tsx:43-47`); `ownerOverview` ověří přihlášení dřív než čte rezervace (`app_src/src/modules/bookings/api.ts:582-583`).
- **Kroky:**
  1. Test zapíše R1 a R2 a ověří v databázi, že existují.
  2. Test pošle `GET /sprava?pohled=den&den=<D>` bez hlavičky `cookie` a přečte HTML.
  3. Test pošle tentýž požadavek s hlavičkou `RSC: 1` a přečte odpověď.
  4. Test prohledá oba obsahy a data pro React z HTML na jméno, telefon (čtyři zápisy) a název služby obou rezervací.
  5. Kontrolní větev: test pošle tentýž požadavek s platnou cookie.
- **Očekávaný výsledek:** Obě odpovědi mají HTTP 200 a ukazují přihlašovací formulář; žádný údaj rezervace R1 ani R2 v nich není. Navigace „Správa“, tlačítko „Odhlásit“ ani `overview-day` v nich nejsou (AK1: server žádná data nevydá, i když požadavek nepřišel ze stránky se skrytým tlačítkem).
- **Důkaz:** těla odpovědí (HTTP 200, nadpis „Přihlášení“, 0 shod hledaných hodnot ve všech obsazích); kontrolní větev: s platnou cookie obsahuje každý obsah jméno nebo název služby R1; databáze: R1 a R2 existují

## TC-02-62: Ostatní stránky správy bez cookie nevydají data

- **AK:** TK-02/AK1
- **Typ:** hraniční
- **Vrstva:** API
- **Předpoklady:** jako TC-02-61, navíc vlastní aktivní služba s jedinečným názvem a jedinečným popisem, jedinečný kontaktní telefon majitelky nastavený testem (po testu se vrátí původní, fixtura `testContact`), blokace na den D (`testBlocks`). Kód: každá stránka správy bere data z modulu, který ověřuje přihlášení jako první (`app_src/src/app/sprava/rezervace/[id]/detail-section.tsx:17-19`, `nastaveni/settings-section.tsx:11-12`, `sluzby/services-section.tsx:11-12`, `blokace/blocks-section.tsx:11-12`, `rezervace/nova/manual-section.tsx:14-15`, `zrusit-dny/cancel-range-section.tsx:11-12`); spec přímo jmenuje jen výpis (Z-2/AK1), ostatní stránky jsou doplněné z Z-2 („Každá operace správy ověřuje přihlášení na serveru“). Stránka `/sprava/rezervace/<id>` ukazuje i údaje klienta a poznámku rezervace.
- **Kroky:**
  1. Test zapíše data a vezme ID rezervace R1.
  2. Test pošle bez cookie `GET` na `/sprava/rezervace/<id R1>`, `/sprava/sluzby`, `/sprava/nastaveni`, `/sprava/blokace`, `/sprava/rezervace/nova` a `/sprava/zrusit-dny` (šest požadavků) a přečte HTML.
  3. Test prohledá každé HTML i data pro React na všechny jedinečné hodnoty (jméno, telefon, poznámka, název a popis služby, kontaktní telefon).
  4. Test pošle `GET /sprava/rezervace/<ID, které neexistuje>` bez cookie a porovná odpověď s odpovědí pro existující ID.
  5. Kontrolní větev: tytéž požadavky s platnou cookie.
- **Očekávaný výsledek:** Všech šest stránek odpoví HTTP 200, ukáže přihlašovací formulář a žádnou jedinečnou hodnotu. Stránka neexistující rezervace bez přihlášení nevrátí `404`, ale stejný přihlašovací formulář jako stránka existující rezervace; tím nikdo bez přihlášení nezjistí, jaké rezervace existují (`detail-section.tsx:17-19`: chyba přihlášení se vyhodnotí dřív než „nenalezeno“).
- **Důkaz:** šest těl odpovědí (HTTP 200, nadpis „Přihlášení“, 0 shod); stav odpovědi pro neexistující ID = HTTP 200 stejně jako pro existující; kontrolní větev: s platnou cookie ukáže každá stránka aspoň jednu ze svých jedinečných hodnot

## TC-02-63: Potvrzení z detailu rezervace bez přihlášení vrátí chybu, rezervace zůstane čekající a nevznikne auditní záznam

- **AK:** TK-02/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** vzorová čekající rezervace „V“ (potvrdí se v prohlížeči, ze zachycení vznikne kopie), cílová čekající rezervace „C“ s jedinečným jménem a telefonem (tvar „777 123 456“), třetí čekající rezervace „K“ pro kontrolní větev; v databázi k „C“ nesmí existovat karta klienta se stejným jménem ani telefonem. Akce: `confirmFromDetailAction` (`app_src/src/app/sprava/admin-actions.ts:159-165`); detail rezervace posílá pole `bookingId`, `version` a `client` (výběr karty). Kód: potvrzení bez přihlášení skončí chybou `NOT_LOGGED_IN` dřív, než se čte rezervace (`app_src/src/modules/bookings/api.ts:631-632`).
- **Kroky:**
  1. Test zapíše V, C a K, přečte `status`, `version`, `client_id` rezervace C a počet karet klientů se jménem C.
  2. Majitelka (platná cookie v prohlížeči) otevře detail V a potvrdí ji; test zachytí požadavek serverové akce a odpověď.
  3. Test pošle kopii zachyceného požadavku s `bookingId` a `version` rezervace K a s platnou cookie (kontrolní větev); K je potvrzená.
  4. Test pošle kopii s `bookingId` a `version` rezervace C bez hlavičky `cookie`.
  5. Test přečte odpověď a stav C v databázi.
- **Očekávaný výsledek:** Odpověď na krok 4 má stav `error` a kód `NOT_LOGGED_IN`; rezervace C zůstala `pending`, má původní `version` a žádný `client_id`; nevznikl žádný řádek `audit_log` s `entity_id` rezervace C; nevznikla karta klienta s jejím jménem (potvrzení by ji jinak vytvořilo, `app_src/src/modules/bookings/api.ts:647-651`).
- **Důkaz:** odpověď kroku 4 (HTTP 200, `"status":"error"`, `"code":"NOT_LOGGED_IN"`, 0 výskytů jména a telefonu C); databáze: C `status = 'pending'`, `version` shodná s krokem 1, `client_id is null`, 0 řádků `audit_log` s `entity_id` = id C, 0 karet se jménem C; kontrolní větev: K po kroku 3 `status = 'confirmed'`

## TC-02-64: Potvrzení z přehledu bez přihlášení nic nezmění a neprozradí rezervaci

- **AK:** TK-02/AK2
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** vzorová čekající rezervace „V“, cílová „C“ a kontrolní „K“ jako v TC-02-63. Akce: `confirmAction` (`app_src/src/app/actions.ts:99-110`), tlačítko „Potvrdit“ v liště čekajících rezervací a v dni přehledu (`admin-section.tsx:22-29`); posílá pole `bookingId` a `client`. Chování bez přihlášení je v kódu jiné než u detailu: akce nevrací stav, stačí jí překreslení stránky (viz otázku Q1). Do jejího vyřešení test dokazuje jen to, co plyne z AK2 i z kódu: rezervace beze změny, žádný auditní záznam, žádná karta a v odpovědi žádný údaj C.
- **Kroky:**
  1. Test zapíše V, C, K a přečte stav C jako v TC-02-63.
  2. Majitelka (platná cookie) potvrdí V v přehledu na `/sprava?pohled=den&den=<D>`; test zachytí požadavek.
  3. Test pošle kopii s `bookingId` rezervace K a s platnou cookie (kontrolní větev).
  4. Test pošle kopii s `bookingId` rezervace C bez hlavičky `cookie` a přečte odpověď.
  5. Test přečte stav C v databázi.
- **Očekávaný výsledek:** Rezervace C zůstala čekající; žádný zápis auditu, žádná karta klienta. Odpověď neobsahuje jméno ani telefon C (podle Q1 případně i chybu; podle návrhu stačí překreslená stránka s přihlašovacím formulářem).
- **Důkaz:** databáze: C `status = 'pending'`, `version` beze změny, `client_id is null`, 0 řádků `audit_log` s `entity_id` = id C, 0 karet se jménem C; odpověď kroku 4: HTTP 200 a 0 výskytů jména a telefonu C; kontrolní větev: K po kroku 3 `confirmed`

## TC-02-65: Vymyšlená cookie se chová jako žádná: chyba a žádná změna

- **AK:** TK-02/AK3
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** matice všech operací správy ze Společných zásad („Matice operací správy“): 10 stránek a 22 akcí; každá akce má vlastní cílový záznam a dotčený řádek, vzorové zachycení všech akcí (katalog). Cookie „M“ je vymyšlená: 43 náhodných znaků base64url (tvar skutečné cookie, nikdy nevložená do databáze). Varianty cookie na zástupných operacích (čtení `/sprava` a potvrzení z detailu): (b) platná hodnota s **jedním změněným posledním znakem**, (c) platná hodnota pod jiným názvem (`session=` místo `__Host-session=`), (d) prázdná hodnota `__Host-session=`. Kód: `requireOwner` vezme hodnotu cookie, spočítá SHA-256 a hledá řádek `sessions`; nenalezení = `NOT_LOGGED_IN` (`app_src/src/modules/auth/api.ts:56-59`, `repository.ts:54-61`); prázdná hodnota se bere jako chybějící (`!token`).
- **Kroky:**
  1. Test připraví cíle všech 22 akcí a čtyři sady dat pro stránky (rezervace, služby, karta a poznámky, blokace, audit) s jedinečnými hodnotami a přečte dotčené řádky.
  2. Smyčka přes 22 akcí: test pošle kopii s cookie „M“ (vícefázové akce dvakrát: první odeslání a druhé s platným otiskem, viz Matice) a přečte odpověď.
  3. Smyčka přes 10 stránek: test pošle `GET` (a u každé i `GET` s `RSC: 1`) s cookie „M“ a prohledá odpověď na jedinečné hodnoty příslušných záznamů.
  4. Varianty (b), (c), (d): test pošle na `/sprava` a na potvrzení z detailu cílové rezervace tytéž požadavky s cookie dané varianty.
  5. Test po každé akci přečte dotčený řádek a `audit_log` cíle.
- **Očekávaný výsledek:** Všech 22 akcí a všech 10 stránek se chová jako požadavek bez cookie (AK3): akce vrátí chybu `NOT_LOGGED_IN` bez přesměrování (u `confirmAction` podle Q1), stránka ukáže přihlašovací formulář bez údajů záznamů. Žádný cíl se nezměnil, žádná služba, blokace, rezervace, karta ani poznámka nevznikly. Varianty (b) až (d) dopadnou stejně.
- **Důkaz:** pro každou ze 22 akcí **vlastní odpověď** (`"status":"error"`, `"code":"NOT_LOGGED_IN"`, bez hlavičky přesměrování, bez zakázaných polí, nálezy jen podle Společných zásad „Ozvěna vstupu“) a vlastní porovnání dotčeného řádku před a po plus 0 řádků `audit_log` s `entity_id` cíle; pro každou stránku HTTP 200, nadpis „Přihlášení“ a 0 shod jedinečných hodnot (HTML, data React, `RSC: 1`); pro varianty (b) až (d) odpověď akce a stránky každé zvlášť; počet řádků `sessions` beze změny; kontrolní větev: tentýž katalog požadavků s platnou cookie na třetí záznamy projde podle Společných zásad (u čtení najde jedinečnou hodnotu v každém obsahu)

## TC-02-66: Prošlá session neplatí, i když cookie v požadavku je; hranice je přesně 12 hodin

- **AK:** TK-02/AK3
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** matice všech 22 akcí a 10 stránek jako v TC-02-65 (cíle, dotčené řádky, katalog zachycených akcí). Test vloží dvě session. Session „P“: `created_at = now() - 12 hodin`, `expires_at = now()` (jedním příkazem; platí jen dokud `expires_at > now()`, `app_src/src/modules/auth/db/repository.ts:59`, takže od dalšího dotazu je prošlá; tak se testuje hranice 12 hodin ze US-08/AK4). Session „H“: `expires_at = now() - 1 hodina`. Databázové hodiny se nemění a hodiny serveru na platnost session nepůsobí (`docs/decisions.md`, „Řízení času aplikace“, bod 3). Řádek session zůstává v tabulce (`sessions` se čistí až při dalším přihlášení, `repository.ts:42`), takže odmítnutí je kvůli času, ne kvůli smazanému řádku.
- **Kroky:**
  1. Test připraví cíle a přečte dotčené řádky všech 22 akcí; vloží session „P“ a „H“ a ověří, že oba řádky existují.
  2. Smyčka přes 22 akcí a pro obě session „P“ i „H“: test pošle kopii s cookie této session a přečte odpověď.
  3. Smyčka přes 10 stránek (a `RSC: 1`) a obě session: test pošle `GET` a prohledá odpověď na jedinečné hodnoty záznamů.
  4. Kontrolní větev: test vloží platnou session s `expires_at = now() + 2 minuty` a pošle tentýž katalog požadavků (akce na třetí záznamy, čtení najde jedinečnou hodnotu).
  5. Test po každé akci přečte dotčený řádek a řádky obou prošlých session. Rozdíl `>` a `>=` v databázovém dotazu (`repository.ts:59`) se zvenku nerozliší, test ho nerozlišuje.
- **Očekávaný výsledek:** S prošlou session se všech 22 akcí a 10 stránek chová jako bez cookie (`NOT_LOGGED_IN`, přihlašovací formulář; AK3). Žádný cíl se nezměnil. Session s dvěma minutami do konce funguje.
- **Důkaz:** pro každou akci a každou session vlastní odpověď (`"code":"NOT_LOGGED_IN"`, bez přesměrování) a **celý dotčený řádek před a po shodný** (rezervace: `status`, `version`, `client_id`, jméno, telefon, začátek a konec, `updated_at`; služba, rozvrh, pravidla, kontakt, blokace, karta, poznámka podle Společných zásad) a 0 řádků `audit_log` s `entity_id` cíle; pro stránky nadpis „Přihlášení“ a 0 shod; databáze: řádky „P“ a „H“ existují a `expires_at <= now()`; kontrolní větev: akce na třetích záznamech projdou a stránky ukážou jedinečnou hodnotu

## TC-02-67: Cookie po odhlášení neplatí na žádné operaci správy

- **AK:** TK-02/AK3
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** matice všech 22 akcí a 10 stránek jako v TC-02-65 (cíle, dotčené řádky, katalog zachycených akcí). Test vloží platnou session a vloží její cookie do kontextu prohlížeče; po odhlášení se stejná hodnota cookie pošle ručně hlavičkou (prohlížeč ji po odhlášení smaže, `app_src/src/app/actions.ts:94-96`). Odhlášení maže řádek session (`app_src/src/modules/auth/api.ts:62`), takže stará cookie nenajde nic (podobně TC-08-08, tady pro operace, ne pro stránku).
- **Kroky:**
  1. Majitelka s platnou cookie otevře `/sprava` a test ověří, že správa je vidět.
  2. Kontrolní větev: ještě před odhlášením test pošle s touto cookie tentýž katalog požadavků na třetí záznamy (akce projdou podle Společných zásad, čtení najde jedinečnou hodnotu); odhlašovací akce se v katalogu pouští až poslední.
  3. Majitelka klikne na „Odhlásit“ a test počká na přihlašovací formulář; test ověří, že řádek session už v databázi není.
  4. Smyčka přes 22 akcí: test pošle kopii s cookie, kterou majitelka před odhlášením měla, na cílové záznamy a přečte odpověď.
  5. Smyčka přes 10 stránek (a `RSC: 1`): test pošle `GET` s touž cookie.
- **Očekávaný výsledek:** Po odhlášení se všech 22 akcí a 10 stránek chová jako bez cookie (`NOT_LOGGED_IN`, přihlašovací formulář, žádné údaje). Žádný cíl se nezměnil.
- **Důkaz:** databáze: řádek `sessions` s otiskem této cookie neexistuje; pro každou akci vlastní odpověď (`"code":"NOT_LOGGED_IN"`) a celý dotčený řádek před a po shodný, 0 řádků `audit_log` s `entity_id` cíle; pro stránky nadpis „Přihlášení“ a 0 shod; kontrolní větev: katalog z kroku 2 prošel

## TC-02-68: Zrušení, úprava a smazání rezervace bez přihlášení nic nezmění

- **AK:** TK-02/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** tři cílové rezervace „C1“ (zrušení), „C2“ (úprava), „C3“ (smazání), všechny potvrzené s jedinečnými údaji, vzorové rezervace a třetí kontrolní záznamy pro každou operaci. Akce: `cancelBookingAction` (`app_src/src/app/sprava/admin-actions.ts:167-177`, pole `bookingId`, `version`, `cancelledBy`), `updateBookingAction` (:191-206, pole formuláře rezervace a `version`), `deleteBookingAction` (:264-278, `bookingId`, `version`, `confirm`). Pro úpravu se v kopii vymění pole `name` na jiné jedinečné jméno, aby šlo změnu poznat. Kód: všechny tři volají `requireOwner` jako první věc (`app_src/src/modules/bookings/api.ts:306, 697-701, 737`).
- **Kroky:**
  1. Test zapíše C1 až C3 a přečte celý řádek každé (`status`, `version`, `customer_name`, `customer_phone`, `starts_at`, `ends_at`) a počet řádků `bookings` s jejich ID.
  2. Pro každou operaci zachytí test požadavek vzorové rezervace provedený v prohlížeči (zrušení; uložení úpravy; smazání se zachytí z druhého odeslání „Smazat natrvalo“).
  3. Kontrolní větev: kopie s platnou cookie na kontrolní záznamy (zrušení a úprava se provedou, smazání nejdřív jen ptá).
  4. Test pošle bez cookie kopii zrušení na C1, kopii úpravy s novým jménem na C2 a kopii smazání na C3 (pole `confirm` zůstane z vzorového odeslání, tedy neplatné pro C3; samotné odmítnutí kvůli přihlášení tak nezávisí na otisku, platný otisk řeší TC-02-70).
  5. Test přečte řádky C1 až C3 po požadavcích.
- **Očekávaný výsledek:** Každá ze tří operací vrátí chybu (`NOT_LOGGED_IN`) a rezervace C1 až C3 jsou v databázi beze změny: žádná není zrušená ani smazaná a C2 má původní jméno (AK4).
- **Důkaz:** tři odpovědi (`"status":"error"`, `"code":"NOT_LOGGED_IN"`); databáze: řádky C1 až C3 shodné s krokem 1 (včetně `version`), počet řádků `bookings` s těmito ID = 3, 0 řádků `audit_log` s jejich `entity_id`; kontrolní větev: kontrolní záznamy po kroku 3 zrušená, upravená a (po prvním odeslání) nesmazaná

## TC-02-69: Přiřazení klienta, hromadné zrušení dnů a hromadné smazání rezervací bez přihlášení nic nezmění

- **AK:** TK-02/AK4
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** den D2 a D3 (dva po sobě jdoucí otevřené dny od pozítří) s vlastními rezervacemi: potvrzená „A“ (cíl přiřazení; v databázi karta klienta „K1“ s jedinečným jménem), čekající „B“ a „Z“ (zrušená, cíl hromadného smazání) na D2; vzorové zachycení a kontrolní záznamy na zvláštních dnech D4 a D5 (kontrolní dny se nepřekrývají s cílovými, protože hromadné operace působí na celý interval dnů). Akce: `assignClientAction` (`admin-actions.ts:309-315`, `bookingId`, `version`, `client`), `cancelRangeAction` (:282-292, `from`, `to`, `confirm`), `deleteRangeAction` (:296-306). Kód: `assignClient`, `cancelRange` a `deleteRange` volají `requireOwner` jako první (`app_src/src/modules/bookings/api.ts:877, 774, 817`).
- **Kroky:**
  1. Test zapíše data a přečte celé řádky A, B a Z (`status`, `version`, `client_id`, jméno, telefon, začátek, konec).
  2. Pro každou operaci test zachytí požadavek vzorového provedení v prohlížeči (přiřazení na vzorové rezervaci, „Zrušit vše“ pro D4 a „Smazat natrvalo“ pro D5, obojí druhé odeslání s polem `confirm`).
  3. **První odeslání hromadného zrušení samostatně:** test pošle s platnou cookie kopii prvního odeslání (bez `confirm`) na interval D2–D2 a z odpovědi přečte seznam dotčených rezervací a otisk (`fingerprint`); musí být neprázdné, jinak `BLOKOVÁNO`. To je **oprávněné první odeslání**, jen se ptá a nic nemění (`app_src/src/modules/bookings/api.ts:770-790`). Stejně pro hromadné smazání dnů.
  4. Test pošle bez cookie: (a) kopii přiřazení s `bookingId` a `version` rezervace A a `client` = ID karty K1; (b) první odeslání zrušení dnů s `from` = `to` = D2; (c) druhé odeslání zrušení s polem `confirm` = otisk z kroku 3; (d) první odeslání smazání dnů s D2; (e) druhé odeslání smazání s otiskem z kroku 3.
  5. Test přečte řádky A, B a Z po požadavcích a porovná je s krokem 1.
  6. **Kontrolní větev na odděleném kontrolním intervalu** (D4 a D5, nepřekrývají se s D2): oprávněné první odeslání vrátí otisk a seznam kontrolních rezervací, oprávněné druhé odeslání skutečně zruší, resp. smaže kontrolní rezervace. Tak se ví, že kopie umí hromadnou operaci provést.
- **Očekávaný výsledek:** Každá ze šesti kopií (a až e a první odeslání) vrátí `NOT_LOGGED_IN`; A nemá přiřazeného klienta, B zůstala čekající (nezrušená), Z nesmazaná; žádný auditní záznam. Odpověď neobsahuje jména a telefony rezervací dne D2 ani otisk ani seznam dotčených rezervací (hromadné operace by po přihlášení vypsaly dotčené rezervace, `app_src/src/app/sprava/admin-actions.ts:287-290, 301-304`); hledají se jen hodnoty, které test neposlal (Společné zásady, „Ozvěna“).
- **Důkaz:** pět odpovědí (`"code":"NOT_LOGGED_IN"`, bez `fingerprint`, `affected`, `kept`, 0 výskytů jmen a telefonů A, B, Z); databáze: celé řádky A, B a Z shodné s krokem 1 (A `client_id is null`, **`version` B a Z beze změny**, B `status = 'pending'`, Z existuje a `status = 'cancelled'`), 0 řádků `audit_log` s jejich `entity_id`; kontrolní větev na D4 a D5: kontrolní rezervace zrušené (`status = 'cancelled'`, `audit_log` `booking.cancelled`) a smazané (řádek neexistuje, `booking.deleted`)

## TC-02-70: Smazání s platným otiskem potvrzení bez přihlášení rezervaci nesmaže

- **AK:** TK-02/AK4
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** cílová rezervace „C“ a cílový den s rezervacemi „DR“ (hromadné smazání); vzorové zachycení smazání z prohlížeče (druhé odeslání, s polem `confirm`). Smazání rezervace i dnů se provede, jen když pole `confirm` nese otisk vypočítaný serverem z ID a verze (`app_src/src/modules/bookings/api.ts:749-750`); otisk je ale předvídatelný text, kterého se bez přihlášení nelze zmocnit tím, že ho server vrátí, ale útočník by ho mohl sestavit. Test proto otisk získá tím, že majitelka (platná cookie) pošle první odeslání na C a z odpovědi si ho přečte, a pošle ho bez cookie. Kód: `requireOwner` je před kontrolou otisku (`api.ts:737-750`, `817`).
- **Kroky:**
  1. Test zapíše C a DR a přečte jejich řádky.
  2. Test pošle kopii vzorového požadavku (první odeslání, bez `confirm`, pole se v něm nesmí vyskytovat; použije se kopie vzorového prvního odeslání zachycená v prohlížeči) s platnou cookie na C a přečte z odpovědi otisk (`fingerprint`).
  3. Test pošle kopii vzorového druhého odeslání (s polem `confirm`) s `bookingId`, `version` a `confirm` = otisk z kroku 2 pro C bez hlavičky `cookie`.
  4. Totéž pro hromadné smazání dnů (`deleteRangeAction`) s otiskem z odpovědi prvního odeslání a bez cookie.
  5. Test přečte řádky C a DR.
- **Očekávaný výsledek:** Obě odeslání s platným otiskem bez přihlášení vrátí `NOT_LOGGED_IN`; C a DR zůstaly v databázi (AK4). Otisk tedy sám neautorizuje smazání.
- **Důkaz:** odpovědi kroků 3 a 4 (`"code":"NOT_LOGGED_IN"`); databáze: C a rezervace dne DR existují beze změny, 0 řádků `audit_log` s `booking.deleted` a jejich `entity_id`; kontrolní větev: otisk z kroku 2 je neprázdný text (jinak `BLOKOVÁNO`, test by nic nedokazoval) a druhé odeslání s platnou cookie na třetí záznam smaže třetí záznam

## TC-02-71: Kontrola v bráně: každý export modulů správy je zařazený a operace vyžadující přihlášení volají `requireOwner`

- **AK:** TK-02/AK5
- **Typ:** pozitivní
- **Vrstva:** kód
- **Předpoklady:** AK5 popisuje automatický test aplikace („Seznam operací modulu `bookings` hlídá test“, R-10/AK1); ten leží v `app_src/tests/`, který tato sada nečte (`docs/decisions.md`, „Agenti neopisují“), takže jeho existence a funkce jsou **neověřené**. Testový kód sady zdroj aplikace číst nemůže (lint zakazuje `fs`, přímý import `api.ts` spadne na `server-only`), proto AK5 ověřuje kontrolní skript ve `scripts/` pouštěný bránou (`docs/decisions.md`, „Zadání údržby soudců, kontrola přihlášení u nových operací (TK-02 AK5)“; Tomáš schválil cestu 2026-12-12). Skript rozborem kódu vypíše hodnotové exporty `api.ts` modulů správy (`bookings`, `clients`, `services`, `settings`, `audit`) a každý musí být buď v seznamu **operací vyžadujících přihlášení**, nebo v seznamu **schválených veřejných a vnitřních** funkcí; export mimo oba seznamy kontrolu shodí, i když přihlášení ověřuje. Operace ze seznamu přihlášení musí volat `requireOwner` importovaný z `@/modules/auth` (podle vazby importu, ne jména); „jako první příkaz“ se nevyžaduje. Výslovný seznam (z kódu, štítek `kód`): `bookings`: `bookingOptions`, `createBooking` (veřejné, existující rezervaci nemění); `clients`: `createClient`, `clientExists`, `matchingClients` (berou transakci, volá je jen modul rezervací); `services`: `listActiveServices`, `getActiveService`; `settings`: `getAvailabilitySettings`, `listBlocks`, `listStoredBlocks`, `addBlock`, `removeBlock`, `getContactPhone`, `checkSchedule`, `scheduleHours`, `replaceSchedule`; `audit`: `recordAudit`, `recordChange`. Kontrola navíc ověří, že každá funkce ze seznamů **skutečně existuje** (smazaný export seznam nezastaví potichu). **Pro buildera:** skript a jeho unit testy píše hlavní relace v údržbě soudců, ne test-builder; dokud údržba neproběhne, je výsledek `BLOKOVÁNO: čeká na údržbu soudců (TK-02 AK5)`. Důkaz, že kontrola něco ověřuje: unit testy skriptu (nová nezařazená funkce, operace bez `requireOwner`, přejmenovaný import, stejnojmenná místní funkce, `export *`) a mutant, který do `bookings/api.ts` přidá nezařazený export. Kód: modul `bookings` exportuje 17 operací s `requireOwner` jako první věcí (`app_src/src/modules/bookings/api.ts`: `updateBooking` :306, `createManualBooking` :421, `addBlock` :495, `removeBlock` :526, `ownerBlocks` :537, `saveSchedule` :554, `ownerOverview` :582, `confirmBooking` :631, `bookingDetail` :675, `cancelBooking` :701, `deleteBooking` :737, `cancelRange` :774, `deleteRange` :817, `bookingNames` :859, `assignClient` :877, `clientBookings` :922, `clientsWithBookings` :932) a dvě veřejné (`bookingOptions` :129, `createBooking` :155; ty existující rezervaci nemění). Operace, které mění existující rezervaci: `updateBooking`, `confirmBooking`, `cancelBooking`, `deleteBooking`, `cancelRange`, `deleteRange`, `assignClient`.
- **Kroky:**
  1. Brána pustí kontrolu nad `api.ts` pěti modulů; kontrola vypíše hodnotové exporty.
  2. Kontrola ověří, že každý export je v jednom ze dvou seznamů a že každá operace ze seznamu přihlášení volá `requireOwner` z `@/modules/auth`.
  3. Kontrola ověří, že každá funkce ze seznamů existuje a že `bookings/api.ts` má právě 17 operací vyžadujících přihlášení (počet podle seznamu v Předpokladech).
  4. Kontrola porovná exporty serverových akcí správy (`app_src/src/app/sprava/admin-actions.ts`, `app_src/src/app/actions.ts`) se seznamem akcí, které pokrývají HTTP testy TK-02 (TC-02-65 až 67), a ověří, že akce neimportují `@/db` přímo.
  5. Unit testy skriptu ověří, že nezařazený export i operace bez `requireOwner` kontrolu shodí.
- **Očekávaný výsledek:** Všech 17 operací modulu rezervací a všechny operace ostatních modulů správy jsou v seznamu přihlášení a volají `requireOwner`; žádný export není mimo seznamy a žádná serverová akce není mimo seznam pokrytý HTTP testy (AK5, R-10/AK1). Nový nezařazený export bránu shodí (krok 5, mutant).
- **Důkaz:** výstup kontroly v bráně (seznam exportů, zařazení a řádků volání `requireOwner`, prázdný seznam porušení); unit testy skriptu; mutant s nezařazeným exportem shodí bránu; poznámka „test aplikace z `app_src/tests/` neověřen (mimo čtení sady)“

## TC-02-72: Služby bez přihlášení: přidání, úprava, vypnutí, zapnutí a smazání nic nezmění

- **AK:** TK-02/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** cílová aktivní služba „S1“ (jedinečný název, popis, délka 60, cena 700; úprava, vypnutí, smazání), cílová vypnutá služba „S2“ (zapnutí); vzorové zachycení každé operace z prohlížeče (formulář služby, tlačítka vypnout, zapnout, smazat) na vlastních vzorových službách a kontrolní služby. Akce: `saveServiceAction` (`admin-actions.ts:98-103`; `serviceId` prázdné = přidání), `setServiceActiveAction` (:105-109, `serviceId`, `active`), `deleteServiceAction` (:111-113). Kód: všech pět modulových operací volá `requireOwner` jako první (`app_src/src/modules/services/api.ts:52, 66, 84, 106`).
- **Kroky:**
  1. Test zapíše S1 a S2 a přečte jejich řádky v `services` a počet řádků s jedinečným názvem nové služby „N“.
  2. Test zachytí požadavky vzorových operací a kontrolně je s platnou cookie provede na kontrolních službách (přidání nové kontrolní služby, úprava, vypnutí, zapnutí, smazání).
  3. Test pošle bez cookie: přidání služby „N“ (pole `name`, `description`, `durationMinutes`, `priceCzk`), úpravu S1 (nový název), vypnutí S1, zapnutí S2, smazání S1.
  4. Test přečte řádky S1, S2 a služby „N“.
- **Očekávaný výsledek:** Všech pět požadavků vrátí chybu `NOT_LOGGED_IN`. S1 má původní název, popis, délku, cenu a zůstává aktivní a existuje; S2 zůstává vypnutá; služba „N“ nevznikla (AK6). Žádný audit.
- **Důkaz:** pět odpovědí (`"status":"error"`, `"code":"NOT_LOGGED_IN"`); databáze: řádky S1 a S2 shodné s krokem 1, 0 řádků služby „N“, 0 řádků `audit_log` s `entity_id` S1 a S2; kontrolní větev: kontrolní služby se změnily

## TC-02-73: Nastavení bez přihlášení: rozvrh, pravidla a kontakt zůstanou beze změny

- **AK:** TK-02/AK6
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** test si před tím přečte a po testu vrátí `weekly_schedule`, `booking_rules` a `contact` (fixtury `testSettings`, `testContact`). Hodnoty v kopiích jsou rozlišitelné od uložených: kontakt „777 000 111“ s jedinečným posledním trojčíslím nebo jiná jedinečná platná hodnota, pravidlo `slotIntervalMinutes` 15 místo uložených 30, pondělí 08:00–12:00 místo uložených časů. Akce: `saveScheduleAction` (`admin-actions.ts:119-137`), `saveRulesAction` (:139-149), `saveContactAction` (:151-153). Kód: `saveSchedule`, `saveRules`, `saveContact` volají `requireOwner` jako první (`app_src/src/modules/bookings/api.ts:554`, `app_src/src/modules/settings/api.ts:168, 190`).
- **Kroky:**
  1. Test přečte rozvrh, pravidla a kontakt (původní hodnoty k vrácení po testu).
  2. Majitelka (platná cookie) uloží v prohlížeči rozvrh, pravidla a kontakt beze změny hodnot (stejné jako uložené) a test zachytí tři požadavky; kontrolní větev: kopie s platnou cookie a změněnou jedinečnou hodnotou se uloží, test pak hodnoty vrátí. **Až po těchto přípravných zápisech** (včetně jejich řádků v `audit_log`) test znovu přečte rozvrh, pravidla, kontakt a počet řádků `audit_log` s akcemi `schedule.updated`, `rules.updated`, `contact.updated`; to je výchozí stav pro krok 3.
  3. Test pošle bez cookie kopii rozvrhu (pondělí 08:00–12:00), pravidel (krok mřížky 15) a kontaktu (jedinečný telefon).
  4. Test přečte rozvrh, pravidla a kontakt.
  5. Hraniční: test pošle bez cookie kopii pravidel s `slotIntervalMinutes` = `abc` a kopii rozvrhu, kde pondělí končí dřív, než začíná (`opensAt-1` = 12:00, `closesAt-1` = 08:00), a kopii přidání služby s prázdným jménem; kontrolní větev: tytéž tři kopie s platnou cookie. Kód: modul nejdřív ověří přihlášení, až potom údaje (`app_src/src/modules/services/api.ts:52-55`, `app_src/src/modules/settings/api.ts:168-171`, `app_src/src/modules/bookings/api.ts:554-557`; spec nepředepisuje, štítek `kód`).
- **Očekávaný výsledek:** Tři požadavky vrátí `NOT_LOGGED_IN`; rozvrh, pravidla a kontakt jsou shodné s krokem 1 (AK6). Tři kopie s neplatnými údaji bez cookie vrátí taky `NOT_LOGGED_IN`, ne `INVALID_INPUT` ani `SCHEDULE_DAYS` (neoprávněný se nedozví pravidla formuláře); s platnou cookie vrátí kódy `INVALID_INPUT`, `SCHEDULE_DAYS` a `INVALID_INPUT` (kopie opravdu nese neplatná data). Žádný záznam v `audit_log` s akcemi `schedule.updated`, `rules.updated`, `contact.updated`, který by vznikl po kroku 1 (porovnání počtu těchto řádků před a po, nic jiného v běhu nezapisuje, protože testy běží po jednom).
- **Důkaz:** tři odpovědi (`"code":"NOT_LOGGED_IN"`); databáze: řádky `weekly_schedule` (7), `booking_rules` a `contact` stejné jako po kroku 2 a po kroku 4, počet řádků `audit_log` s těmito třemi akcemi po kroku 2 a po kroku 4 shodný; kontrolní větev: po kroku 2 se hodnoty při platné cookie změnily

## TC-02-74: Vytvoření a odstranění blokace bez přihlášení nic nezmění

- **AK:** TK-02/AK7
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** den D; cílová existující blokace „B1“ na den D (13:00–14:00, `testBlocks.insert`) pro odstranění; vzorové zachycení přidání blokace (formulář bloku hodin i celého dne) a odstranění z prohlížeče, na vzorových blokacích. Akce: `addBlockAction` (`admin-actions.ts:237-251`, `date`, `wholeDay`, `from`, `to`, `confirm`), `removeBlockAction` (:253-259, `blockId`). Kód: `addBlock` a `removeBlock` volají `requireOwner` jako první (`app_src/src/modules/bookings/api.ts:495, 526`). Nové blokace v kopiích jsou na den D2 (jiný, otevřený), aby šly od B1 rozlišit.
- **Kroky:**
  1. Test zapíše hodinovou blokaci B1 (D, 13:00–14:00) a **celodenní blokaci B2** (D3, celý den, `testBlocks.insert`; den D3 je jiný otevřený den než D a D2) a přečte řádky `blocks` pro dny D, D2 a D3.
  2. Test zachytí požadavky vzorového přidání blokace hodin (10:00–11:00), přidání blokace celého dne a odstranění blokace (hodinové i celodenní vzorové) a kontrolně je s platnou cookie provede nad kontrolními dny.
  3. Test pošle bez cookie: přidání blokace hodin 10:00–11:00 na D2, přidání blokace celého dne na D2, odstranění hodinové B1 a **odstranění celodenní B2**.
  4. Test přečte řádky `blocks` pro D, D2 a D3.
- **Očekávaný výsledek:** Čtyři požadavky vrátí `NOT_LOGGED_IN`; na D2 žádná blokace nevznikla, B1 a B2 existují beze změny (AK7: blokace hodin i dne). Žádný záznam `block.created` ani `block.removed` pro ně.
- **Důkaz:** čtyři odpovědi (`"code":"NOT_LOGGED_IN"`); databáze: počet řádků `blocks` s `starts_at` v D2 = 0, B1 a B2 existují se shodným začátkem a koncem, 0 řádků `audit_log` s `entity_id` B1 a B2; kontrolní větev: s platnou cookie přidání obou druhů a odstranění obou druhů nad kontrolními dny projdou

## TC-02-75: Ruční zápis rezervace bez přihlášení nevytvoří rezervaci ani auditní záznam

- **AK:** TK-02/AK8
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** vlastní aktivní služba „S“, den D; cílové jedinečné jméno klienta „N“ a telefon; vzorové zachycení ručního zápisu z prohlížeče (formulář „Nová rezervace“, pole `serviceId`, `location`, `date`, `time`, `name`, `phone`, `address`, `note`, `formToken`, `client`). Kopie nese nové jedinečné `formToken` (bez něj by druhé odeslání téhož formuláře jen vrátilo už uloženou rezervaci, `app_src/src/modules/bookings/api.ts:432-433`), jméno „N“ a telefon. Akce: `createManualBookingAction` (`admin-actions.ts:210-234`). Kód: `createManualBooking` volá `requireOwner` jako první (`api.ts:421`).
- **Kroky:**
  1. Majitelka (platná cookie) zapíše v prohlížeči vzorovou rezervaci „V“ na den D v 09:00 (první volný čas); test zachytí požadavek, přečte hlavičku přesměrování odpovědi (cesta `/sprava/rezervace/<id>`) a id rezervace V.
  2. Test přečte počet řádků `bookings` se jménem „N“ a se jménem „K“ a počet řádků `audit_log` `booking.created` s `entity_id` = id V.
  3. Kontrolní větev: kopie vzorového zápisu s platnou cookie, jménem „K“, novým `formToken` a **jiným volným termínem** (den D, jiný čas než V, např. 11:00, aby se s V neprotínala) se přijme: odpověď nese **hlavičku přesměrování** na `/sprava/rezervace/<id>` (ne `"status":"saved"`, akce po uložení volá `redirect`, `admin-actions.ts:228-233`), v databázi je rezervace „K“ a její řádek `audit_log` `booking.created`.
  4. Test pošle kopii s jménem „N“, novým `formToken` a **jiným volným termínem než V i K** (např. 13:00 téhož dne) bez cookie; přesměrování se nenásleduje.
  5. Test přečte řádky `bookings` se jménem „N“, rozdíl počtu `booking.created` a karty klientů se jménem „N“.
- **Očekávaný výsledek:** Odpověď je chyba `NOT_LOGGED_IN` (stav `error`, bez hlavičky přesměrování); rezervace se jménem „N“ nevznikla, žádný auditní záznam `booking.created` kvůli ní a nevznikla karta klienta (AK8). Termín kopie není obsazen vzorovou ani kontrolní rezervací, takže případné uložení by nebylo odmítnuto z jiného důvodu.
- **Důkaz:** odpověď kroku 4 (`"status":"error"`, `"code":"NOT_LOGGED_IN"`, žádná hlavička přesměrování); databáze: 0 řádků `bookings` se jménem „N“, počet `audit_log` `booking.created` s ID rezervací stejný jako po kroku 3 (žádný nový řádek se zápisem „N“), 0 karet se jménem „N“; kontrolní větev: po kroku 3 hlavička přesměrování na detail nové rezervace a řádek `bookings` se jménem „K“ ve stavu `pending` nebo `confirmed` podle zápisu majitelky

## TC-02-76: Výpis auditního logu bez přihlášení, i s filtrem a s neplatným filtrem, nevydá žádné záznamy

- **AK:** TK-02/AK9
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** v `audit_log` jsou řádky s jedinečnými rozpoznatelnými hodnotami: test je zapíše přímo (role vlastníka databáze smí vložit řádek, aplikační role jen číst a vkládat; `app_src/src/modules/audit/db/schema.ts`), akce `service.created`, `actor = 'owner'`, `entity_id` = nové UUID, `after = {"name": "QA Audit nazev <jedinečný>", "durationMinutes": "60", "priceCzk": "700", "active": "true", "description": ""}`; test řádek po testu smaže (databázový vlastník smí; úklid je nová pomocná funkce, viz „Co sada zatím nemá“). Kód: stránka `/sprava/audit` volá `listAudit`, který ověří přihlášení před čtením i před kontrolou filtru (`app_src/src/modules/audit/api.ts:31-34`); při chybě přihlášení vykreslí formulář (`app_src/src/app/sprava/audit/audit-section.tsx:86`).
- **Kroky:**
  1. Test zapíše řádek auditu a ověří v databázi, že existuje.
  2. Test pošle bez cookie `GET /sprava/audit?typ=service.created&rezervace=<entity_id>` (filtr zajistí, že záznam je na první straně) a přečte HTML.
  3. Test pošle tentýž požadavek s hlavičkou `RSC: 1` a přečte odpověď.
  4. Test prohledá oba obsahy a data pro React na jedinečný název v `after` a na `entity_id`.
  5. Kontrolní větev: tentýž požadavek s platnou cookie.
  6. Hraniční, filtry v adrese (`od`, `do`, `typ`, `rezervace`, `klient`, `strana`; `audit-section.tsx:14, 77-84`): test zapíše navíc kartu klienta „K1“ s jedinečným jménem a řádek auditu `client.updated` s `entity_id` = ID karty (`after = {"changed": "name"}`) a pošle bez cookie čtyři požadavky `GET`: `/sprava/audit?typ=service.created&rezervace=<entity_id>`, `/sprava/audit?klient=<ID K1>`, `/sprava/audit?strana=abc` a `/sprava/audit?od=2000-01-01&do=2100-01-01`; prohledá je na jedinečný název, `entity_id`, jméno K1 a text hlášky o neplatném filtru (`texts.audit.invalidFilter`, štítek `kód`); kontrolní větev: s platnou cookie vrátí první a čtvrtý záznam auditu a třetí hlášku o neplatném filtru. **Pozitivní kontrola filtru klienta s přihlášením:** s platnou cookie vrátí `/sprava/audit?klient=<ID K1>` řádek auditu `client.updated` karty K1 (prvek `audit-row`, jméno K1 v textu řádku a odkaz na `/sprava/klienti/<ID K1>`); bez ní test hledá v odpovědi tentýž `entity_id` (ID karty) a toto jméno a prvek `audit-row` (v HTML se číselné `id` řádku `audit_log` nezobrazuje, hledat se proto nedá a nehledá se).
- **Očekávaný výsledek:** Odpovědi mají HTTP 200 a ukazují přihlašovací formulář; není v nich žádný záznam auditu, tabulka záznamů (`audit-row`) ani filtr „Zobrazit“. Žádná hodnota z řádku auditu v nich není (AK9). Požadavek s neplatným filtrem (`strana=abc`) nezobrazí hlášku o filtru, ale přihlášení (kontrola přihlášení je před kontrolou filtru, `app_src/src/modules/audit/api.ts:31-34`; spec nepředepisuje, štítek `kód`); jméno karty K1 se v žádné odpovědi nevyskytuje.
- **Důkaz:** těla odpovědí (HTTP 200, nadpis „Přihlášení“, 0 shod jedinečného názvu a `entity_id`, 0 prvků s `data-testid="audit-row"`); kontrolní větev: s platnou cookie obsahuje HTML jedinečný název (jinak `BLOKOVÁNO`: záznam se na stránce neukazuje a test nic nedokazuje, např. leží mimo první stranu; test proto filtruje `typ=service.created` a `rezervace=<entity_id>`)

## TC-02-77: Výpis klientů, karta klienta a neznámá karta bez přihlášení nevydají žádná data

- **AK:** TK-02/AK11
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** v databázi karta „K1“ s jedinečným jménem, telefonem a adresou (tvar telefonu „777 123 456“, adresa 5 až 200 znaků, `app_src/src/modules/clients/db/schema.ts:21-27`) a dvě poznámky s jedinečným textem „QA Soukroma poznamka <jedinečný>“ (do 2000 znaků, text bez okrajových mezer). Kód: výpis `/sprava/klienti` volá `clientList` a karta `/sprava/klienti/<id>` volá `clientCard`, obě s `requireOwner` jako první (`app_src/src/modules/clients/api.ts:61, 71`); u karty je chyba přihlášení vyhodnocena dřív než „klient neexistuje“ (`api.ts:72-73`, `card-section.tsx:18-21`), takže neznámé ID bez přihlášení nevrátí `404`.
- **Kroky:**
  1. Test zapíše kartu K1 a poznámky a ověří je v databázi.
  2. Test pošle bez cookie `GET /sprava/klienti` a `GET /sprava/klienti/<ID K1>`, oba také s hlavičkou `RSC: 1`.
  3. Test pošle bez cookie `GET /sprava/klienti/<náhodné UUID, které není v databázi>` a `GET /sprava/klienti/abc`.
  4. Test prohledá všechny odpovědi na jméno, telefon (čtyři zápisy), adresu a text obou poznámek.
  5. Kontrolní větev: s platnou cookie obsahuje výpis jméno K1 a karta jméno, adresu a texty poznámek.
- **Očekávaný výsledek:** Všechny odpovědi bez cookie mají HTTP 200 a ukazují přihlašovací formulář; není v nich žádná hodnota z karty ani poznámek. Neznámé UUID i `abc` dopadnou stejně jako existující karta, ne `404`, takže nikdo bez přihlášení nezjistí, které karty existují (AK11).
- **Důkaz:** šest těl odpovědí (HTTP 200, nadpis „Přihlášení“, 0 shod); kontrolní větev: s platnou cookie obsahuje výpis jméno a telefon K1 a karta všechny hodnoty karty a obou poznámek; u neznámého UUID s platnou cookie je odpověď `404` (kontrola, že jde o stránku, která neznámé karty bez přihlášení skrývá, ne o stránku, která se chová vždy stejně)

## TC-02-78: Úprava karty, poznámky a smazání klienta bez přihlášení nic nevrátí a nic nezmění

- **AK:** TK-02/AK11
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** cílová karta „K1“ s jedinečnými hodnotami, dvě její poznámky „P1“ (úprava) a „P2“ (smazání), cílová karta „K2“ bez rezervací (smazání klienta) s jednou poznámkou; vzorové zachycení každé operace z prohlížeče na vzorových kartách. Akce: `updateClientAction` (`admin-actions.ts:320-332`, `clientId`, `version`, `name`, `phone`, `address`), `addNoteAction` (:334-340, `clientId`, `noteDate`, `text`), `updateNoteAction` (:342-353), `deleteNoteAction` (:355-361), `deleteClientAction` (:366-378). Kód: všech pět volá `requireOwner` jako první (`app_src/src/modules/clients/api.ts:90, 121, 142, 173, 199`).
- **Kroky:**
  1. Test přečte karty K1 a K2 (včetně `version`), poznámky P1, P2 a poznámku K2, a počet řádků `client_notes` karty K1.
  2. Test zachytí požadavky a kontrolně je s platnou cookie provede na kontrolních kartách (úprava, nová poznámka, úprava, smazání poznámky a smazání karty se zachytí z druhého odeslání).
  3. Test pošle bez cookie: úpravu K1 (nové jedinečné jméno a telefon), novou poznámku na K1, úpravu P1 (nový text), smazání P2 a smazání K2 (první odeslání bez `confirm`).
  4. Test pošle bez cookie smazání K2 ještě jednou s polem `confirm` nastaveným na otisk, který test přečetl při platné cookie z prvního odeslání na K2.
  5. Test přečte stav všech karet a poznámek a hledá v odpovědích jedinečné hodnoty K2 (jméno, text poznámky) a počet poznámek.
- **Očekávaný výsledek:** Všech šest požadavků vrátí chybu `NOT_LOGGED_IN`; žádná odpověď nevrací data (u prvního smazání K2 chybí počet poznámek a otisk, který by po přihlášení přišel). V databázi nic nezměněno: K1 má původní jméno, telefon a `version`; nová poznámka nevznikla; P1 má původní text a `version`; P2 a K2 včetně její poznámky existují (AK11).
- **Důkaz:** šest odpovědí (`"status":"error"`, `"code":"NOT_LOGGED_IN"`, bez `"status":"confirm"`, bez `fingerprint` a bez `noteCount`); databáze: K1, P1, P2, K2 a poznámka K2 shodné s krokem 1, počet `client_notes` karty K1 beze změny, 0 řádků `audit_log` s `entity_id` K1 a K2 (kromě těch, které test vytvořil kontrolní větví na jiných kartách); kontrolní větev: úprava karty a nová poznámka na kontrolních kartách projdou

## TC-02-79: Stránka s nabídkou času neobsahuje nic z karty cizího klienta ani soukromou poznámku

- **AK:** TK-02/AK13
- **Typ:** negativní
- **Vrstva:** API
- **Předpoklady:** den D (první otevřený den od pozítří), vlastní aktivní služba „S“ testu; v databázi karty „K1“ a „K2“ s jedinečnými hodnotami jen z ASCII: jméno „QA Karta jmeno <jedinečný>“, telefon z `uniquePhone`, adresa „QA Karta adresa <jedinečný>“ a každá dvě poznámky „QA Soukroma poznamka <jedinečný>“; karta „K3“ má **stejný telefon** jako klient testu (pro tento případ viz TC-02-80). Test klienta je prohlížeč bez cookie majitelky. Kód: klientské stránky a odpovědi nečtou modul `clients` ani tabulky `clients`, `client_notes` (`app_src/src/app/page.tsx`, `booking-section.tsx`, `actions.ts`: žádný import z `@/modules/clients`; jedině `app_src/src/modules/bookings/api.ts:6` ho používá v operacích majitelky). Spec: R-12 (cizí údaje klientovi) a M-6/AK7 („Klient cizí kartu ani poznámku nikdy nedostane“).
- **Kroky:**
  1. Test zapíše karty K1 a K2 s poznámkami a ověří je v databázi.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu „S“ a den D a klikne na „Zobrazit volné časy“; test zachytí dokument a všechny odpovědi aplikace (včetně `/api/altcha`).
  3. Test pošle tentýž požadavek `GET` na adresu stránky s hlavičkou `RSC: 1` a přečte odpověď (musí mít typ `text/x-component`).
  4. Test pošle `GET` na úvodní stránku bez parametrů a na adresu s `misto=klient` a bez `den`.
  5. Test prohledá všechny obsahy (HTML, data pro React, vykreslená stránka, odpověď `RSC: 1`, ostatní odpovědi) na jméno, telefon (čtyři zápisy), adresu a texty poznámek K1 a K2.
- **Očekávaný výsledek:** V žádném obsahu, který klient dostal, není jméno, telefon, adresa karty K1 ani K2 ani žádný text soukromé poznámky (AK13). Stránka nabízí volné časy dne D a název služby „S“.
- **Důkaz:** 0 shod všech hledaných hodnot ve všech obsazích; kontrolní větev: v každém povinném obsahu se najde název služby „S“ (jinak `BLOKOVÁNO`); databáze: karty a poznámky existují (údaje opravdu byly k dispozici)

## TC-02-80: Odpověď na odeslání rezervace neobsahuje údaje karty, ani když se klient shoduje s jejím telefonem nebo jménem

- **AK:** TK-02/AK13
- **Typ:** hraniční
- **Vrstva:** API, databáze
- **Předpoklady:** den D, služba „S“, karta „K3“ s jedinečným jménem „QA Karta jmeno <jedinečný 3>“, telefonem „T3“, adresou a dvěma poznámkami s jedinečným textem. Klient odešle rezervaci (a) se **stejným telefonem T3** a jiným jedinečným jménem „A“; (b) s **jiným telefonem** a **stejným jménem** jako K3. V databázi je navíc nesouvisející karta „K4“ (jedinečné jméno, telefon, adresa, dvě poznámky), která s klientem nemá nic společného. **Hledané hodnoty u každého odeslání:** při (a) jméno, adresa a texty poznámek K3 a všechny hodnoty K4 (jméno, čtyři zápisy telefonu, adresa, texty poznámek); telefon T3 klient sám odeslal, proto se smí v odpovědi objevit a nehledá se; při (b) telefon, adresa a poznámky K3 a všechny hodnoty K4 (jméno K3 klient sám odeslal, nehledá se); u třetího odeslání s neplatným telefonem `777abc456` všechny hodnoty K3 i K4 kromě těch, které klient v tomto odeslání poslal (jméno a telefon klienta). Kód: odpověď po uložení nese jen to, co klient odeslal (`app_src/src/app/actions.ts:61-62`, „nothing from the database“, komentář `:16-17`); odeslání nečte kartotéku. Čtení odpovědi z prohlížeče: `answerTextOf` a `asReadFromBrowser` (`support/replay.ts`).
- **Kroky:**
  1. Test zapíše K3 a ověří ji v databázi.
  2. Klient otevře úvodní stránku, zvolí „U nás“, službu „S“, den D, první volný čas, vyplní jméno „A“ a telefon T3 a odešle formulář; test přečte odpověď serverové akce a stránku s potvrzením.
  3. Klient opakuje odeslání na další volný čas s jiným jedinečným telefonem a jménem shodným s kartou K3; test přečte odpověď a stránku s potvrzením.
  4. Klient odešle třetí rezervaci s neplatným telefonem `777abc456`; test přečte odpověď s chybou.
  5. Test prohledá všechny tři odpovědi a obě stránky s potvrzením na hodnoty podle předpokladů.
  6. Test se podívá do databáze na karty K3 a na rezervace klienta (a) a (b).
- **Očekávaný výsledek:** Odpovědi a potvrzení ukazují jen údaje, které klient sám odeslal (jméno a telefon, název služby, termín). Neobsahují adresu karty K3, text poznámky K3 ani údaje karty, které klient neodeslal. Uložené rezervace nezískaly kartu ani poznámky: aplikace je k rezervaci klienta z webu žádnou kartu nepřiřadila (karta se zakládá až při potvrzení majitelkou, M-6/AK3, kód `app_src/src/modules/bookings/api.ts:647-651`) (AK13).
- **Důkaz:** odpovědi po uložení (`"status":"saved"`, jméno a telefon klienta) a po odmítnutí (`"code":"INVALID_PHONE"`): 0 shod nehledaných hodnot K3; kontrolní větev: v každé odpovědi po uložení je jméno klienta; databáze: rezervace (a) a (b) mají `client_id is null`, karta K3 a její poznámky jsou beze změny
