# Testovací strategie: booking-qa-suite

Stav: návrh ke schválení Tomášem (fáze 2, 2026-12-10). Proti tomuto dokumentu se posuzuje každý výstup agentů: test case, test, page object i report.

## 1. Co testujeme a proč

Aplikace massage-booking je rezervační systém pro jednu masérku. Klient bez registrace vybere službu, místo (u masérky, nebo u sebe doma), den a volný čas a odešle rezervaci. Majitelka po přihlášení rezervace potvrzuje, ruší a zapisuje sama, blokuje časy, spravuje služby, rozvrh, kartotéku klientů a čte auditní log.

Největší škoda vznikne, když systém nabídne nebo uloží čas, který nemá (dvě masáže najednou, rezervace po uzávěrce, termín v zavřený den), když se k údajům klientů dostane někdo jiný než majitelka, nebo když se změna ztratí či nejde dohledat. Podle toho se řadí priority (oddíl 4).

## 2. Orákulum: odkud se bere očekávaný výsledek

1. Akceptační kritérium schválené user story (`docs/user-stories/`), které odkazuje na specifikaci (`app_src/docs/spec.md`, identifikátory typu `F-3/AK1`).
2. Kde specifikace mlčí, kritérium se štítkem `kód` (chování z kódu bráno jako záměr, rozhodnutí Tomáše 2026-12-10).
3. Nikdy ne to, co aplikace právě ukazuje. Hodnota opsaná z běžící aplikace by z testu udělala záznam současných chyb.

Když kód odporuje specifikaci, platí specifikace a test chybu odhalí. Zjevná vada se nezapisuje jako požadované chování, ale jako nález (`docs/decisions.md`, Nálezy z kódu).

## 3. Rozsah

**V rozsahu:** 18 user stories klienta a majitelky a 8 technických kritérií (bezpečnost, integrita dat, čas, logy, přístupnost, jazyk) v `docs/user-stories/`. Automatizuje se po jedné story; kritérium, které ještě automatizované není, se v pokrytí vede jako odložené, ne jako pokryté.

**Mimo rozsah:**

- Položky označené `MIMO` v `docs/user-stories/inventory.md` (s důvodem u každé).
- Nasazená ukázka a produkce. Testy běží jen proti aplikaci z `app_src/` spuštěné lokálně a zapisují jen do databáze `booking_qa_test` (spec R-20: do nasazené ukázky se nikdy nezapisuje).
- Zátěžové testy a měření výkonu, kromě limitu čekání podle oddílu 8.
- Porovnávání snímků obrazovky (vizuální regrese). Stránky ukazují data a časy, které se mění s každým během, takže by snímky padaly bez chyby aplikace. Vzhled pokrývají kritéria přístupnosti a responzivity (TK-07) přes role a rozměry. Přehodnotit ve fázi 5, kdyby se našlo pár obrazovek bez měnících se dat.
- Změny aplikace, včetně doplnění `data-testid` (push do `main` aplikace nasazuje do provozu). Chybějící lokátor je nález pro vývoj.
- Vlastní testy aplikace (`app_src/tests/`). Agenti je nečtou; slouží až ve fázi 7 jako srovnání.

## 4. Rizika a pořadí automatizace

| Priorita | Oblast | Story | Proč |
|---|---|---|---|
| 1 | Rezervace klientem (jádro, nácvik ve fázi 3) | US-05 | hlavní cesta aplikace; chyba = ztracený klient nebo neplatná rezervace |
| 2 | Nabídka času: volné časy, lhůty, začátky a mezery | US-02, US-03, US-04 | špatně nabídnutý čas vede k překryvu nebo k termínu, který masérka nestihne |
| 3 | Integrita a souběh | TK-04, US-06 | dvě rezervace na jeden čas, obejití limitu na telefon |
| 4 | Přístup majitelky | US-08, TK-01, TK-02 | únik údajů klientů, změny bez přihlášení |
| 5 | Práce majitelky s rezervacemi | US-10, US-12, US-13, US-11, US-09 | potvrzení, zrušení, ruční zápis, blokace |
| 6 | Nastavení a číselníky | US-15, US-14 | rozvrh a služby určují, co se klientům nabídne |
| 7 | Klienti a dohledatelnost | US-16, US-17, US-18, TK-06 | kartotéka, poznámky, auditní a technický log |
| 8 | Ochrana proti robotům, čas | TK-03, TK-05 | ALTCHA, ukládání a zobrazení času |
| 9 | Zbytek klientské cesty, přístupnost, texty | US-01, US-07, TK-07, TK-08 | viditelné, ale menší dopad |

