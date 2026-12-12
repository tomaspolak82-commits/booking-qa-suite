# Test casy: Jazyk, patička a repozitář

Story: TK-08

## Rozsah

- TK-08/AK1
- TK-08/AK2
- TK-08/AK3
- TK-08/AK4
- TK-08/AK5
- TK-08/AK6
- TK-08/AK7

## Odloženo

Žádné. Všech 7 kritérií je v Rozsahu a žádná jiná dávka je nepokrývá. Co story vyjmenovává jako „Mimo rozsah“ (výtvarný vkus, kontrast a responzivita v TK-07, texty v jednom souboru, hlášky prohlížeče u prázdných polí), se tady netestuje.

## Otázky pro zadavatele

- **Q1:** Kritérium AK7 říká, že v kódu vzhledu jsou „jen barvy, písma a mezery z vlastního tématu“. Aplikace má ale vlastní téma jen pro barvy, písmo a zaoblení (`app_src/src/app/globals.css:6-35`). Mezery a tloušťky písma bere z výchozí stupnice Tailwindu: třídy `px-4`, `py-3`, `px-2.5`, `sm:min-w-176`, `font-semibold`, `rounded-full` (např. `app_src/src/app/booking-form.tsx:35`, `app_src/src/app/sprava/audit/audit-section.tsx:155`). Závorka v AK7 říká jen „žádná třída výchozí barvy“. Má se kontrola AK7 omezit na barvy (paleta vypnutá, žádná třída výchozí barvy), a výchozí stupnice mezer se přijme? Návrh: ano, jen barvy. Jinak by AK7 podle doslovného znění padalo na desítkách tříd a muselo by se nejdřív opravit v aplikaci.
  - **Odpověď (Claude jako seniorní tester, 2026-12-12; Tomáš test casy neschvaluje):** Ano, kontrola AK7 hlídá barvy: paleta vypnutá (`--color-*: initial`) a žádná třída výchozí barvy. Rozpor to není: v Tailwindu 4 se mezery (`px-4` a podobně) počítají z proměnné tématu `--spacing` (`calc(var(--spacing) * 4)`, dokumentace Tailwindu přes Context7), takže mezery z tématu pocházejí, jen s výchozí hodnotou. Tloušťky písma a zaoblení kontrola nehlídá; spec N-3/AK1 jmenuje barvy, písma a mezery a „výchozí vzhled“ dělají hlavně barvy.

## TC-08-61: Úvodní stránka má dole větu, že jde o ukázkový projekt

- **AK:** TK-08/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Aplikace běží. Žádná zvláštní data nejsou potřeba.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Klient se podívá na patičku úplně dole.
- **Očekávaný výsledek:** Dole je jedna patička s větou „Ukázkový projekt – rezervace nejsou skutečné.“ Věta je přesně taková, včetně pomlčky a tečky na konci.
- **Důkaz:** Stav stránky: patička je vidět a obsahuje přesně tuto větu. Na stránce je jen jedna patička.

## TC-08-62: Stránka s potvrzením po odeslání rezervace má dole stejnou větu

- **AK:** TK-08/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Existuje zapnutá služba připravená testem. Existuje otevřený den od pozítří. Jméno a telefon klienta si test vymyslí tak, aby je žádná jiná rezervace neměla.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Klient vybere místo „U nás“, službu a den a zobrazí volné časy.
  3. Klient vybere první nabízený čas.
  4. Klient vyplní jméno a telefon.
  5. Klient odešle rezervaci a počká, až se ukáže potvrzení.
  6. Klient se podívá na patičku úplně dole.
- **Očekávaný výsledek:** Ukáže se potvrzení rezervace a dole je pořád patička s větou „Ukázkový projekt – rezervace nejsou skutečné.“
- **Důkaz:** Stav stránky: potvrzení je vidět a patička pod ním obsahuje přesně tuto větu.

## TC-08-63: Chybová stránka „nenalezeno“ má dole stejnou větu

- **AK:** TK-08/AK1
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Adresa, která v aplikaci neexistuje (test si vymyslí název, který nikde není).
- **Kroky:**
  1. Klient otevře adresu, která v aplikaci neexistuje.
  2. Klient se podívá na patičku úplně dole.
