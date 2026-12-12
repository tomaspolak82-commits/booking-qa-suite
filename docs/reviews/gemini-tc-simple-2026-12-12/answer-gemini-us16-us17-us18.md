### Nálezy (seřazené podle závažnosti)

1. **Závažnost:** vysoká
   - **Místo:** `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md` (`TC-18-01` ř. 37–47, 155, 160–163; `TC-18-07` ř. 119–129, 198–201), souvisí s `docs/test-cases/US-18-strankovani-a-filtry.md` (`TC-18-55` ř. 88–99, 233–236) a `docs/test-cases/US-17-karta-klienta.md` (ř. 265) / `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (ř. 350).
   - **Proč je to problém:** `TC-18-01` a `TC-18-07` zapisují auditní řádky s časem `now() - 1..3 minuty`, otevřou `/sprava/audit` bez filtru a tvrdí, že **první tři (resp. dva) řádky** výpisu jsou jejich. Dávky US-17 však výslovně `audit_log` neuklízejí (na rozdíl od US-16 a US-18). Jakýkoli dřívější test v témže běhu, který zapsal do auditu v posledních 1–3 minutách, má v logu záznamy s časem `now()` — tedy novější než testovací data `TC-18-01`/`TC-18-07`. Obdobně `TC-18-55` spoléhá na `now() - 1 minuta` vůči cizím záznamům téhož typu.
   - **Dopad:** Falešné pády `TC-18-01` a `TC-18-07` při spuštění celé sady na sdílené DB (i sériově, bez paralelismu).
   - **Jak ověřit:** Spustit libovolný test zapisující do `audit_log` bez úklidu (např. z US-17) a bezprostředně po něm `TC-18-01` a `TC-18-07` — jejich řádky nebudou na 1.–3. pozici.
   - **Jistota:** jisté.

2. **Závažnost:** vysoká
   - **Místo:** `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (`TC-17-65` ř. 230–248, 413–418; `TC-17-66` ř. 250–268, 420–422; `TC-17-67` ř. 270–288, 424–426; `TC-17-68` ř. 290–308, 428–431); srov. `docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md` (ř. 437).
   - **Proč je to problém:** Očekávané výsledky v `TC-17-65` až `TC-17-68` natvrdo předepisují, která ze dvou souběžných operací musí vyhrát (v 1. kole smazání K1, ve 2. kole zachování K2). Oddíl `Pro automatizaci` (ř. 416) přitom připouští, že FIFO pořadí uvolnění zámku je jen „domněnka“, a US-16 (ř. 437) správně uvádí, že PostgreSQL pořadí přidělení zámku nezaručuje. Navíc pokyn v ř. 416 („přijme obě pořadí“) v rozporu s tělem TC umožní, aby obě kola skončila stejným vítězem a druhá chybová větev (`CLIENT_NOT_FOUND` vs. `CLIENT_HAS_BOOKINGS` / nová otázka) se vůbec neověřila. U `TC-17-65`–`TC-17-67` také kroky otevírají druhou operaci až po uzamčení řádku, ne předem v druhé záložce (na rozdíl od `TC-17-68`).
   - **Dopad:** Buď nestabilní (flaky) testy při dodržení TC, nebo neověření jedné ze dvou větví AK21–AK24 při ústupku v ř. 416.
   - **Jak ověřit:** Zkontrolovat proti AK21–AK24 (které nevyžadují deterministického vítěze při souběhu) a porovnat, zda zámek na jednom řádku vůbec umožňuje spolehlivě vynutit oba vítěze; případně obě větve oddělit sekvenčním testem + souběhem s přípustnou dvojicí výsledků.
   - **Jistota:** jisté.

