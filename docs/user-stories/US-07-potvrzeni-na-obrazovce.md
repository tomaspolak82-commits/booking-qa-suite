# US-07: Potvrzení na obrazovce po odeslání

Jako klient chci po odeslání vidět, co jsem objednal a co se bude dít dál, abych věděl, že rezervace dorazila a komu mám zavolat, kdyby se něco měnilo.

## Kontext

Po úspěšném uložení klient vidí shrnutí objednávky a větu, že rezervace čeká na potvrzení a majitelka se ozve telefonem. Rezervace totiž není hotová, dokud ji majitelka nepotvrdí. Klient přes web nic neruší ani nemění; zrušení nebo změnu řeší telefonicky, proto je na obrazovce kontakt.

## Akceptační kritéria

- **AK1:** Když klient odešle platnou rezervaci, pak se uloží ve stavu `čeká na potvrzení`. *(zdroj: F-6, F-6/AK1)*
- **AK2:** Když se rezervace uloží, pak obrazovka potvrzení ukáže shrnutí: službu, den, čas, jméno a telefon klienta. *(zdroj: F-6/AK2)*
- **AK3:** Když se rezervace uloží, pak obrazovka ukáže větu „Rezervace čeká na potvrzení, ozveme se vám telefonicky“. *(zdroj: F-6, F-6/AK2)*
- **AK4:** Když se rezervace uloží, pak obrazovka ukáže kontaktní telefon pro zrušení, tedy telefon z nastavení majitelky. *(zdroj: F-6, F-6/AK2)*
- **AK5:** Když klient zadal telefon jakkoli (například `777123456` nebo `+420777123456`), pak ho obrazovka potvrzení ukáže v uloženém tvaru `777 123 456`. *(zdroj: F-6/AK2)*
- **AK6:** Když klient hledá na úvodní stránce nebo na stránce potvrzení způsob, jak rezervaci zrušit nebo změnit, pak tam žádné takové ovládání není; na potvrzení je jen telefon, na který má zavolat. *(zdroj: R-10)*

## Mimo rozsah

- odeslání formuláře a kontrola údajů: US-05
- opakované nebo dvojité odeslání: US-05
- potvrzení rezervace majitelkou: US-10
- změna kontaktního telefonu v nastavení: US-15
- ochrana operací měnících rezervaci před nepřihlášenými: TK-02

## Otázky pro zadavatele

Žádné.