- **Očekávaný výsledek:** Ukáže se česká chybová stránka „nenalezeno“ a dole je patička s větou „Ukázkový projekt – rezervace nejsou skutečné.“
- **Důkaz:** Odpověď serveru má stav 404. Na stránce je česká chybová stránka a patička s touto větou.

## TC-08-64: Přihlašovací stránka správy má dole stejnou větu

- **AK:** TK-08/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka není přihlášená (nový prohlížeč bez uložených přihlášení).
- **Kroky:**
  1. Majitelka otevře správu.
  2. Majitelka se podívá na patičku úplně dole.
- **Očekávaný výsledek:** Je vidět přihlašovací formulář a dole patička s větou „Ukázkový projekt – rezervace nejsou skutečné.“
- **Důkaz:** Stav stránky: nadpis „Přihlášení“ a pole „Heslo“ jsou vidět, patička obsahuje přesně tuto větu.

## TC-08-65: Každá hlavní stránka správy po přihlášení má dole stejnou větu

- **AK:** TK-08/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená.
- **Kroky:**
  1. Majitelka otevře přehled rezervací.
  2. Majitelka otevře stránku pro zápis nové rezervace.
  3. Majitelka otevře stránku blokací.
  4. Majitelka otevře stránku pro zrušení dnů.
  5. Majitelka otevře seznam klientů.
  6. Majitelka otevře auditní log.
  7. Majitelka otevře správu služeb.
  8. Majitelka otevře nastavení.
  9. Na každé z osmi stránek se majitelka podívá na patičku úplně dole.
- **Očekávaný výsledek:** Na všech osmi stránkách je dole patička s větou „Ukázkový projekt – rezervace nejsou skutečné.“ Žádná stránka nepřesměruje na přihlášení.
- **Důkaz:** Stav každé stránky: je vidět navigace správy (majitelka je přihlášená) a patička obsahuje přesně tuto větu.

## TC-08-66: Stránky správy s konkrétní rezervací a klientem mají dole stejnou větu

- **AK:** TK-08/AK2
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Existuje rezervace připravená testem. Existuje klient s kartou připravený testem.
- **Kroky:**
  1. Majitelka otevře detail připravené rezervace.
  2. Majitelka otevře kartu připraveného klienta.
  3. Majitelka otevře detail rezervace, která neexistuje.
  4. Na každé ze tří stránek se majitelka podívá na patičku úplně dole.
- **Očekávaný výsledek:** Na detailu rezervace i na kartě klienta je dole patička s větou „Ukázkový projekt – rezervace nejsou skutečné.“ Detail neexistující rezervace ukáže českou stránku „nenalezeno“ a také s patičkou.
- **Důkaz:** Stav každé stránky: detail rezervace ukazuje jméno připraveného klienta, karta ukazuje jeho jméno, třetí stránka je „nenalezeno“; všechny tři mají patičku s touto větou.

## TC-08-67: Stránka má jazyk čeština, i když prohlížeč posílá angličtinu

- **AK:** TK-08/AK3
- **Typ:** pozitivní
- **Vrstva:** API
- **Předpoklady:** Aplikace běží. Majitelka není přihlášená.
- **Kroky:**
  1. Test pošle požadavek na úvodní stránku s anglickým nastavením jazyka.
  2. Test pošle stejný požadavek na přihlašovací stránku správy.
  3. Test pošle stejný požadavek na adresu, která neexistuje.
  4. Test se u každé odpovědi podívá, jaký jazyk má stránka nastavený.
- **Očekávaný výsledek:** Všechny tři stránky mají nastavený jazyk čeština (`cs`). Anglické nastavení ho nezmění.
- **Důkaz:** Odpověď serveru: v každé stránce je jazyk dokumentu `cs`.

## TC-08-68: Prohlížeč s angličtinou ukáže stejné české texty jako prohlížeč s češtinou

- **AK:** TK-08/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Existuje zapnutá služba připravená testem, aby byl na úvodní stránce vidět obsah. Majitelka zná heslo.
- **Kroky:**
  1. Klient s českým prohlížečem otevře úvodní stránku a test si zapíše text stránky.
  2. Klient s anglickým prohlížečem otevře úvodní stránku a test si zapíše text stránky.
  3. Oba prohlížeče otevřou adresu, která neexistuje, a test zapíše texty.
  4. Oba prohlížeče otevřou přihlašovací stránku správy a test zapíše texty.
  5. Majitelka se v obou prohlížečích přihlásí a otevře přehled rezervací, test zapíše texty.
  6. Test porovná texty z českého a z anglického prohlížeče u každé stránky.
