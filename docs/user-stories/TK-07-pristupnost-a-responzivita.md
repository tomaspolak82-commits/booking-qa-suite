# TK-07: Přístupnost a responzivita

## Kontext

Web používají hlavně senioři a lidé, kteří o ně pečují, často na telefonu. Kritérium ověřuje, že stránky klienta i správy fungují na úzkém displeji (360 px) i na počítači (1280 px), splňují přístupnost WCAG úrovně AA (kontrast, klávesnice, popisky polí, informace nejen barvou) a že úvodní stránka má požadovanou podobu s fotkami z vlastní aplikace. Část kontrol dělá automatický nástroj nebo výpočet z hodnot vzhledu, část musí posoudit člověk.

## Navázáno na

US-01, US-05, US-07, US-09, US-15, US-18

## Akceptační kritéria

- **AK1:** Když se otevře kterákoli stránka klienta nebo správy na šířce 360 px, pak stránka nemá vodorovný posuvník; široký obsah (výpis auditu) se posouvá jen uvnitř vlastního rámečku. *(zdroj: N-1, N-1/AK1)* *(vrstva: E2E)*
- **AK2:** Když se na šířce 360 px změří ovládací prvky stránek, pak každý má cíl dotyku aspoň 24 × 24 px a tlačítka a volby klienta jsou vysoká aspoň 44 px. *(zdroj: N-1/AK1)* *(vrstva: E2E)*
- **AK3:** Když klient projde celou rezervaci (výběr služby, místa, dne a času, vyplnění formuláře, odeslání) na šířce 360 px a potom na šířce 1280 px, pak se rezervace na obou šířkách dokončí a ukáže se potvrzení. *(zdroj: N-1/AK2)* *(vrstva: E2E)*
- **AK4:** Když majitelka na šířce 360 px a potom na šířce 1280 px potvrdí čekající rezervaci tlačítkem v liště čekajících, pak rezervace z lišty zmizí a v přehledu je potvrzená. *(zdroj: N-1/AK2)* *(vrstva: E2E)*
- **AK5:** Když majitelka na šířce 360 px a potom na šířce 1280 px otevře detail rezervace a upraví v něm telefon klienta a uloží, pak detail ukazuje novou hodnotu. *(zdroj: N-1/AK2)* *(vrstva: E2E)*
- **AK6:** Když majitelka na šířce 360 px a potom na šířce 1280 px vyplní a uloží ruční zápis rezervace, pak se rezervace objeví v přehledu jako potvrzená. *(zdroj: N-1/AK2)* *(vrstva: E2E)*
- **AK7:** Když majitelka na šířce 360 px a potom na šířce 1280 px upraví na kartě klienta jeho údaj (např. telefon) a uloží, pak karta ukazuje novou hodnotu. *(zdroj: N-1/AK2)* *(vrstva: E2E)*
- **AK8:** Když se spustí automatická kontrola axe-core (pravidla WCAG 2.0, 2.1 a 2.2, úroveň A a AA) na každé stránce klienta i správy, pak nenajde žádné porušení. *(zdroj: N-2, N-2/AK1)* *(vrstva: E2E)*
- **AK9:** Když se stejná kontrola spustí na stránce klienta i správy ve stavu s chybovou hláškou (např. odeslání s prázdným jménem), pak také nenajde žádné porušení. *(zdroj: N-2/AK1)* *(vrstva: E2E)*
- **AK10:** Když se z hodnot vzhledu spočítá kontrast, pak běžný text má proti svému pozadí aspoň 4,5 : 1, velký text a hranice polí aspoň 3 : 1 a barva fokusu aspoň 3 : 1 proti pozadí. *(zdroj: N-2/AK2)* *(vrstva: kód)*
- **AK11:** Když klient použije jen klávesnici (Tab, Shift+Tab, Enter, mezerník, šipky), pak dokončí celou rezervaci a každý ovládací prvek má při fokusu viditelný obrys. *(zdroj: N-2/AK3)* *(vrstva: E2E)*
- **AK12:** Když se změří základní písmo, pak je aspoň 18 px a stránka nepoužívá stahované písmo (jen písmo zařízení). *(zdroj: N-2/AK4)* *(vrstva: E2E, kód)*
- **AK13:** Když se text na stránce zvětší na 200 %, pak se žádný text neztratí a nic se nepřekryje, na stránkách klienta i správy. *(zdroj: N-2/AK4)* *(vrstva: E2E, ruční)*
- **AK14:** Když se projdou stavy rezervace, chybové hlášky a vybrané volby (místo, čas), pak se každý z nich pozná i bez barvy (vždy je i text nebo tvar, např. slovo „čeká na potvrzení“). *(zdroj: N-2/AK5)* *(vrstva: E2E, ruční)*
- **AK15:** Když se projdou všechna pole formulářů klienta a správy, pak má každé pole viditelný popisek spojený s polem a chybové hlášky říkají česky, co opravit. *(zdroj: N-2)* *(vrstva: E2E, ruční)*
- **AK16:** Když se spočítá kontrast nadpisu a podtitulu v pásu úvodní stránky (bílý text na tmavém ztmavení fotky) proti čistě bílé barvě (#FFFFFF) pod ztmavením, tedy i nad bílým bodem fotky, pak je aspoň 4,5 : 1. *(zdroj: N-5/AK1)* *(vrstva: kód)*
- **AK17:** Když se zkontrolují fotky na úvodní stránce, pak fotka pásu má prázdný `alt` (ozdoba) a fotka služby má neprázdný popis. *(zdroj: N-5/AK1)* *(vrstva: E2E)*
- **AK18:** Když se na šířce 1280 px otevře úvodní stránka, pak je nahoře pás s fotkou, nadpisem a podtitulem, služba vlevo a formulář vpravo; sekce „Proč si vybrat právě nás“ na stránce není. *(zdroj: N-5)* *(vrstva: E2E)*
- **AK19:** Když se zaznamenají síťové požadavky při načtení úvodní stránky, pak se všechny fotky načtou z adresy aplikace, žádná z cizího serveru. *(zdroj: N-5/AK2)* *(vrstva: E2E)*
- **AK20:** Když se zkontroluje dokument s rozhodnutími projektu (`decisions.md`), pak u každé fotky použité v aplikaci obsahuje zdroj a licenci. *(zdroj: N-5/AK2)* *(vrstva: ruční)*

## Mimo rozsah

- Obsah a funkce samotných stránek (rezervace, správa, kartotéka, audit): US-01 až US-18.
- Vzhled bez typického AI stylu (výtvarný vkus) a kontrola vlastního tématu (N-3/AK1): TK-08.
- Stabilita testů, které odesílají formulář (N-6): mimo sadu, týká se samotných testů.

## Otázky pro zadavatele

Žádné.