3. **Závažnost:** střední
   - **Místo:** `docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md` (`TC-16-19` ř. 283–296, 429–433).
   - **Proč je to problém:** Tělo TC má `Vrstva: E2E, databáze` a v očekávaném výsledku i důkazu vyžaduje viditelnou hlášku v pohledu majitelky („ukáže se hláška, že se rezervace mezitím změnila“). Oddíl `Pro automatizaci` (ř. 432) to ale oslabuje: „Hláška `STALE` se ověřuje z odpovědi serveru; ve stránce jen tam, kde zůstane.“ Test napsaný podle ř. 432 by prošel i tehdy, kdyby `revalidatePath` hlášku v UI okamžitě smazal a majitelka neviděla žádnou zpětnou vazbu.
   - **Dopad:** Možné přehlédnutí UI chyby (zmizelá chybová hláška po překreslení) a nesoulad mezi vrstvou TC (`E2E, databáze`) a způsobem ověření (`API`).
   - **Jak ověřit:** Porovnat `TC-16-19` ř. 287, 295–296 s ř. 432 a ověřit v běžící aplikaci, zda hláška `STALE` v DOM zůstává, nebo mizí.
   - **Jistota:** jisté.

4. **Závažnost:** střední
   - **Místo:** `docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md` (`TC-16-11` až `TC-16-14`, ř. 172–227) vůči `US-16/AK8`.
   - **Proč je to problém:** `US-16/AK8` požaduje, aby při ručním zápisu šlo klienta přiřadit „stejně jako při potvrzení“. Žádný test case ale neověřuje základní cestu bez shody s výchozí volbou „Nový klient“ (založení nové karty bez zásahu do nabídky, včetně zkopírování adresy u rezervace „u klienta doma“), ani české abecední řazení ostatních klientů v nabídce ručního zápisu.
   - **Dopad:** Chyba při zakládání nového klienta z ručního zápisu bez shody (např. nezkopírování adresy nebo selhání bez `clientChecked`) by unikla.
   - **Jak ověřit:** Projít `TC-16-11` (volí existujícího E), `TC-16-12` (shoda → M), `TC-16-13` (shoda → Nový klient, „u nás“), `TC-16-14` (API negativní) — cesta „bez shody → výchozí Nový klient“ chybí.
   - **Jistota:** jisté.

5. **Závažnost:** střední
   - **Místo:** `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (`TC-17-63` ř. 206–216, 405–407; `TC-17-64` ř. 218–228, 409–411) vůči `US-17/AK20`.
   - **Proč je to problém:** Oba test casy ověřují pouze nepřítomnost tlačítka „Smazat klienta“ v UI a přímý `DELETE` v DB pod `massage_runtime`. Ani jeden neověřuje serverovou akci `deleteClientAction` (přes vrstvu `API`/replay) pro klienta s rezervací — zejména pro klienta jen se **zrušenou** rezervací (potvrzená se nepřímo dotkne až v souběhu `TC-17-65`–`67`).
   - **Dopad:** Pokud by serverová akce u klienta se zrušenou rezervací chyběla kontrolu nebo padala technickou chybou místo čistého odmítnutí, testy by prošly.
   - **Jak ověřit:** Doplnit do `TC-17-63`/`TC-17-64` (nebo sloučeného TC) odeslání kopie `deleteClientAction` na klienta se zrušenou/potvrzenou rezervací a ověřit odmítnutí serverem.
   - **Jistota:** jisté.

6. **Závažnost:** střední
   - **Místo:** `docs/test-cases/US-18-strankovani-a-filtry.md` (`TC-18-51` ř. 37–47, `TC-18-52` ř. 49–60, `TC-18-57` ř. 113–124, `TC-18-58` ř. 126–136, poznámky ř. 212, 217–222) — *posouzení autorova slabého místa*.
   - **Proč je to problém:** Pro přesnou hranici 50 vs. 51 záznamů (`AK9`/`AK10`) je filtrování na sdílené DB obhajitelný kompromis, ale výsledek je, že **stránkování nefiltrovaného výpisu `/sprava/audit` se neověřuje nikde** (každý test stránkování používá `rezervace=` nebo `klient=`). Navíc `TC-18-51`, `52`, `57`, `58` vkládají UUID záznamu `contact.updated` do pole **„ID rezervace“** (ř. 212), čímž testy vážou na nezdokumentovaný detail implementace (že filtr nekontroluje typ `booking.*`).
   - **Dopad:** Chyba ve stránkování bez filtru (např. generování odkazu `?strana=2` bez ostatních parametrů) by unikla; a případné zpřísnění filtru „ID rezervace“ jen na `booking.*` by rozbilo 4 nesouvisející testy.
   - **Jak ověřit:** Ověřit alespoň existenci 50 řádků a přechod na `?strana=2` na nefiltrovaném `/sprava/audit` (při ≥51 záznamech v logu); pro `TC-18-51`/`52`/`57`/`58` použít `booking.updated` místo `contact.updated`.
   - **Jistota:** jisté.

7. **Závažnost:** střední
   - **Místo:** `docs/test-cases/US-18-vypis-a-obsah-zaznamu.md` (`TC-18-03` ř. 63–74, 171–174) vůči `docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md` (`TC-16-03` ř. 59–71, 324, 349).
   - **Proč je to problém:** `TC-18-03` (ř. 173) tvrdí: „Potvrzení z přehledu bez výběru klienta nezakládá kartu a zapíše jen `booking.confirmed`“. To je v přímém rozporu s `US-16/AK2` a `TC-16-03` (ř. 349), podle nichž je bez shody v liště předvybraná volba „Nový klient“ a kliknutí na „Potvrdit“ kartu klienta založí (a do `booking.confirmed` zapíše i `clientId`, ř. 324).
   - **Dopad:** Pokud builder přehlédne záložní větu v ř. 173, zůstane po `TC-18-03` neuklizená karta klienta (a případně nesedí sloupec `Změna`, pokud by se `clientId` renderovalo).
   - **Jak ověřit:** Porovnat ř. 173 v `US-18-vypis-a-obsah-zaznamu.md` s ř. 324 a 349 v `US-16-prirazeni-rezervace-ke-klientovi.md`.
   - **Jistota:** jisté.

8. **Závažnost:** střední
   - **Místo:** `docs/test-cases/US-17-karta-klienta.md` (`TC-17-05` ř. 97–109, 289) a `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (`TC-17-54` ř. 84–96, 369).
   - **Proč je to problém:** V těle obou test casů je pro prázdné jméno / prázdnou poznámku očekávaný výsledek vágní („hláška od aplikace nebo od prohlížeče“) a `Důkaz` kontrolu chyby pro tento krok vynechává — přestože `Pro automatizaci` (ř. 289, 369) správně vyžaduje `noValidate` a ověření serverové hlášky `INVALID_INPUT`.
   - **Dopad:** Test napsaný jen podle těla TC by se spokojil s HTML atributem `required` v prohlížeči a neodhalil by chybějící validaci na serveru.
   - **Jak ověřit:** Srovnat kroky/důkaz v `TC-17-05` (ř. 106–109) a `TC-17-54` (ř. 94–96) s pokyny v `Pro automatizaci` (ř. 289, 369).
   - **Jistota:** jisté.