- **Očekávaný výsledek:** U všech čtyř stránek jsou texty v obou prohlížečích úplně stejné a česky. Jazyk každé stránky je `cs`.
- **Důkaz:** Stav stránek: shoda textů mezi českým a anglickým prohlížečem na všech čtyřech stránkách a jazyk stránky `cs`.

## TC-08-69: Na stránkách se nenajde žádný ze známých anglických výrazů

- **AK:** TK-08/AK4
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Existuje zapnutá služba, rezervace a klient připravení testem a vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) s volnými časy; klient vybírá tuto službu a tento den. Majitelka není přihlášená. Test má seznam anglických výrazů, které by se na české stránce objevit neměly. Test čte jen nadpisy, popisky, tlačítka a hlášky (role alert a status), ne datové řádky (audit, klienti, rezervace), protože v nich můžou být data z dřívějších testů.
- **Kroky:**
  1. Klient otevře úvodní stránku a test si přečte nadpisy, popisky, tlačítka a hlášky.
  2. Klient vybere místo „U nás“, zobrazí volné časy a test si přečte to samé včetně formuláře.
  3. Klient vybere místo „U vás doma“, zobrazí volné časy a test si přečte to samé včetně pole adresy a jeho nápovědy.
  4. Klient vyplní platné jedinečné jméno a telefon „123“, odešle formulář a test přečte text hlášky (role alert).
  5. Klient odešle formulář se jménem z mezer a platným telefonem a test přečte text hlášky (role alert).
  6. Klient odešle platnou rezervaci a test přečte nadpisy, popisky a hlášku potvrzení.
  7. Klient otevře adresu, která neexistuje, a test přečte nadpisy a text stránky „nenalezeno“.
  8. Někdo otevře správu a test přečte nadpisy, popisky a tlačítka přihlašovací stránky.
  9. Někdo zadá špatné heslo a test přečte text hlášky (role alert).
  10. Majitelka se přihlásí a otevře všech osm hlavních stránek správy. U každé test přečte nadpisy, popisky, tlačítka a hlášky, ne datové řádky.
  11. Majitelka otevře detail rezervace a kartu klienta a test přečte to samé.
  12. Test u každé stránky zkontroluje, že v přečtených textech není žádný výraz ze seznamu. Výraz „404“ se hledá jen na stránce „nenalezeno“.
- **Očekávaný výsledek:** Na žádné stránce a v žádné hlášce se neobjeví výraz ze seznamu anglických slov.
- **Důkaz:** Stav stránek: u každé stránky a u každé ze tří chybových hlášek (telefon, jméno, heslo) je výsledek kontroly „nalezeno 0 anglických výrazů“. Když něco najde, test ukáže stránku a nalezený výraz. Test vypíše počet přečtených nadpisů, popisků, tlačítek a hlášek, aby nulový počet nevypadal jako úspěch.

## TC-08-70: Člověk projde stránky a anglický text nenajde

- **AK:** TK-08/AK4
- **Typ:** pozitivní
- **Vrstva:** ruční
- **Předpoklady:** Aplikace běží s připravenými daty (služba, čekající a zrušená rezervace, klient s poznámkou, blokace). Test se pouští ručně, protože seznam slov z TC-08-69 nikdy neprokáže, že anglický text nikde není.
- **Kroky:**
  1. Člověk projde stránky klienta: úvodní stránku, výběr místa, dne a času, formulář, chybu ve formuláři, potvrzení a stránku „nenalezeno“.
  2. Člověk projde stránky správy: přihlášení, chybné heslo, všech osm stránek, detail rezervace a kartu klienta.
  3. Člověk si u každé stránky všímá nadpisů, popisků, tlačítek, hlášek, prázdných seznamů a hlášek po akcích (potvrzení, zrušení, uložení).
  4. Člověk zapíše každý anglický text, který najde, s adresou stránky.
- **Očekávaný výsledek:** Žádný anglický text mezi nadpisy, popisky, tlačítky a hláškami. Hlášky prohlížeče u prázdných povinných polí se nepočítají (story je vylučuje).
- **Důkaz:** Záznam ruční kontroly: seznam projitých stránek se stavem „v pořádku“ nebo s nalezeným anglickým textem, datum a kdo kontrolu dělal.

