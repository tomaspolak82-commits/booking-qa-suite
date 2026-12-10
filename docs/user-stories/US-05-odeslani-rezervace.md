# US-05: Odeslání rezervace s kontaktními údaji

Jako klient chci vyplnit jméno, telefon a případně adresu a poznámku a rezervaci odeslat, abych si masáž objednal bez registrace.

## Kontext

Po výběru termínu klient vyplní formulář: jméno a telefon vždy, adresu jen u masáže u něj doma, poznámku nepovinně (třeba „budou dvě osoby“). Ověření, že formulář neposílá robot, proběhne samo a klient nic neřeší. Když se rezervace neuloží, formulář zůstane vyplněný a klient uvidí srozumitelnou hlášku s telefonem majitelky. Dvojklik ani opakované odeslání po výpadku nevytvoří dvě rezervace.

## Akceptační kritéria

- **AK1:** Když klient zvolí místo „U vás doma“, pak formulář obsahuje jméno, telefon, adresu a poznámku. *(zdroj: F-4, F-4/AK1)*
- **AK2:** Když klient zvolí místo „U nás“, pak se adresa ve formuláři nezobrazí a aplikace ji neuloží, ani když přijde v odeslaných datech. *(zdroj: F-4/AK1)*
- **AK3:** Když se rezervace neuloží, pak formulář ukáže hlášku a hodnoty, které klient odeslal (jméno, telefon, adresa, poznámka), ne prázdná pole. *(zdroj: F-4/AK2)*
- **AK4:** Když klient otevře formulář, pak se ověření ALTCHA vyřeší samo bez kliknutí na hádanku a během výpočtu formulář ukazuje „Ověřujeme…“. *(zdroj: F-5, F-5/AK1)*
- **AK5:** Když klient zadá telefon `777123456`, `777 123 456`, `+420777123456` nebo `+420 777 123 456`, pak projde. *(zdroj: R-08, R-08/AK1)*
- **AK6:** Když klient zadá telefon s 8 číslicemi, s 10 číslicemi, s předvolbou `00420`, s předvolbou `+421`, s první číslicí 0 nebo s písmeny, pak neprojde. *(zdroj: R-08/AK1)*
- **AK7:** Když klient zadá neplatný telefon, pak hláška obsahuje kontaktní telefon majitelky. *(zdroj: R-08, R-08/AK1)*
- **AK8:** Když klient zvolí místo „U vás doma“ a adresu nechá prázdnou, napíše jen mezery nebo zadá méně než 5 znaků, pak odeslání neprojde. *(zdroj: R-09, R-09/AK1)*
- **AK9:** Když klient u místa „U vás doma“ zadá adresu o 4 znacích, pak odeslání neprojde; adresa o 5 znacích projde. *(zdroj: R-09/AK1)*
- **AK10:** Když klient u místa „U vás doma“ zadá adresu o 200 znacích, pak projde; o 201 znacích neprojde. *(zdroj: R-09/AK1)*
- **AK11:** Když klient zvolí místo „U nás“, pak se adresa nevyžaduje a prázdná adresa odeslání nebrání. *(zdroj: R-09, R-09/AK1)*
- **AK12:** Když klient vyplní jméno o 1 až 100 znacích, pak projde; prázdné jméno a jméno o 101 znacích neprojde. *(zdroj: R-09/AK1)*
- **AK13:** Když klient nechá poznámku prázdnou nebo ji vyplní do 500 znaků, pak projde; poznámka o 501 znacích neprojde. *(zdroj: R-09/AK1)*
- **AK14:** Když se údaje s délkou mimo povolený rozsah pokusí zapsat mimo aplikaci přímo do úložiště rezervací, pak je odmítne i samo úložiště. *(zdroj: R-09/AK1)*
- **AK15:** Když klient odešle formulář a uložení se potvrdí, pak se klientovi ukáže hláška o přijetí rezervace. *(zdroj: R-11, R-11/AK1)*
- **AK16:** Když se uložení vrátí zpět (výpadek před potvrzením uložení nebo selhání zápisu do auditního záznamu), pak klient uvidí srozumitelnou hlášku s kontaktním telefonem a rezervace není uložena. *(zdroj: R-11/AK1)*
- **AK17:** Když se rezervace úspěšně uloží, pak ji klient nikdy nedostane ohlášenou jako chybu. *(zdroj: R-11/AK1)*
- **AK18:** Když klient po chybě nebo výpadku odešle týž formulář znovu a rezervace mezitím uložena byla, pak se druhá nevytvoří a vrátí se ta uložená, i když je jeho ALTCHA už spotřebovaná nebo prošlá. *(zdroj: R-11/AK2)*
- **AK19:** Když klient udělá dvojklik na odeslání nebo odešle tentýž formulář opakovaně, pak se uloží jediná rezervace. *(zdroj: F-6/AK3)*
- **AK20:** Když klient odešle tentýž formulář znovu poté, co majitelka mezitím službu vypnula nebo upravila, pak se vrátí původně uložená rezervace (s názvem služby z doby vzniku) a nevytvoří se nová. *(zdroj: R-15/AK3)*

## Mimo rozsah

- výběr služby a místa: US-01
- potvrzení na obrazovce po odeslání: US-07
- limit rezervací na telefon: US-06
- ochrana proti robotům na straně serveru (neplatné, prošlé nebo opakované řešení ALTCHA, limit z IP adresy): TK-03
- souběžná odeslání na týž čas: TK-04
- ruční zápis majitelkou se stejnými kontrolami údajů: US-12

## Otázky pro zadavatele

- **Q1:** Kód přijme telefon i s dalšími rozestupy, než jaké specifikace jmenuje, např. `777 123456`, `+420777 123 456`, `+420 777123456` a před a za číslem ořízne mezery (`app_src/src/modules/bookings/contracts.ts:8`). Specifikace uvádí jen čtyři tvary jako platné (R-08/AK1). Návrh: ponechat (každé rozdělení po třech číslicích je pro seniora přirozené) a doplnit do R-08/AK1.
- **Q2:** Jméno a poznámka se před kontrolou ořezávají o mezery na okrajích; jméno z jedněch mezer je tedy neplatné a poznámka z mezer je „bez poznámky“ (`app_src/src/modules/bookings/contracts.ts:19-22`). Specifikace říká „jméno 1–100 znaků“ a o mezerách mlčí. Návrh: ponechat a doplnit do R-09/AK1.
- **Q3:** Při neplatném jménu nebo poznámce klient dostane hlášku „Zkontrolujte prosím vyplněná pole: jméno nejvýš 100 znaků, poznámka nejvýš 500 znaků.“ i tehdy, když je jméno prázdné nebo chyba jinde, např. chybné datum (`app_src/src/texts/cs.ts:430`). Specifikace žádné znění nedává (R-09). Návrh: u prázdného jména upravit hlášku na „vyplňte jméno“.
- **Q4:** Během ověření ALTCHA je tlačítko Odeslat vypnuté a text zní „Ověřujeme, že formulář neposílá robot…“ (`app_src/src/app/booking-form.tsx:118`, `app_src/src/texts/cs.ts:37`); specifikace píše „Ověřujeme…“ a o vypnutém tlačítku mlčí (F-5). Návrh: vypnuté tlačítko ponechat a znění v AK brát jako „začíná Ověřujeme“.
