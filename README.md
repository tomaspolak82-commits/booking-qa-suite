# booking-qa-suite

Automatizované testy rezervačního systému [massage-booking](https://github.com/tomaspolak82-commits/massage-booking) (Playwright + TypeScript), které navrhují, píšou a kontrolují AI agenti v Claude Code podle pevných pravidel, hooků a skriptů. Člověk řídí, schvaluje požadavky a ověřuje výsledky.

Stav: zakládá se (2026-12-10). Struktura, agenti, skilly a hooky přibudou podle plánu.

## Kdy které testy běží

Testy jsou rozdělené podle rizika do tří vrstev:

| Vrstva | Co obsahuje | Kdy běží |
|---|---|---|
| Rychlá kontrola (`@smoke`) | asi 20 testů: aplikace se spustí a hlavní cesta funguje | při každé změně testů |
| Jádro (`@core`) | asi 100 až 150 testů na hlavní rizika: zdvojená rezervace, správný čas a přechod času, únik cizích dat, přístup do správy bez přihlášení, průchod objednávky | v běžném provozu: při změně testů a v každém kole mutačního testu |
| Celá sada | všech 864 testů | jednou měsíčně a vždy kompletně při jakémkoli zásahu do aplikace |

Aplikace pod testem se nemění, slouží jen k testování. Celá sada je proto pojistka pro případ, že se do aplikace zasáhne; běžný provoz hlídá jádro. V reálném projektu, kde se aplikace mění denně, by celá sada běžela při každém sloučení do `main` nebo každou noc a část kontrol by se přesunula do rychlejších testů nižší vrstvy (unit, API).

## Repozitář

- Lokálně: `C:\git\projects\booking-qa-suite`
- GitHub: zatím jen lokálně
- Zdrojový kód testované aplikace se klonuje do `app_src/` (jen pro čtení, mimo Git).