## TC-08-71: Skenování hesel a klíčů v pevné verzi nic nenajde, lokálně ani v automatickém ověření

- **AK:** TK-08/AK5
- **Typ:** pozitivní
- **Vrstva:** kód
- **Předpoklady:** Neautomatizuje se, vede se zvlášť jako záznam kontroly. Důvod: skenování je nástroj mimo prohlížeč a databázi a sada ho nemá jako součást testů; automatické ověření při nahrání běží na cizím serveru, kam sada nesáhne. Na počítači je nainstalovaný nástroj gitleaks.
- **Kroky:**
  1. Čtenář najde v dokumentaci aplikace, kterou verzi gitleaks aplikace předepisuje.
  2. Čtenář najde v nastavení automatického ověření při nahrání krok, který skenování spouští, a ověří, že používá tutéž pevnou verzi, ne „nejnovější“.
  3. Čtenář ověří, že lokální skenování používá tutéž verzi (vypíše verzi nainstalovaného nástroje).
  4. Čtenář spustí skenování nad celým repozitářem aplikace včetně historie.
  5. Čtenář si vyrobí zkušební složku mimo repozitář, vloží do ní soubor s vymyšleným klíčem a spustí skenování nad ní.
- **Očekávaný výsledek:** Verze je v dokumentaci, v automatickém ověření i na počítači stejná a pevně daná. Skenování repozitáře nenajde žádné heslo, klíč ani token. Skenování zkušební složky vymyšlený klíč najde, takže je vidět, že skenování opravdu funguje.
- **Důkaz:** Záznam kontroly: tři výpisy verze, výsledek skenování repozitáře (žádný nález, návratový kód 0) a výsledek skenování zkušební složky (aspoň jeden nález, návratový kód 1).

## TC-08-72: Mezi sledovanými soubory není soubor s lokálními tajnými hodnotami

- **AK:** TK-08/AK6
- **Typ:** negativní
- **Vrstva:** kód
- **Předpoklady:** Neautomatizuje se, vede se zvlášť jako záznam kontroly. Důvod: kritérium se týká obsahu repozitáře, ne chování aplikace. Žádný zkušební soubor se nezakládá.
- **Kroky:**
  1. Čtenář vypíše všechny soubory sledované v repozitáři aplikace.
  2. Čtenář mezi nimi hledá názvy začínající `.env` (kromě `.env.example`), končící `.local`, `.pem`, `.key`, `.p12`, `.pfx`, nebo s názvem `id_rsa`, `credentials` či `secrets`. Pokud je mezi sledovanými soubory `.env.example`, jeho obsah zkontroluje Tomáš sám ve svém terminálu (soudci `.env*` nečtou); záznam uvede jen „obsah zkontroloval Tomáš, bez skutečných hodnot“.
  3. Čtenář se Gitu zeptá, jestli by sledoval cestu s názvem `.env.local`. Soubor s tímto názvem přitom nemusí existovat.
- **Očekávaný výsledek:** Mezi sledovanými soubory žádný takový není. Případný vzorový soubor `.env.example` smí být jen tehdy, když neobsahuje žádné skutečné hodnoty. Git cestu `.env.local` ignoruje.
- **Důkaz:** Záznam kontroly: výpis sledovaných souborů bez nálezů a odpověď Gitu, že cesta je ignorovaná (a podle kterého pravidla).

## TC-08-73: Výchozí paleta Tailwindu je v tématu vypnutá

- **AK:** TK-08/AK7
- **Typ:** pozitivní
- **Vrstva:** kód
- **Předpoklady:** Neautomatizuje se, vede se zvlášť jako záznam kontroly. Důvod: vlastnost kódu, kterou běžící stránka neukáže (nepoužitá barva se do stránky vůbec nedostane).
- **Kroky:**
  1. Čtenář otevře jediný soubor se styly aplikace a najde blok vlastního tématu.
  2. Čtenář ověří, že blok na začátku vypíná všechny výchozí barvy.
  3. Čtenář projde barvy, které blok dál definuje, a ověří, že každá barva v bloku má vlastní hodnotu zapsanou přímo v bloku, ne odkaz na výchozí paletu (název může připomínat Tailwind, např. `rose`).
  4. Čtenář ověří, že písmo je z tématu: blok tématu definuje písmo (`--font-sans`) a v kódu aplikace je jediné nastavení rodiny písma, které ho používá. Žádná jiná rodina písma tam není.
  5. Čtenář ověří, že aplikace nemá žádný druhý soubor se styly ani nastavení Tailwindu, které by paletu zase zapnulo.