Pořadí v rámci stejné priority se může změnit podle toho, co vyjde z předchozí dávky. Změnu zapíše hlavní relace do `docs/decisions.md`.

## 5. Vrstvy ověření

Každý test case má vrstvu a požadovaný důkaz. Platí nejlevnější vrstva, která chování opravdu dokáže.

| Vrstva | Kdy | Důkaz |
|---|---|---|
| E2E | co klient nebo majitelka vidí a dělá v prohlížeči | stav stránky po akci (web-first ověření) |
| API | odpověď serveru bez prohlížeče: odmítnutí neplatného požadavku, souběh, ochrana formulářů | stavový kód a tělo odpovědi |
| databáze | co se uložilo nebo neuložilo; omezení přímo v databázi | dotaz přes fixture `db` (vlastník testové databáze) |
| kód | vlastnost, kterou běh neukáže (např. že se heslo nikde neloguje) | odkaz na místo v kódu; vede se zvlášť, ne jako automatizovaný test |
| ruční | co automat nerozhodne (srozumitelnost textu) | záznam ruční kontroly |

Jedna vrstva nenahrazuje druhou: že se rezervace uložila, dokáže pohled majitelky nebo dotaz do databáze, ne zelená hláška klientovi. Že server neuloží adresu u místa „U nás“, dokáže jen kontrola uložených dat, ne skryté pole ve formuláři.

## 6. Lokátory

Výchozí pořadí (podle kurzu a dokumentace Playwrightu):

1. `data-testid`, kde ho aplikace má (`getByTestId`).
2. Role s přístupným názvem, popisek pole, alternativní text (`getByRole`, `getByLabel`, `getByAltText`).
3. Stabilní `id` nebo `name` z HTML.
4. Viditelný text u hlášek a statického textu, s `exact: true`.
5. CSS podle funkčního atributu (např. `[type="submit"]`), nikdy podle vzhledu.
6. Zúžení přes rodiče nebo souseda (`filter`, řetězení). XPath se v této sadě nepoužívá.

Nikdy: absolutní cesty, pozice (`nth`, `nth-child`) bez významové kotvy, generované třídy a ID.

**Co aplikace nabízí (zjištěno 2026-12-10):** `data-testid` má jen 20 různých hodnot (21 výskytů v `app_src/src`) a všechny jsou na výpisech: řádky, karty, seznamy, stav rezervace, chybové a potvrzovací hlášky. Tlačítka, odkazy a pole formulářů ho nemají. Aplikace je jen česky. V praxi proto: kontejner podle `data-testid`, prvek uvnitř podle role a názvu (vzor `pages/home-page.ts`: karta služby `service` zúžená nadpisem se jménem služby). Text jako lokátor je v pořádku, protože se aplikace nepřekládá; když se text změní, je to změna požadavku a test má spadnout.

Lokátory jsou jen v page objectech v `pages/`. Postup a příklady: skill `locator-rules`.

## 7. Data a izolace testů

- Každý test si připraví vlastní data přes `support/` (např. `testServices.create` s jedinečným jménem z `uniqueName`) a po sobě je uklidí. Žádný test nespoléhá na data jiného testu ani na data, která náhodou jsou v databázi.
- Databáze `booking_qa_test` vzniká při každém běhu znovu: `npm test`, oba běhy `npm run mutate` (s mutantem i čistý po vrácení), každý běh brány i `npm run db:setup` ukončí otevřená spojení, databázi smažou a založí prázdnou s vlastníkem `massage_app`, pak pustí migrace aplikace (s právy role `massage_runtime`), nastaví heslo majitelky a auditní trigger (`scripts/lib/test-db.mjs`). Smazat jde jen databáze přesně tohoto jména, ne jiná s příponou `_test`. Hesla rolí a majitelky jsou pro každý běh nová. Uvnitř jednoho běhu databázi sdílí všechny testy, proto platí úklid a vlastní data z bodu výš. Prodloužení běhu: asi 0,3 s (2026-12-11).
- Ověřuje se jen to, co test sám připravil a co plyne z kritéria. Čísla, která závisí na dalších datech (počet řádků v přehledu), se ověřují vůči vlastním datům testu, ne jako pevná hodnota.
- Data a termíny se počítají relativně k dnešku v pásmu Europe/Prague. Opakované testovací hodnoty patří do `data/`, ne natvrdo do testů.
- Klientské scénáře posílají vlastní adresu v hlavičce `x-forwarded-for`, aby je nezastavil limit 10 rezervací za hodinu; limit sám testuje samostatný test.