9. **Závažnost:** střední
   - **Místo:** Chybějící negativní a hraniční případy:
     - `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (`TC-17-56` ř. 111–124; `TC-17-60` ř. 167–178),
     - `docs/test-cases/US-18-strankovani-a-filtry.md` (`TC-18-63` ř. 190–203, 276),
     - `docs/test-cases/US-16-prirazeni-rezervace-ke-klientovi.md` (`TC-16-04` ř. 73–85).
   - **Proč je to problém:** Chybí důležité hraniční/negativní případy: (a) validace délky 2 001 znaků / prázdného textu při **úpravě** poznámky a neplatné/prázdné „Datum masáže“ u přidání i úpravy poznámky (`US-17/AK13, AK16`); (b) smazání klienta s **0 poznámkami** (`US-17/AK18`); (c) číselná hranice `strana=0` / `strana=-1` a neplatný parametr `typ` v `TC-18-63` (`US-18/AK20`); (d) volba „Nový klient“ při existující shodě při **potvrzení** rezervace (`US-16/AK3`, pro ruční zápis to má `TC-16-13`, pro potvrzení nic).
   - **Dopad:** Regrese na těchto okrajových cestách (např. jiný schématový parser u `updateNote` než u `addNote`, dělení/skloňování pro 0 poznámek, `strana=0` vedoucí na záporný `OFFSET` v SQL) nebudou zachyceny.
   - **Jak ověřit:** Zkontrolovat pokrytí jednotlivých hranic proti seznamu kroků uvedených TC.
   - **Jistota:** jisté.

10. **Závažnost:** nízká
    - **Místo:** `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (`TC-17-52` ř. 59–69, 359–361).
    - **Proč je to problém:** `TC-17-52` navrhuje posunout `serverClock` na „první leden po dnešku“ v 23:30 UTC (při běhu např. v březnu je to posun o ~10 měsíců dopředu). Pokud přihlášení majitelky proběhne před posunem hodin a kontrola vypršení relace porovnává s časem serveru (`new Date()`), relace může během testu vypršet.
    - **Dopad:** Nečekané přesměrování na přihlášení a pád `TC-17-52` podle kalendářního data běhu.
    - **Jak ověřit:** Zkontrolovat v implementaci relací, zda `expires_at` porovnává proti `new Date()` nebo DB `now()`, případně přihlašovat majitelku až po nastavení `serverClock` (nebo použít nejbližší zimní den / upravit `expires_at`).
    - **Jistota:** domněnka.