- **Očekávaný výsledek:** Téma vypíná výchozí paletu a obsahuje jen vlastní barvy. Písmo je z tématu. Nic paletu znovu nezapíná.
- **Důkaz:** Záznam kontroly: odkaz na řádek, který vypíná paletu, seznam vlastních barev z tématu a odkaz na řádek s písmem v tématu a na řádek, který ho používá.

## TC-08-74: V kódu není žádná třída výchozí barvy Tailwindu

- **AK:** TK-08/AK7
- **Typ:** negativní
- **Vrstva:** kód
- **Předpoklady:** Neautomatizuje se, vede se zvlášť jako záznam kontroly. Kontrola hlídá jen barvy (odpověď na Q1).
- **Kroky:**
  1. Čtenář prohledá kód aplikace a hledá třídy výchozích barev, např. `bg-blue-500`, `text-gray-700`, `border-red-300`, i s bílou a černou (`bg-white`, `text-black`).
  2. Čtenář prohledá kód a hledá barvy zapsané přímo (např. `#fff`, `rgb(`, `style=`, hodnoty v hranatých závorkách) všude mimo blok `@theme` v souboru se styly. Uvnitř bloku `@theme` hex hodnoty být mají, tam je definice tématu.
  3. Čtenář zkusí totéž hledání s vlastní barvou z tématu (např. `bg-berry`), aby ověřil, že hledání funguje.
- **Očekávaný výsledek:** Hledání výchozích barev nenajde nic. Hledání vlastní barvy ji najde, takže hledání nefunguje naprázdno. Všechny barvy v kódu jsou z tématu.
- **Důkaz:** Záznam kontroly: použité hledání, počet nálezů u výchozích barev (0) a u vlastní barvy (aspoň 1).

## Pro automatizaci

Oddíl je pro buildera a pro toho, kdo vede záznamy kontrol kódu. Test casy nahoře ho nepotřebují.

### Společné

- **Místa v kódu.** Patičku dělá `app_src/src/app/layout.tsx:12-17`: prvek `<footer>` s textem `texts.app.demoNotice` (`app_src/src/texts/cs.ts:6`) je v kořenovém rozvržení hned za obsahem, takže ho dostane každá stránka. Jazyk dokumentu je `<html lang="cs">` na řádku 12. Stránku „nenalezeno“ dělá `app_src/src/app/not-found.tsx` (bere se i pro neexistující detail rezervace a klienta, `notFound()`). Aplikace nemá `error.tsx` ani `global-error.tsx` (viz Nález v hlášení), takže jiná chybová stránka než „nenalezeno“ neexistuje a sada žádnou jinou nezkouší.
- **Lokátor patičky.** Prvek `<footer>` přímo v `<body>` má ARIA roli `contentinfo`: `getByRole('contentinfo')`. Kontrola: přesně jeden, viditelný, `toHaveText` s přesným textem. Text patičky brát z `data/` (zdroj spec R-19 a `cs.ts:6`, štítek `kód` u přesného znění: spec ho cituje, ale pomlčka je dlouhá „–“, ne „-“). Test nesmí zapsat znění z `cs.ts` dynamicky, má ho mít jako konstantu z `data/`, jinak by změna znění neodhalila nic.
- **Pohled klienta a majitelky.** Klient je kontext bez přihlášení. Majitelka se přihlašuje jako v `docs/test-cases/US-08-prihlaseni-majitelky.md` (fixtura `ownerPassword`, úklid relace). Hlavička `x-forwarded-for` s vlastní adresou jako ve strategii, oddíl 7.
- **Data.** Služby, rezervace přes `testServices.create` a `testBookings.insertOccupying`, den D je první otevřený den od pozítří (`requireEmptyDays`), jedinečná jména přes `uniqueName`. Hodiny serveru se nenastavují. Klient s kartou: `support/clients.ts` nemá pomocníka, který by kartu založil v databázi; builder doplní jednoduché vložení řádku klienta a jeho úklid (po rezervacích, před službami), nebo klienta založí potvrzením rezervace jako v US-10.
- **Čekání.** Na stav (patička, nadpis, odpověď serveru), ne na čas. Texty číst až po vykreslení hlavního obsahu stránky, aby nebyl vidět jen „Načítáme…“ (úvodní stránka a správa mají `Suspense` s textem „Načítám…“ (`texts.app.loading`), `page.tsx:22`, `sprava/page.tsx:10`).