## 8. Čas, ALTCHA a čekání

- **Čas:** testy závislé na přesné minutě (uzávěrka 17:59/18:00, neděle, přechod času) nastaví hodiny serveru fixturou `serverClock`. Testy, kterým stačí „nějaké teď“, použijí data relativní ke skutečnému času. Databázový čas (15 minut, 12 hodin, vypršená relace) se řeší posunem uložených časů. Podrobnosti: `docs/decisions.md`, Řízení času aplikace.
- **ALTCHA:** běžná rezervace nechá řešit skutečný widget v prohlížeči. Souběh a samotná ochrana si řešení spočítají v testu (`docs/decisions.md`, ALTCHA v testech).
- **Čekání (spec N-6/AK1):** test čeká na konečný výsledek odeslání (potvrzení nebo hlášku), nikdy na pevný čas. Limit čekání vychází z naměřené doby ověření ALTCHA a odpovědi serveru; číslo se zapíše do `docs/decisions.md` při prvním testu odeslání (fáze 3) a nastavuje se jen v `playwright.config.ts`, ne v testu. Při pádu se ukládá záznam průběhu (trace).

## 9. Stabilita a důkaz, že test něco ověřuje

- `retries: 0`. Stabilitu dokazují tři běhy po sobě (`npm test -- --tag <tag>` třikrát), ne opakování po selhání.
- Žádné pevné čekání (`waitForTimeout`), žádné `skip`, `only`, `fixme`, `fail`, `expect.soft`, `catch` ani změna timeoutu nebo `retries` v testu. Hlídá to lint brány (`npm run gate`, úplný seznam v `scripts/lib/lint-tests.mjs`). Brána navíc kontroluje typy (`tsc --noEmit` nad `tsconfig.json`, který kryje `tests/`, `pages/`, `support/` a `data/`); vlastní `tsconfig` nebo `jsconfig` uvnitř testového kódu brána odmítne.
- Každý test končí ověřením výsledku, ne jen průchodem kroky.
- Každý nový test se musí vidět spadnout: mutant v `mutants/<id>.json` a `npm run mutate` (test spadne na očekávaném řádku, po vrácení aplikace zase projde). Důkaz platí pro konkrétní podobu testu; po změně testu se opakuje.

## 10. Když test padá

Rozhoduje příčina, ne snaha o zelenou:

- **Prostředí** (`BLOKOVÁNO` ze spouštěcího skriptu, stránka hlásí chybu serveru a výstup `[WebServer]` ukazuje příčinu mimo aplikaci): nic neopravovat v testu, napsat `BLOKOVÁNO: důvod`.
- **Test** (lokátor nesedí, test ověřuje dřív, než aplikace dokončí akci): opravit page object nebo čekání na stav, pak znovu 3 běhy.
- **Aplikace** (chová se jinak, než říká kritérium): test se nemění. Chyba se popíše s důkazem (krok, očekávání podle AK, skutečnost, trace) a kategorii potvrdí Tomáš. Test se známou chybou smí v `check:done` i v bráně padat, jen když ve všech třech bězích skončil stavem `failed` na řádku, který u něj uvádí report v `docs/bugs/` (pole `Pád:`), a Tomáš report schválil přesně v této podobě a pro tuto verzi souboru testu; `check:done` u takového testu nežádá mutanta, dokud chyba trvá; obojí posuzuje stejná funkce (`runVerdicts` v `scripts/lib/batch.mjs`). Nestabilní test známá chyba neomlouvá.

Rozhodovací postup krok za krokem: skill `playwright-test-writer`.
