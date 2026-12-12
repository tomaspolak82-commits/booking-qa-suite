# Test casy: Smazání rezervace majitelkou

Story: US-10

## Rozsah

- US-10/AK11
- US-10/AK12
- US-10/AK13
- US-10/AK14
- US-10/AK15

## Odloženo

- US-10/AK1: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK2: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK3: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK4: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK5: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK6: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK7: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK8: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK9: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`
- US-10/AK10: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (souběh potvrzení, zrušení, úpravy a smazání; smazání je tam jedna ze čtyř operací)
- US-10/AK16: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md`

## Otázky pro zadavatele

Žádné.

## Společné zásady dávky

Platí pro všechny test casy níže. Dávka přebírá beze změny Společné zásady z `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (přihlášená majitelka podle US-08, data a den D, hodiny serveru na dnešek 12:00 (kromě AK15, viz „ALTCHA“ níže), ovládací prvky a lokátory, odpověď serveru čtená z akce, zachycení a opakování požadavku, důkaz databází, úklid, odpověď, která není očekávaná, selhání zápisu auditu, pomocníci pro buildera). Tady jsou jen doplňky a odchylky.

- **Jak se maže.** Detail rezervace má formulář „Smazat rezervaci“ (`app_src/src/app/sprava/rezervace/[id]/detail-forms.tsx:124-146`). První odeslání (tlačítko „Smazat rezervaci“) nic nesmaže: server vrátí upozornění s otiskem operace (`api.ts:749-750`) a formulář ukáže větu „Rezervace zmizí natrvalo a nepůjde obnovit. V auditu zůstane jen datum a čas.“ (`role="alert"`) a tlačítko „Smazat natrvalo“. Teprve druhé odeslání s tímto otiskem rezervaci smaže a majitelku přesměruje na `/sprava` (`admin-actions.ts:264-277`). Mazat jde rezervaci v jakémkoli stavu (`api.ts:728`, štítek `kód`: spec M-11 říká „smaže rezervaci“ a běžný konec rezervace je zrušení). Texty se berou z `data/` (zdroj `app_src/src/texts/cs.ts:128-132`, štítek `kód`).
- **Odpověď akce a hláška.** Odpověď úspěšného smazání je HTTP 200 s hlavičkou `x-action-redirect` ve tvaru `<cesta>;<typ>`, jejíž část před středníkem je `/sprava` (příponu test nekontroluje; ověřeno v nainstalovaném Next.js, `action-handler.js:860-865, 267`); smazání se dokládá navíc databází a stránkou po přesměrování. U odmítnutí formulář „Smazat rezervaci“ po akci na stránce zůstane (nezávisí na stavu rezervace, `detail-section.tsx:138`), proto se tam hláška `role="alert"` (např. `STALE`) ověřuje i v DOM; kód chyby se čte z odpovědi (`"code":"STALE"`, `"code":"BOOKING_NOT_FOUND"`). Kdyby rezervace v druhé záložce zmizela, stránka se po akci vykreslí jako „Stránka nenalezena“ a hlášku v DOM pak ukázat nemůže (`detail-section.tsx:18-21`).
- **Záznam o smazání.** Server zapíše `booking.deleted` s `actor = 'owner'`, `entity_id` = `id` smazané rezervace, `before` s klíči `status`, `startsAt` (okamžik ve formátu ISO), `location`, `serviceName` a `after` = null (`api.ts:754-760`, štítek `kód`: spec M-11/AK1 žádá „datum a čas, bez osobních údajů“, ostatní klíče jsou z kódu). Databáze dovolí v záznamu rezervace jen známé klíče s textovými hodnotami a odmítne jméno, telefon, adresu a poznámku (`app_src/src/modules/audit/db/schema.ts:10-27, 59-66`); obsah záznamů bez osobních údajů jako vlastnost patří do TK-06, tady se jen ověří, že záznam o smazání jedinečné jméno, telefon, adresu ani poznámku testu neobsahuje.
- **Selhání zápisu auditu při smazání.** Pravidlo se musí zapsat podle `entity_id`, ne podle začátku jména klienta: spouštěč kontroluje jméno v tabulce `bookings` (`scripts/lib/test-db.mjs:154-156`), ale smazaná rezervace v té chvíli, v téže transakci, už neexistuje, takže pravidlo podle jména by nezabralo. Pomocník `TestAuditFailure.arm` umí zatím jen jméno (viz „Pro buildera“ v první dávce).
- **Nabídka klienta.** Čas rezervace „R“ (10:00 až 11:00, „u nás“, den D) se klientům nenabízí, dokud rezervace existuje, a po smazání nabízí (stejný postup jako v TC-10-05: seznam před zápisem, před smazáním a po něm).
- **Každé odeslání vlastní odpovědí.** Platí i pro přípravné kroky a první krok smazání: test před kliknutím čeká na odpověď právě toho odeslání, čte její HTTP stav a tělo (první krok smazání: `"status":"confirm"` a otisk), u smazání ověří odpověď akce i cílovou adresu `/sprava`; DOM nebo adresa samy odeslání nedokládají. Úklid při pádu běží podle všech vlastních `id` (u AK15 původního i nového), jmen, telefonů a vlastní adresy z `x-forwarded-for`. Kódy chyb, čísla verzí a tvar záznamů auditu jsou z kódu (štítek `kód`).
- **ALTCHA (jen AK15).** Test pracuje jako v `docs/test-cases/US-05-odolnost-odeslani.md` (Společné zásady, zachycený požadavek a druhé platné řešení): první odeslání proběhne v prohlížeči se skutečným widgetem, požadavek se zachytí; další platné řešení spočítá test v Node. U AK15 se hodiny serveru **nenastavují** (odchylka od zásady o hodinách serveru na dnešek 12:00): výzvu ALTCHA vystavuje server s vypršením podle svých hodin (`protection/api.ts:34`, spike v `docs/decisions.md`, Řízení času aplikace) a widget v prohlížeči, který běží na skutečném čase, spouští časovač vypršení podle `expiresAt` (Context7: `setChallengeExpiration`; že ho porovnává s hodinami prohlížeče, z dokumentace nejde ověřit). Posunuté hodiny serveru by proto mohly výzvu před odesláním prohlásit za prošlou podle denní doby běhu. Den D (první otevřený den od pozítří) na hodinách serveru nezávisí, takže test běží na skutečném čase. Výzva platí 10 minut (`app_src/src/modules/protection/domain/rules.ts:5`).

## TC-10-21: Smazání čekající rezervace po potvrzení otázky ji odstraní, uvolní čas a zapíše audit

- **AK:** US-10/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“ „u nás“ 10:00 až 11:00 s jedinečným jménem, telefonem a poznámkou (jedinečný text, aby šlo hledat osobní údaje); majitelka přihlášená; druhý kontext je klient.
- **Kroky:**
  1. Klient otevře nabídku pro den D, službu „A“ a místo „U nás“; test si zapíše seznam „před“ (10:00 v něm není) a počet záznamů `audit_log` rezervace R (0).
  2. Majitelka otevře detail R a klikne na „Smazat rezervaci“ (první odeslání); test vyhodnotí odpověď a ověří upozornění a tlačítko „Smazat natrvalo“.
  3. Test přečte řádek R a záznamy `audit_log` rezervace R (rezervace ještě je).
  4. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“; test počká, až je adresa `/sprava`.
  5. Test přečte řádek R a záznamy `audit_log` rezervace R.
  6. Majitelka otevře přehled dne D a pak znovu detail R podle adresy.
  7. Klient obnoví nabídku pro den D; test si zapíše seznam „po“.
  8. Majitelka otevře auditní log filtrovaný na rezervaci R (`/sprava/audit?rezervace=<id>`).
- **Očekávaný výsledek:** Po potvrzení otázky rezervace zmizí natrvalo, její čas se znovu nabízí a zapíše se auditní záznam `booking.deleted` s datem a časem bez osobních údajů (AK11). Přehled R neukazuje a její detail se otevře jako „Stránka nenalezena“. Auditní log ukazuje záznam „Rezervace smazána“ s datem a časem začátku (10:00 dne D).
- **Důkaz:** krok 3: řádek R existuje a žádný záznam `booking.deleted`; krok 5: řádek R v tabulce `bookings` není; právě jeden záznam `booking.deleted` s `actor = 'owner'`, `before` s `status = 'pending'`, `location = 'studio'`, názvem služby a `startsAt` rovným začátku R (porovnání okamžiků), `after` = null; text záznamu neobsahuje jméno, telefon ani poznámku testu; krok 6: pohled majitelky: přehled bez řádku R, detail „Stránka nenalezena“; krok 7: seznam „po“ obsahuje 10:00 a seznam „před“ ne; krok 8: řádek „Rezervace smazána“ s označením „smazaná rezervace“ místo jména a se začátkem 10:00 i datem dne D (AK11: „datum a čas“; zobrazení z `audit-text.ts:24-26`, `formatDateTime`; datum se porovná v podobě, v jaké ho UI zobrazuje, z `app_src/src/app/format.ts`, štítek `kód`)

## TC-10-22: Smazání potvrzené rezervace u klienta doma a zrušené rezervace

- **AK:** US-10/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě rezervace: „P“ potvrzená u klienta doma (adresa 5 až 200 znaků) 10:00 až 11:00 a „Z“ zrušená majitelkou („u nás“ 13:00 až 14:00, `cancelled_by = 'owner'`). Doplňuje TC-10-21 o jiný stav, jiné místo a o rezervaci, jejíž čas už je volný: smazání se řídí jen verzí, ne stavem.
- **Kroky:**
  1. Klient otevře nabídku pro den D a službu „A“ a test si zapíše seznamy „základ“ pro místo „U nás“ i „U vás doma“ (před zápisem P a Z); pak test zapíše P a Z, klient nabídky obnoví a test si zapíše seznamy „před“ (s obsazenými P a Z) pro obě místa; test přečte řádky P a Z a záznamy `audit_log` obou.
  2. Majitelka otevře detail P, klikne na „Smazat rezervaci“ (test vyhodnotí odpověď prvního kroku, HTTP 200, `"status":"confirm"`), počká na upozornění, začne čekat na odpověď akce a klikne na „Smazat natrvalo“; test vyhodnotí odpověď akce (HTTP 200, bez kódu chyby, `x-action-redirect` začíná `/sprava`) a počká na adresu `/sprava`.
  3. Klient obnoví nabídky pro obě místa a test si zapíše seznamy „po P“ (Z ještě existuje).
  4. Majitelka otevře detail Z, klikne na „Smazat rezervaci“ (odpověď prvního kroku vyhodnotí stejně), počká na upozornění, začne čekat na odpověď akce a klikne na „Smazat natrvalo“; test vyhodnotí odpověď akce (HTTP 200, bez kódu chyby, `x-action-redirect` začíná `/sprava`) a počká na adresu `/sprava`.
  5. Test přečte řádky P a Z a záznamy `audit_log` obou; klient obnoví nabídky pro obě místa a test si zapíše seznamy „po Z“.
- **Očekávaný výsledek:** Obě rezervace zmizí a u každé je záznam o smazání s jejím stavem, místem a časem, bez osobních údajů (AK11). Čas P se znovu nabízí; čas Z se nabízel už před smazáním a nabízí se dál.
- **Důkaz:** krok 5: ani P, ani Z v tabulce `bookings`; právě jeden záznam `booking.deleted` u každé: u P `before.status = 'confirmed'`, `before.location = 'client_home'`, `startsAt` = začátek P; u Z `before.status = 'cancelled'`, `before.location = 'studio'`, `startsAt` = začátek Z; adresa, jméno ani telefon v záznamech nejsou; nabídky pro obě místa: zrušená Z čas neobsazuje, proto „před“ obsahuje 13:00 stejně jako „základ“ (měřeno před smazáním Z) a neobsahuje 10:00 (obsazuje P); „po P“ se rovná „základu“ (10:00 je zpět) a 13:00 v něm je; „po Z“ se rovná „po P“, 13:00 je v něm i po smazání Z

## TC-10-23: První odeslání smazání nic nesmaže a potvrzení se nepamatuje

- **AK:** US-10/AK11
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“ 10:00 až 11:00 „u nás“. Smazání má vyžadovat potvrzení otázky; bez druhého odeslání se nesmí nic změnit.
- **Kroky:**
  1. Test přečte řádek R (`version`) a záznamy `audit_log` rezervace R.
  2. Majitelka otevře detail R a klikne na „Smazat rezervaci“; test vyhodnotí odpověď (HTTP 200) a počká na upozornění „Rezervace zmizí natrvalo…“ a tlačítko „Smazat natrvalo“.
  3. Test přečte řádek R, záznamy `audit_log` rezervace R a nabídku klienta pro den D.
  4. Majitelka otevře jinou stránku správy (přehled dne D) a vrátí se na detail R.
  5. Test ověří, že detail ukazuje „Smazat rezervaci“ a tlačítko „Smazat natrvalo“ tam není.
  6. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Samotná volba „Smazat rezervaci“ rezervaci nesmaže (AK11 žádá potvrzení otázky). Potvrzení se po opuštění stránky nepamatuje, majitelka musí otázku potvrdit znovu.
- **Důkaz:** kroky 3 a 6: řádek R existuje, `version` a ostatní údaje beze změny, žádný záznam `booking.deleted`, nabídka klienta 10:00 neobsahuje; krok 5: pohled majitelky: tlačítko „Smazat rezervaci“ je a „Smazat natrvalo“ není

## TC-10-24: Požadavek na smazání bez platného otisku potvrzení rezervaci nesmaže

- **AK:** US-10/AK11
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** dvě čekající rezervace „R“ a „S“ (jiné časy). Požadavky vzniknou v prohlížeči a zachytí se podle Společných zásad: z detailu R požadavek prvního odeslání (bez pole `confirm`) a požadavek druhého odeslání („Smazat natrvalo“, s polem `confirm`, jehož otisk server vydal); z detailu S požadavek druhého odeslání. Odeslání požadavku druhého odeslání se v prohlížeči zruší. Kód: server maže jen při přesné shodě otisku (`api.ts:749-750`, `fingerprint` obsahuje operaci, `id` a verzi, štítek `kód`: spec M-11 říká „před smazáním se aplikace zeptá“).
- **Kroky:**
  1. Majitelka otevře detail R, klikne na „Smazat rezervaci“; test první odeslání zachytí (nechá projít), počká na tlačítko „Smazat natrvalo“, klikne na něj a odeslání zruší; test zachytil druhý požadavek R.
  2. Majitelka otevře detail S, klikne na „Smazat rezervaci“ a pak na „Smazat natrvalo“ s odesláním zrušeným; test zachytil druhý požadavek S.
  3. Test pošle požadavek prvního odeslání R znovu (bez pole `confirm`) a přečte odpověď.
  4. Test pošle druhý požadavek R s polem `confirm` vyjmutým a přečte odpověď.
  5. Test pošle druhý požadavek R s polem `confirm` o hodnotě `x` a přečte odpověď.
  6. Test pošle druhý požadavek R s polem `confirm` převzatým z druhého požadavku S (otisk cizí rezervace) a přečte odpověď.
  7. Po každém z kroků 3 až 6 test přečte řádek R a záznamy `audit_log` rezervace R.
  8. Kontrolní větev, oba kroky smazání: test pošle znovu první požadavek R a přečte z odpovědi čerstvý otisk (`"status":"confirm"`, otisk pro `id` R a verzi 1), pak pošle druhý požadavek R s tímto otiskem a přečte odpověď.
  9. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Žádný požadavek bez platného otisku rezervaci nesmaže (AK11): server znovu žádá o potvrzení. Stejný požadavek s původním, platným otiskem ji smaže, takže ostatní pole byla v pořádku a rozhodl otisk.
- **Důkaz:** kroky 3 až 6: odpověď HTTP 200, která výslovně nese `"status":"confirm"` a otisk pro `id` R a verzi 1 (kód: `admin-actions.ts:83-87`, `api.ts:749-750`; žádný kód chyby, žádné potvrzení smazání, u kroku 6 otisk není otiskem S); krok 7: řádek R existuje, `version = 1`, žádný záznam `booking.deleted` po každém kroku; krok 8: první odpověď nese `"status":"confirm"` s otiskem rovným otisku z druhého požadavku, druhá odpověď je HTTP 200 s hlavičkou `x-action-redirect`, jejíž část před středníkem je `/sprava` (kopie s `maxRedirects: 0`), a bez `"status":"error"`; krok 9: řádek R není, právě jeden záznam `booking.deleted`; rezervace S zůstala (řádek existuje, žádný záznam o smazání)

## TC-10-25: Při selhání zápisu auditu se rezervace nesmaže a po odstranění příčiny se smaže

- **AK:** US-10/AK12
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“ 10:00 až 11:00 „u nás“; pravidlo selhání auditu pro akci `booking.deleted` a `entity_id` = `id` R (podle odchylky ve Společných zásadách; pravidlo test po sobě smaže i při pádu). Kód: smazání a audit jsou v jedné transakci a chyba se zachytí v akci a vrátí `UNEXPECTED` (`api.ts:752-760`, `admin-actions.ts:77-82`, štítek `kód`). Zápis auditu zatím nikdo selhat nenechal.
- **Kroky:**
  1. Test zapíše pravidlo selhání auditu a přečte snímek „před“: řádek R (všechna pole) a záznamy `audit_log` rezervace R. Zásah pravidla test dolože nezávisle na aplikaci: v transakci, kterou vždy vrátí zpět, vloží do `audit_log` záznam `booking.deleted` s `entity_id` = `id` R a očekává chybu spouštěče „qa: forced audit_log failure“ (spouštěč `entity_id` podporuje, `scripts/lib/test-db.mjs:150-157`).
  2. Majitelka otevře detail R a klikne na „Smazat rezervaci“; test vyhodnotí odpověď prvního kroku (HTTP 200, `"status":"confirm"`) a počká na tlačítko „Smazat natrvalo“.
  3. Test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  4. Test vyhodnotí odpověď a hlášku formuláře.
  5. Test přečte řádek R a záznamy `audit_log` rezervace R; klient obnoví nabídku dne D.
  6. Test pravidlo selhání auditu smaže.
  7. Majitelka obnoví detail R, klikne na „Smazat rezervaci“, počká na tlačítko „Smazat natrvalo“, začne čekat na novou odpověď akce a klikne na „Smazat natrvalo“; test počká na adresu `/sprava`.
  8. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Když zápis auditu selže, rezervace zůstane a nesmaže se (AK12): řádek, jeho stav i verze se nezmění a čas klientům zůstane nenabízen. Majitelka dostane obecnou chybovou hlášku. Po odstranění příčiny se tatáž rezervace smaže.
- **Důkaz:** krok 4: odpověď HTTP 200 s `"code":"UNEXPECTED"` a prvek s rolí `alert` s textem `UNEXPECTED` z `data/`; adresa zůstane detailem R; krok 5: řádek R i záznamy auditu jsou stejné jako ve snímku „před“ (`status = 'pending'`, `version = 1`, žádný záznam `booking.deleted`), nabídka klienta neobsahuje 10:00; krok 8: řádek R není, právě jeden záznam `booking.deleted`. Pravidlo je po zásahu potvrzené (krok 1), takže jakákoli změna řádku R nebo auditu proti snímku „před“, včetně smazané rezervace, je **pád testu** (aplikace rollback nedodržela), ne `BLOKOVÁNO`. `BLOKOVÁNO: pravidlo selhání auditu nezabralo` je jen tehdy, když nezávislý důkaz v kroku 1 chybu spouštěče nevyvolal

## TC-10-26: Potvrzení smazání po úpravě rezervace ve druhé záložce rezervaci nesmaže a zeptá se znovu

- **AK:** US-10/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** čekající rezervace „R“ s poznámkou „QA poznamka puvodni“; majitelka ve dvou záložkách A a B téhož kontextu. Úprava ve druhé záložce změní poznámku (verze se zvýší, `api.ts:402`).
- **Kroky:**
  1. Majitelka otevře detail R v záložce A, klikne na „Smazat rezervaci“ a počká na upozornění a tlačítko „Smazat natrvalo“.
  2. Majitelka otevře detail R v záložce B, změní poznámku na „QA poznamka nova“, klikne na „Uložit změny“ a počká, až se v detailu ukáže nová poznámka.
  3. Test přečte řádek R (poznámka, `version`) a záznamy `audit_log` rezervace R.
  4. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“ (zastaralé potvrzení).
  5. Test vyhodnotí odpověď a hlášku formuláře.
  6. Test přečte řádek R a záznamy `audit_log` rezervace R.
  7. Test ověří, jaké tlačítko záložka A teď nabízí.
  8. Majitelka v záložce A klikne na „Smazat rezervaci“, počká na upozornění a tlačítko „Smazat natrvalo“, začne čekat na odpověď akce a klikne na „Smazat natrvalo“; test počká na adresu `/sprava`.
  9. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Zastaralé potvrzení rezervaci nesmaže (AK13): rezervace zůstane i s úpravou z druhé záložky a nevznikne záznam o smazání. Záložka A ukáže, že se rezervace mezitím změnila, a nenabízí už „Smazat natrvalo“: majitelka musí otázku potvrdit znovu, a až tehdy se rezervace smaže.
- **Důkaz:** krok 3: `note = 'QA poznamka nova'`, `version = 2`, jediný záznam `booking.updated`; krok 5: odpověď HTTP 200 s `"code":"STALE"` a prvek s rolí `alert` s textem `STALE` z `data/`; krok 6: stejný stav jako v kroku 3, žádný `booking.deleted`; krok 7: je tlačítko „Smazat rezervaci“ a „Smazat natrvalo“ není; krok 9: řádek R není, právě jeden záznam `booking.deleted`

## TC-10-27: Potvrzení smazání s otiskem staré verze nesmaže, ani když se v požadavku dopíše aktuální číslo verze

- **AK:** US-10/AK13
- **Typ:** negativní
- **Vrstva:** API, databáze
- **Předpoklady:** čekající rezervace „R“ (`version = 1`). Požadavek druhého odeslání („Smazat natrvalo“, s otiskem pro verzi 1) vznikne v prohlížeči a odeslání se zruší (Společné zásady). Změnu rezervace ve druhé záložce nahradí příprava: test zvýší `version` řádku R na 2 přímo v databázi (jako by ji někdo upravil). Kód: smazání kontroluje nejdřív verzi (`api.ts:748`) a potom otisk, který verzi obsahuje (`api.ts:749-750`); úkolem test case je prověřit, že otisk není zbytečný a že samotné číslo verze nestačí.
- **Kroky:**
  1. Majitelka otevře detail R, klikne na „Smazat rezervaci“, počká na tlačítko „Smazat natrvalo“, klikne na něj a odeslání se zruší; test zachytil druhý požadavek R (verze 1, otisk pro verzi 1).
  2. Test zvýší `version` řádku R na 2 a přečte řádek a záznamy `audit_log` rezervace R.
  3. Test pošle zachycený požadavek beze změny a přečte odpověď.
  4. Test pošle kopii zachyceného požadavku s polem `version` změněným na 2 (otisk zůstane z verze 1) a přečte odpověď.
  5. Po každém z kroků 3 a 4 test přečte řádek R a záznamy `audit_log` rezervace R.
  6. Kontrolní větev: majitelka obnoví detail R, klikne na „Smazat rezervaci“, počká na tlačítko „Smazat natrvalo“, začne čekat na odpověď akce a klikne na „Smazat natrvalo“; test počká na adresu `/sprava`.
  7. Test přečte řádek R a záznamy `audit_log` rezervace R.
- **Očekávaný výsledek:** Zastaralé potvrzení rezervaci nesmaže, ani když v něm někdo dopíše aktuální číslo verze (AK13): nová kontrola je nutná. Po normálním dvojím odeslání z aktuální stránky se rezervace smaže.
- **Důkaz:** krok 3: odpověď HTTP 200 s `"code":"STALE"`; krok 4: odpověď HTTP 200, která výslovně nese `"status":"confirm"` a otisk pro `id` R a **verzi 2** (ne starý otisk pro verzi 1; kód: `admin-actions.ts:83-87`, `api.ts:749-750`), žádné potvrzení smazání; krok 5: řádek R existuje, `version = 2`, žádný záznam `booking.deleted` po obou krocích; krok 7: řádek R není, právě jeden záznam `booking.deleted`

## TC-10-28: Smazání se zastaralým potvrzením po potvrzení, zrušení nebo smazání ve druhé záložce

- **AK:** US-10/AK13
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** tři kola, v každém nová čekající rezervace „R“ a dvě záložky A a B majitelky. V záložce A je upozornění a tlačítko „Smazat natrvalo“ (po prvním kliknutí na „Smazat rezervaci“, verze 1). Ve druhé záložce B se v 1. kole rezervace potvrdí („Potvrdit: <jméno>“, vznikne karta klienta, kterou test po sobě uklidí), ve 2. kole zruší („Ruším já“) a ve 3. kole smaže (dvojí odeslání). Doplňuje TC-10-26 o jiné druhy změny; smazání nezávisí na stavu rezervace, jen na verzi.
- **Kroky:**
  1. Test připraví rezervaci R a v záložce A dojde po prvním kliknutí na „Smazat rezervaci“ k upozornění a tlačítku „Smazat natrvalo“.
  2. V záložce B majitelka provede změnu daného kola a test počká, až se změna ukáže (stav „potvrzená“, „zrušená“, nebo adresa `/sprava` po smazání).
  3. Test přečte řádek R (nebo že zmizel) a záznamy `audit_log` rezervace R.
  4. V záložce A test začne čekat na odpověď akce a majitelka klikne na „Smazat natrvalo“.
  5. Test vyhodnotí odpověď; v 1. a 2. kole i hlášku formuláře.
  6. Test přečte řádek R (nebo že zmizel) a záznamy `audit_log` rezervace R.
  7. Test uklidí a zopakuje kroky 1 až 6 pro další kolo.
- **Očekávaný výsledek:** Zastaralé potvrzení smazání nesmaže rezervaci, která se mezitím změnila (AK13): potvrzenou ani zrušenou nechá být. Pokud ji ve druhé záložce smazala majitelka, druhé smazání nic neudělá a nezapíše další záznam.
- **Důkaz:** 1. kolo: krok 5 odpověď s `"code":"STALE"` a `alert` s textem `STALE`; krok 6: řádek R existuje, `status = 'confirmed'`, `version = 2`, jediný záznam rezervace je `booking.confirmed`; 2. kolo: stejně, `status = 'cancelled'`, `cancelled_by = 'owner'`, `version = 2`, jediný záznam `booking.cancelled`; 3. kolo: krok 5 odpověď s `"code":"BOOKING_NOT_FOUND"` (hlášku v DOM test nevyžaduje, stránka se vykreslí jako „Stránka nenalezena“); krok 6: řádek R není a právě jeden záznam `booking.deleted`

## TC-10-29: Auditní log po smazání ukazuje u záznamů smazané rezervace „smazaná rezervace“ a nikoli jméno

- **AK:** US-10/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** dvě čekající rezervace „R“ (bude smazána) a „L“ (zůstane živá) s jedinečnými jmény a jinými časy dne D. Majitelka s každou udělá, aby měly záznamy auditu vlastní prací: u obou upraví poznámku (`booking.updated`), R navíc zruší (`booking.cancelled`) a nakonec smaže (`booking.deleted`). Čtení auditního logu jako takové patří US-18 a obsah záznamů bez osobních údajů TK-06; tady se ověřuje jen označení smazané rezervace. Kód: jméno se k záznamu doplňuje z tabulky `bookings` podle `entity_id` a když řádek není, vypíše se „smazaná rezervace“ (`app_src/src/app/sprava/audit/audit-section.tsx:32-35`, text `app_src/src/texts/cs.ts:328`, štítek `kód`).
- **Kroky:**
  1. Majitelka upraví poznámku u R a u L a zruší R; test počká na změny.
  2. Majitelka otevře auditní log filtrovaný na rezervaci R (`/sprava/audit?rezervace=<id R>`) a test si zapíše řádky: u každého je jméno klienta R jako odkaz na detail.
  3. Majitelka otevře auditní log filtrovaný na rezervaci L a test si zapíše řádky (kontrola, že živá rezervace jméno ukazuje).
  4. Majitelka smaže R (dvojí odeslání) a test počká na adresu `/sprava`.
  5. Majitelka otevře auditní log filtrovaný na rezervaci R.
  6. Majitelka otevře auditní log filtrovaný na rezervaci L.
  7. Test prohledá celý text stránky z kroku 5 na jméno, telefon a poznámku R.
- **Očekávaný výsledek:** U všech záznamů smazané rezervace (úprava, zrušení, smazání) je místo jména napsáno „smazaná rezervace“ a žádný nemá odkaz na detail (AK14); jméno, telefon ani poznámka R na stránce nejsou. U živé rezervace L zůstává jméno jako odkaz.
- **Důkaz:** krok 2: dva řádky (úprava, zrušení), každý se jménem R jako odkaz; krok 5: tři řádky (úprava, zrušení, smazání), každý s textem „smazaná rezervace“ ve sloupci „Co“ a bez odkazu na detail; krok 7: jméno, telefon ani poznámka R se na stránce nevyskytují; krok 6: řádek úpravy L se jménem L jako odkaz; databáze: u R tři záznamy auditu (`booking.updated`, `booking.cancelled`, `booking.deleted`) a řádek R neexistuje

## TC-10-30: Znovu odeslaný původní formulář po smazání rezervace se zamítne kontrolou ALTCHA

- **AK:** US-10/AK15
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** aktivní služba „A“; jedinečné jméno, telefon a poznámka klienta; klient odešle formulář v prohlížeči se skutečným widgetem ALTCHA „u nás“ na 10:00 dne D; majitelka smazanou rezervaci smaže ve druhém kontextu. Zachycený požadavek se pošle znovu podle US-05 (TC-05-34): stejný `formToken` a řešení ALTCHA, které první odeslání spotřebovalo. Kód: opakované odeslání se pozná podle `formToken` jen u rezervace, která existuje (`app_src/src/modules/bookings/api.ts:175-176`); po smazání se bere jako nové odeslání a řešení ALTCHA se zkontroluje a spotřebované se odmítne (`api.ts:163, 179-181`, `protection/api.ts:77`, kód `BOT_CHECK_USED`, štítek `kód`: AK žádá „všechny kontroly včetně ALTCHA“). Řešení se po smazání ukládá dál (tabulka `altcha_used_challenges`), takže platí do konce své platnosti.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí „U nás“, službu „A“ a den D, klikne na „Zobrazit volné časy“, vybere 10:00, vyplní jméno a telefon a odešle formulář; test zachytí odeslaný požadavek a počká na potvrzení.
  2. Test přečte řádek rezervace podle jedinečného jména (zapamatuje si `id`).
  3. Majitelka otevře detail rezervace, klikne na „Smazat rezervaci“, pak na „Smazat natrvalo“ a počká na adresu `/sprava`.
  4. Test se podívá do databáze na řádky podle jedinečného jména a telefonu klienta a zapíše si počet záznamů `audit_log` s akcí `booking.created` a počet řádků `booking_submissions` s adresou klienta (rozdíl proti stavu těsně před, ne absolutní počet; tabulky jiné testy neuklízejí).
  5. Test pošle zachycený požadavek znovu beze změny a přečte odpověď.
  6. Test pošle kopii zachyceného požadavku bez pole `altcha` (pole vyjmuté) a přečte odpověď.
  7. Po každém z kroků 5 a 6 test přečte řádky podle jedinečného jména a telefonu, počet záznamů `booking.created` a počet řádků `booking_submissions` adresy klienta.
- **Očekávaný výsledek:** Znovu odeslaný původní formulář se po smazání bere jako nové odeslání se všemi kontrolami včetně ALTCHA: nevrátí smazanou rezervaci a nic neuloží (AK15). Spotřebované řešení se odmítne, chybějící řešení také.
- **Důkaz:** krok 5: odpověď HTTP 200 s `"status":"error"` a `"code":"BOT_CHECK_USED"`, bez `"status":"saved"` a bez klíče `summary`. Jméno klienta se v těle nehledá: chybová odpověď vrací vyplněné hodnoty formuláře (`values`, včetně jména), aby se formulář nevyprázdnil (`app_src/src/app/actions.ts:20-23, 32-38, 58`); krok 6: `"status":"error"` a `"code":"BOT_CHECK_FAILED"`; krok 4 i krok 7: v tabulce `bookings` žádný řádek s jedinečným jménem ani telefonem; po obou krocích se počet záznamů `booking.created` a počet řádků `booking_submissions` adresy klienta rovná hodnotám z kroku 4

## TC-10-31: Znovu odeslaný původní formulář po smazání s novým platným řešením projde všemi kontrolami jako nová rezervace

- **AK:** US-10/AK15
- **Typ:** pozitivní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** jako TC-10-30 (zachycený požadavek, smazání majitelkou); navíc dvě nová platná řešení ALTCHA spočítaná v Node na skutečném čase serveru (US-05, druhé platné řešení; hodiny se u AK15 nenastavují, Společné zásady) a cizí rezervace „X“ zapsaná přímo do databáze na tentýž čas 10:00 dne D (příprava, uklidí ji fixtura). Tato dávka pokrývá jen to, co se mění smazáním: kontrolu formToken (po smazání nic nevrací), ALTCHA (spotřebované a chybějící řešení), obsazený čas a nový záznam i počítadlo adresy; ostatní kontroly veřejného odeslání (pole formuláře, mřížka, uzávěrka, limit telefonu, limit adresy) ověřuje US-05, US-02 a US-06. Ukazuje, že po smazání platí všechny kontroly (i obsazený čas) a že se vrátí nová rezervace, ne smazaná.
- **Kroky:**
  1. Klient odešle formulář „u nás“ na 10:00 dne D v prohlížeči; test požadavek zachytí a počká na potvrzení.
  2. Test přečte řádek rezervace a zapamatuje si její `id` („staré `id`“).
  3. Majitelka rezervaci smaže (dvojí odeslání) a test počká na adresu `/sprava`.
  4. Test zapíše cizí rezervaci X na čas 10:00 dne D.
  5. Test pošle kopii zachyceného požadavku s novým platným řešením ALTCHA (stejný `formToken`) a přečte odpověď.
  6. Test cizí rezervaci X smaže.
  7. Test pošle kopii zachyceného požadavku s dalším novým platným řešením ALTCHA (stejný `formToken`) a přečte odpověď.
  8. Test přečte řádky podle jedinečného jména a telefonu klienta, záznamy `audit_log` obou `id` a počet řádků `booking_submissions` s adresou klienta; stejný počet si zapíše i před krokem 5 (v kroku 3 po smazání) a po kroku 5.
- **Očekávaný výsledek:** Po smazání se opakované odeslání bere jako nové (AK15): s obsazeným časem se odmítne a po uvolnění času se uloží jako nová rezervace s novým `id`. Smazaná rezervace se nevrátí.
- **Důkaz:** krok 5: odpověď HTTP 200 s `"status":"error"` a `"code":"SLOT_TAKEN"`, v tabulce `bookings` stále žádný řádek klienta; krok 7: odpověď se stavem `saved` a shrnutím s jménem, telefonem a službou klienta; krok 8: právě jeden řádek s jedinečným jménem a právě jeden s telefonem, jeho `id` je jiné než staré `id`; právě jeden záznam `booking.created` s novým `id` (a staré `id` má `booking.created` a `booking.deleted`); `status = 'pending'`, začátek 10:00 dne D; počet řádků `booking_submissions` adresy klienta se po kroku 5 (odmítnutí) nezměnil a po kroku 7 (uložení) vzrostl o 1