### TC-08-61 až TC-08-63

- Úvodní stránka je `/`. Potvrzení po odeslání se ukáže na téže adrese (`booking-form.tsx:32`, `data-testid="confirmation"`), není to samostatná stránka. Patička je na něm proto vždy z rozvržení. Odeslání rezervace přes stávající page objecty rezervace v `pages/` (`booking-first-send.ts`, `booking-confirmation.ts`); ALTCHA řeší skutečný widget (`docs/decisions.md`, ALTCHA v testech). Rezervaci, kterou test vyrobí, uklidit jako v US-05.
- TC-08-62: patičku číst až po objevení `data-testid="confirmation"`, jinak by se ověřila patička formuláře před odesláním. Důkaz navíc: počet patiček je pořád 1.
- TC-08-63: adresa jako `/neexistuje-<uniqueName>`. Odpověď zachytit (`page.goto` vrací odpověď) a ověřit stav 404; Next.js vrací u `not-found.tsx` stav 404 (komentář v `not-found.tsx:5`). Nadpis stránky z `texts.notFound.title` (`cs.ts`, štítek `kód`). Dokumentace Next.js (Context7): `not-found.js` se vykresluje uvnitř rozvržení, patička tedy na stránce je.

### TC-08-64 až TC-08-66

- Přihlašovací stránka je `/sprava` bez přihlášení: stejná adresa, odpověď 200, formulář místo přehledu (`sprava/admin-section.tsx:47`, viz US-08, Společné zásady). Nadpis „Správa rezervací“ stojí na stránce vždy, nic nedokazuje; přihlašovací stránku dokazuje nadpis „Přihlášení“ a pole „Heslo“.
- TC-08-65, osm adres: `/sprava`, `/sprava/rezervace/nova`, `/sprava/blokace`, `/sprava/zrusit-dny`, `/sprava/klienti`, `/sprava/audit`, `/sprava/sluzby`, `/sprava/nastaveni` (`admin-nav.tsx`). Seznam adres patří do `data/`. Test prochází adresy po jedné, `goto` pro každou. Důkaz, že je majitelka přihlášená: navigace s názvem „Správa“ je vidět (jinak by stránka ukázala přihlášení, také s patičkou, a test by nic nedokázal). `expect.soft` brána zakazuje, test při první chybě končí; v hlášení je adresa v názvu kroku.
- TC-08-66: detail rezervace `/sprava/rezervace/<id>`, karta klienta `/sprava/klienti/<id>`, neexistující rezervace s `id` ve správném tvaru, ale bez řádku (jinak by tvar `id` mohl dát jiný důvod pro „nenalezeno“, ověřit podle `sprava/rezervace/[id]/page.tsx`). `id` se bere z databáze po přípravě dat.

### TC-08-67 a TC-08-68

- TC-08-67: `request.get(url, { headers: { 'Accept-Language': 'en-US' } })`, v těle regulární výraz na `<html[^>]*\blang="cs"`. Aplikace nemá žádné čtení jazyka z hlavičky ani přesměrování podle jazyka (v `app_src/src` se `Accept-Language` ani `locale` nevyskytují) a `<html lang="cs">` je pevné; test tedy chrání proti budoucí změně, ne proti dnešní chybě. Dokumentace Next.js (Context7) nezná automatické přepínání jazyka bez nastavení vlastního směrování.
- TC-08-68: dva kontexty prohlížeče, `locale: 'cs-CZ'` a `locale: 'en-US'` (Playwright nastaví hlavičku `Accept-Language` i `navigator.language`). Porovnává se `innerText` prvku `body` bez dat, která se mění (nic takového tu není: všechny hodnoty jsou ze stejného stavu databáze). Majitelka se v každém kontextu přihlašuje zvlášť (druhé přihlášení neukončí první, viz US-08 TC-08-09). Datumy na stránkách formátuje server vždy česky (`app_src/src/app/format.ts:2-23`, `Intl.DateTimeFormat("cs-CZ")`), takže i ony musí být stejné. Widget ALTCHA je neviditelný (`altcha-widget.tsx:25`, `display="invisible"`), v anglickém prohlížeči nic nezobrazí; kdyby ano, shoda textů to odhalí.