11. **Závažnost:** nízká
    - **Místo:** `docs/test-cases/US-17-karta-klienta.md` (`TC-17-01` ř. 51, 58; `TC-17-02` ř. 63, 69; `TC-17-03` ř. 75, 81).
    - **Proč je to problém:** `TC-17-01` a `TC-17-02` mají `Vrstva: E2E`, ale v `Důkaz` vyžadují dotaz do databáze na právě vložená přípravná data („všech šest klientů v tabulce“, „60 připravených klientů“). U čtecích testů ověření vlastního seedu nic o aplikaci nedokazuje. Podobně v `TC-17-03` (čtení dvou GET stránek) je kontrola nezměněného počtu řádků v DB nadbytečná.
    - **Dopad:** Nesoulad vrstvy s důkazem a zbytečný kód v testech bez přínosu pro odhalení chyb.
    - **Jak ověřit:** Porovnat `Vrstva` a `Důkaz` v `TC-17-01` až `TC-17-03` proti `docs/strategy.md` (oddíl 5).
    - **Jistota:** jisté.

12. **Závažnost:** nízká
    - **Místo:** `docs/test-cases/US-17-poznamky-a-smazani-klienta.md` (`TC-17-63` ř. 206–216 a `TC-17-64` ř. 218–228; `Typ` u `TC-17-65`–`TC-17-68` ř. 233, 253, 273, 293).
    - **Proč je to problém:** `TC-17-63` a `TC-17-64` jsou totožné testy lišící se jen stavem jedné rezervace (`confirmed` vs. `cancelled`); oba klienty lze ověřit v jednom test casu (jako v `TC-17-15`) a ušetřit přihlášení i druhé DB spojení. Drobnost: souběhy `TC-17-65`–`TC-17-68` mají `Typ: pozitivní`, zatímco obdobné souběhy `TC-16-08` a `TC-16-20` mají `Typ: negativní`.
    - **Dopad:** Zbytečně delší běh sady a drobná nekonzistence klasifikace.
    - **Jak ověřit:** Porovnat kroky `TC-17-63` a `TC-17-64` a pole `Typ` napříč US-16 a US-17.
    - **Jistota:** jisté.

---

### Co jsem nemohl posoudit a proč

- **Pravdivost odkazů na kód aplikace, lokátorů, textů a databázových schémat/zámků:** Kód aplikace (`app_src/`), migrace, `playwright.config.ts`, pomocníci v `support/` ani `docs/decisions.md` nebyly součástí balíku. Nemohl jsem tedy ověřit např. skutečné znění `data-testid`/`aria-label`, platnost `set role massage_runtime` v testovací DB (`TC-17-63`), chování `revalidatePath` po `STALE` (`TC-16-19`), velikost DB poolu (2 spojení) ani způsob kontroly expirace relace majitelky při posunu `serverClock` (`TC-17-52`).
- **Zbývající čtyři slabá místa označená autorem** (`US-15/AK1`, `TK-03/AK4`, `TK-07/AK10` a `AK16`, `US-01/AK7`): Soubory těchto story a dávek test casů nejsou v tomto balíku, proto jsem je neposuzoval.
- **Paralelní běh testů (počet Playwright workerů):** Bez `playwright.config.ts` nelze s jistotou určit, zda testy běží s `workers: 1` nebo paralelně; pokud by běžely paralelně, byly by rizikové i testy měnící globální nastavení nebo hodiny serveru (`TC-18-04`, `TC-17-51`, `TC-17-52`, `TC-16-11`–`14`).