### TC-08-69 a TC-08-70

- TC-08-69: seznam anglických výrazů patří do `data/`. Povinně v něm jsou výchozí anglické texty Next.js (`This page could not be found`, `Application error`, `Internal Server Error`, `404`) a obvyklé výrazy rozhraní (`Loading`, `Submit`, `Send`, `Save`, `Delete`, `Cancel`, `Confirm`, `Login`, `Log in`, `Sign in`, `Logout`, `Password`, `Error`, `Success`, `Booking`, `Appointment`, `Phone`, `Name`, `Required`, `Back`, `Next`, `Close`). Hledají se jako celá slova bez ohledu na velikost písmen; česká slova s podobným tvarem (např. „Telefon“, „Kontakt“) do seznamu nepatří. Výraz `404` se hledá jen na stránce „nenalezeno“ (jinde by ho našla telefonní čísla a data z jiných testů).
- **Co se čte (TC-08-69).** Jen nadpisy (`h1` až `h6`), popisky (`label`, `legend`), tlačítka, odkazy v navigaci a hlášky s rolí `alert` a `status`, včetně přístupných názvů tlačítek, polí a odkazů (`getByRole` s `name`). Nečte se `innerText` celého těla a nečtou se datové řádky: `audit-row`, `booking-row`, `pending-row`, seznam klientů, `service` a `managed-service`, ani vyplněné hodnoty polí. Databáze sdílí celý běh a audit se nemaže, takže by v nich byla jména a texty z dřívějších testů a test by padal nebo prošel náhodou. Název „ALTCHA“ a značka jména služby, kterou si test vymyslel, se nehledají.
- **Hlášky (TC-08-69, AK4 je jmenuje).** Telefon „123“ dává `INVALID_PHONE` (`cs.ts:432`), jméno z mezer `INVALID_INPUT` (`cs.ts:430`; prázdné jméno zastaví prohlížeč dřív, `required`), špatné heslo `LOGIN_FAILED` (`cs.ts:447`, `login-form.tsx:16`). Hláška je `role="alert"` (`booking-form.tsx:62`); její text se čte z toho prvku. Formulář „U vás doma“ má navíc pole adresy s popiskem a nápovědou (`booking-form.tsx:93-107`, `aria-describedby`); popisek a nápověda se čtou též. Špatné heslo: jeden pokus z jedinečné adresy testu (limity v `docs/test-cases/TK-01-limit-pokusu.md`), řádky `login_attempts` svého pokusu po sobě uklidit jako u TC-07-65 (`docs/test-cases/TK-07-pristupnost.md`).
- TC-08-69 dokazuje jen nepřítomnost výrazů ze seznamu. Úplnost řeší TC-08-70; test case to říká výslovně, aby zelený test nevzbuzoval falešný dojem.
- TC-08-70: záznam v `docs/` podle formátu ostatních záznamů ruční kontroly (stránky, stav, datum, kdo). Vyvolání chyby formuláře a chybného hesla stačí ručně; hláška „Zkontrolujte prosím vyplněná pole…“ je česká (`docs/decisions.md`, Nálezy z kódu, srozumitelnost je jiný nález).

### TC-08-71 až TC-08-72

- TC-08-71: verze je podle `app_src/README.md:15` `8.30.1`. Nastavení automatického ověření při nahrání je ve složce `app_src/.github/`, kterou analyst nesmí číst (`docs/decisions.md`, „Agenti neopisují“); kontrolu kroku 2 dělá hlavní relace nebo Tomáš. Příkazy: `gitleaks version`, `gitleaks git --redact <složka aplikace>` (včetně historie) a `gitleaks dir --redact <zkušební složka>`; podle dokumentace (Context7, gitleaks): příkazy `git` a `dir` existují, návratový kód 0 = bez nálezu, 1 = nález nebo chyba. `--redact` skryje nalezenou hodnotu ve výpisu; do záznamu nepatří žádná skutečná hodnota. Vymyšlený klíč do zkušební složky: řetězec tvaru, který pravidla gitleaks poznají (např. klíč AWS s vymyšlenou hodnotou), vymyšlená hodnota nemá obsahovat slovo EXAMPLE; ověřit, že skenování zkušební složky skončí s kódem 1; složka v dočasném adresáři, po kontrole smazat. Složku nikdy nezakládat uvnitř repozitáře.
- Pozor na výjimky: `.gitleaksignore` v kořeni sady (`docs/decisions.md`, „Výjimka v kontrole tajných údajů“) patří repozitáři sady, ne aplikaci. U aplikace se má ověřit, že žádný `.gitleaksignore` ani `.gitleaks.toml` nevyjímá nálezy; jinak „nic nenajde“ nic neříká.
- TC-08-72: příkaz `git -C app_src ls-files` (čtecí příkaz, subagenti ho smí: `docs/decisions.md`, Fáze 4, hooky) a `git -C app_src check-ignore -v .env.local`. `app_src/.gitignore` ignoruje `.env*` kromě `.env.example` (řádky 37-39). Žádný soubor se nezakládá: `git check-ignore` se ptá jen na cestu a soubor nemusí existovat (kontrola podle pravidel `.gitignore`), takže se nic nemaže a v repozitáři nic nezůstane. Hook `protect-secrets` zakazuje i zmínku tohoto názvu v příkazu, proto tento krok dělá hlavní relace nebo Tomáš ve svém terminálu; v záznamu se nic z obsahu souborů neuvádí.

### TC-08-73 a TC-08-74

- Téma: `app_src/src/app/globals.css:6-35`, řádek `--color-*: initial;` (řádek 7 bloku `@theme`) vypíná výchozí barvy. Dokumentace Tailwindu podle `app_src/docs/decisions.md:57` (Context7, 2026-11-10): `--color-*: initial` vypne všechny výchozí barvy a nechá jen ty z `@theme`; neověřeno znovu v této dávce. Jediný soubor se styly: `app_src/docs/architecture.md:92`. Soubor `postcss` ani `tailwind.config` aplikace nemá (kromě `next.config.ts:9-16`, který jen připojuje zavaděč `@tailwindcss/turbopack`).
- TC-08-74: hledání barev zapsaných přímo vynechává blok `@theme` v `globals.css` (řádky 8-29 mají hex hodnoty z definice tématu). Hledání v `app_src/src` (ne v `tests/`), tvar třídy `(bg|text|border|ring|fill|stroke|from|to|via|outline|divide|shadow|accent|caret|decoration)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone|white|black)(-\d{2,3})?`. Stav dnes: hledání žádnou takovou třídu nenašlo (ověřeno při psaní této dávky čtením kódu; vlastní barvy `berry`, `night`, `pending`… patří do tématu). Pozor na slovo `rose`: je to i vlastní barva (`--color-rose`, `globals.css:17`) a zároveň název výchozí barvy Tailwindu, takže třída `bg-rose` je vlastní a třída `bg-rose-500` výchozí; hledání musí rozlišit podle čísla a podle toho, zda je název v tématu. Barvy bez tříd: nalezeno jen v `modules/audit/db/schema.ts:37-38` (regulární výrazy, ne barvy).
- TC-08-73, písmo (krok 4): AK7 říká „jen barvy, písma a mezery z vlastního tématu“ a odpověď na Q1 vynechává jen tloušťky písma a zaoblení, ne rodinu písma. Proto je písmo v kroku 4 a věta „Písmo je z tématu“ v očekávaném výsledku zůstává. Stav dnes (ověřeno čtením kódu): `globals.css:32` definuje `--font-sans` v `@theme`, `globals.css:52` je jediný výskyt `font-family` v `app_src/src` a používá `var(--font-sans)`; třídy `font-sans`, `font-serif`, `font-mono` ani `font-[` v kódu nejsou.
- Mezery a písma (Q1): pokud zadavatel řekne „i mezery“, kontrola musí hledat třídy mimo tematickou stupnici (`px-4`, `py-3`, `font-semibold`, `rounded-full`, `sm:` …) a dnes by padla; pak je potřeba rozhodnout o změně aplikace, ne o změně testu.
