# Test casy: Zápis a obsah auditních záznamů

Story: TK-06

## Rozsah

- TK-06/AK1
- TK-06/AK3
- TK-06/AK5
- TK-06/AK6
- TK-06/AK7
- TK-06/AK8
- TK-06/AK9
- TK-06/AK10
- TK-06/AK12

## Odloženo

- TK-06/AK2: pokryté v dávce `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (TC-10-01 a TC-10-02: potvrzení zapíše stav před a po a údaj, že ho provedla majitelka)
- TK-06/AK4: pokryté v dávce `docs/test-cases/US-05-odolnost-odeslani.md` (TC-05-32: při selhání zápisu auditu se rezervace neuloží a klient dostane hlášku s telefonem)
- TK-06/AK11: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md` (TC-12-01: záznam o ručním zápisu se porovnává s přesným tvarem bez jména, telefonu, adresy a poznámky)
- TK-06/AK13: pokryté v dávce `docs/test-cases/US-11-hromadne-zruseni.md` (TC-11-08). Doporučení pro stavbu: u záznamů hledat osobní údaje v celém záznamu jako v TC-11-31, aby šlo i o text uvnitř hodnoty.
- TK-06/AK14: pokryté v dávce `docs/test-cases/US-11-hromadne-smazani.md` (TC-11-31: celý záznam se čte jako text a osobní údaje v něm nejsou)
- TK-06/AK15: pokryté v dávce `docs/test-cases/US-12-uprava-existujici-rezervace.md` (TC-12-30 a TC-12-31: záznam o úpravě jen jmenuje změněná pole, bez hodnot)
- TK-06/AK16: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (práva k tabulce auditu)
- TK-06/AK17: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (migrace starého záznamu)
- TK-06/AK18: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (české texty akcí)
- TK-06/AK19: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (index podle data)
- TK-06/AK20: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (index podle typu)
- TK-06/AK21: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (nejvýš 51 řádků na stránku)
- TK-06/AK22: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (technický log, nastražené hodnoty)
- TK-06/AK23: druhá dávka TK-06, `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` (technický log, neočekávaná chyba)

Čtení auditu majitelkou, stránkování a filtry patří do US-18, smazání rezervace a záznam o něm do US-10, audit klientů a poznámek do US-17.

## Otázky pro zadavatele

Žádné.

## TC-06-61: Klient odešle rezervaci a v auditu přibude právě jeden záznam o jejím vytvoření

- **AK:** TK-06/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Existuje zapnutá služba připravená testem. Den D (první otevřený den od pozítří) je volný. Klient má jedinečné jméno a telefon. Místo je „U nás“.
- **Kroky:**
  1. Test si zapamatuje čas z hodin databáze a poslední záznam v auditu.
  2. Klient otevře úvodní stránku, zvolí místo „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas a vyplní jméno a telefon.
  4. Klient klikne na „Odeslat rezervaci“ a počká na potvrzení.
  5. Test si zapamatuje čas z hodin databáze.
  6. Test se podívá do databáze na rezervaci klienta a na všechny nové záznamy v auditu.
- **Očekávaný výsledek:** V databázi přibyla právě jedna rezervace a právě jeden záznam v auditu o jejím vytvoření. Záznam říká, že rezervaci vytvořil klient, kdy to bylo a co se stalo (nová rezervace čekající na potvrzení, u této služby, v tomto čase, „U nás“). Rezervace i záznam vznikly v jedné transakci, takže se uložilo obojí.
- **Důkaz:** Databáze: jeden nový řádek rezervace čekající na potvrzení; právě jeden nový záznam auditu o vytvoření, který patří této rezervaci a jehož původce je klient; čas vzniku záznamu leží mezi časy z kroků 1 a 5 a je stejný jako čas uložení rezervace; žádný jiný nový záznam v auditu není.

## TC-06-62: Rezervace „U klienta“ zapíše do auditu místo, ale žádný osobní údaj

- **AK:** TK-06/AK8, TK-06/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Existuje zapnutá služba připravená testem. Den D je volný. Klient má jedinečné jméno, telefon, adresu a poznámku.
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Klient otevře úvodní stránku, zvolí místo „U vás doma (přijedeme za vámi)“, službu a den D a klikne na „Zobrazit volné časy“.
  3. Klient vybere první nabízený čas a vyplní jméno, telefon, adresu a poznámku.
  4. Klient klikne na „Odeslat rezervaci“ a počká na potvrzení.
  5. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Přibyl jeden záznam o vytvoření rezervace a obsahuje i místo „u klienta doma“. Jméno, telefon, adresa ani poznámka klienta v záznamu nejsou, ani jako text uvnitř jiné hodnoty.
- **Důkaz:** Databáze: jeden nový záznam o vytvoření rezervace s místem „u klienta doma“; celý záznam přečtený jako text neobsahuje jméno, telefon (s mezerami ani bez nich), adresu ani poznámku klienta.

## TC-06-63: Odeslání na obsazený čas nezapíše do auditu nic

- **AK:** TK-06/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Existuje zapnutá služba připravená testem. Den D je volný. Test si připraví cizí rezervaci (jiné jméno a telefon) u téže služby, zapíše ji ale až potom, co klient vybere čas.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U nás“, službu a den D a klikne na „Zobrazit volné časy“.
  2. Klient vybere první nabízený čas.
  3. Test zapíše cizí rezervaci na stejný den a čas a zapamatuje si poslední záznam v auditu.
  4. Klient vyplní jméno a telefon, klikne na „Odeslat rezervaci“ a počká na výsledek.
  5. Test se podívá do databáze na rezervace a na nové záznamy v auditu.
- **Očekávaný výsledek:** Klient dostane hlášku „Tento čas si mezitím rezervoval někdo jiný. Vyberte prosím jiný čas.“ Jeho rezervace se neuloží a v auditu nepřibyde žádný záznam, ani jiného druhu.
- **Důkaz:** Databáze: žádná rezervace s jménem klienta; po kroku 3 nepřibyl v auditu ani jeden záznam. Pohled klienta: hláška „Tento čas si mezitím rezervoval někdo jiný. Vyberte prosím jiný čas.“

## TC-06-64: Služba s neplatnou cenou se neuloží a do auditu nepřibude nic

- **AK:** TK-06/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba (60 minut, 800 Kč).
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Majitelka otevře správu služeb a u služby změní cenu na 20 001 Kč.
  3. Majitelka klikne na „Uložit změny“.
  4. Test se podívá do databáze na službu a na nové záznamy v auditu.
- **Očekávaný výsledek:** Ukáže se chybová hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“ Služba zůstane beze změny a v auditu nepřibude žádný záznam.
- **Důkaz:** Databáze: cena služby je pořád 800 a ostatní hodnoty jsou původní; od snímku z kroku 1 nepřibyl v auditu ani jeden záznam. Pohled majitelky: hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“

## TC-06-65: Rezervace projde potvrzením, úpravou, zrušením i smazáním a žádný záznam neobsahuje osobní údaje

- **AK:** TK-06/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba připravená testem. Na den D je čekající rezervace R u klienta doma, kterou zapsal test přímo do databáze. R má jedinečné jméno, telefon, adresu a poznámku („staré hodnoty“). Test si vymyslí i jiné jedinečné jméno, telefon, adresu a poznámku („nové hodnoty“). Vytvoření rezervace klientem zkouší TC-06-62.
- **Kroky:**
  1. Majitelka otevře detail rezervace R a klikne na „Potvrdit“.
  2. Majitelka otevře úpravu rezervace, změní jméno, telefon, adresu i poznámku na nové hodnoty a klikne na „Uložit změny“.
  3. Majitelka rezervaci zruší s volbou „Ruším já“.
  4. Majitelka klikne na „Smazat rezervaci“ a potvrdí tlačítkem „Smazat natrvalo“.
  5. Test přečte všechny záznamy v auditu, které patří rezervaci R.
- **Očekávaný výsledek:** Rezervace má v auditu po jednom záznamu o potvrzení, úpravě, zrušení a smazání. Žádný z nich neobsahuje staré ani nové jméno, telefon, adresu nebo poznámku, ani jako text uvnitř jiné hodnoty. U úpravy záznam jen jmenuje, která pole se změnila.
- **Důkaz:** Databáze: čtyři záznamy rezervace R v pořadí potvrzení, úprava, zrušení, smazání; u každého je původcem majitelka. Každý záznam přečtený celý jako text neobsahuje žádnou z osmi hodnot (staré a nové jméno, telefon, adresa a poznámka; telefon s mezerami i bez nich).

## TC-06-66: Přiřazení rezervace ke klientovi při potvrzení i v detailu nezapíše osobní údaje

- **AK:** TK-06/AK12
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. V kartotéce je klient K s jedinečným jménem a telefonem (připravil ho test). Test zapsal dvě rezervace, každou s jedinečným jménem, telefonem, adresou a poznámkou: čekající P a potvrzenou C, která nemá přiřazeného klienta.
- **Kroky:**
  1. Majitelka otevře detail rezervace P, v poli „Klient“ vybere klienta K a klikne na „Potvrdit“.
  2. Majitelka otevře detail rezervace C, v poli „Klient“ vybere klienta K a klikne na „Uložit klienta“.
  3. Majitelka v detailu rezervace C změní pole „Klient“ na „Nový klient“ a klikne na „Uložit klienta“.
  4. Test přečte všechny záznamy v auditu, které patří rezervacím P a C.
- **Očekávaný výsledek:** Potvrzení rezervace P a obě přiřazení rezervace C se zapíšou do auditu. Žádný z těchto záznamů neobsahuje jméno, telefon, adresu ani poznámku rezervace, ani jméno a telefon klienta K, ani jako text uvnitř jiné hodnoty.
- **Důkaz:** Databáze: u rezervace P záznam o potvrzení; u rezervace C dva záznamy o přiřazení klienta (první bez dřívějšího klienta, druhý s dřívějším klientem K). Každý záznam přečtený celý jako text neobsahuje žádnou z deseti hodnot (jméno, telefon, adresa a poznámka rezervace P, totéž u rezervace C, jméno a telefon klienta K; telefon s mezerami i bez nich).

## TC-06-67: Změna názvu a ceny služby zapíše záznam jen s těmito dvěma hodnotami

- **AK:** TK-06/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S s názvem, popisem, délkou 60 minut a cenou 800 Kč.
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Majitelka otevře správu služeb a u služby S změní název na jiný jedinečný a cenu na 1 000 Kč.
  3. Majitelka klikne na „Uložit změny“.
  4. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Změna se uloží. V auditu přibude právě jeden záznam o změně služby S, jejímž původcem je majitelka. Záznam má původní a nový název a původní a novou cenu. Popis, délka ani to, zda se služba nabízí, v něm nejsou, protože se nezměnily.
- **Důkaz:** Databáze: služba S má nový název a cenu 1 000. Jeden nový záznam o změně služby S; „před“ obsahuje jen původní název a cenu 800, „po“ jen nový název a cenu 1 000.

## TC-06-68: Vypnutí a znovu zapnutí služby zapíše dva záznamy

- **AK:** TK-06/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S.
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Majitelka otevře správu služeb a u služby S klikne na „Vypnout“.
  3. Test přečte nové záznamy v auditu.
  4. Majitelka u služby S klikne na „Znovu zapnout“.
  5. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Po vypnutí přibyl jeden záznam o vypnutí služby: před se nabízela, po se nenabízí. Po zapnutí přibyl jeden záznam o znovu zapnutí s opačnou změnou. V žádném z nich nejsou jiné hodnoty služby.
- **Důkaz:** Databáze: po kroku 2 jeden nový záznam o vypnutí služby S s jedinou hodnotou „nabízí se“ (před ano, po ne); po kroku 4 jeden další záznam o zapnutí s jedinou hodnotou „nabízí se“ (před ne, po ano); původce je vždy majitelka.

## TC-06-69: Smazání služby zapíše záznam se stavem před a bez stavu po

- **AK:** TK-06/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S, kterou nikdo nerezervoval.
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Majitelka otevře správu služeb a u služby S klikne na „Smazat“.
  3. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Služba S zmizí a v auditu přibude právě jeden záznam o jejím smazání. Záznam říká, jaká služba to byla (název, popis, délka, cena a zda se nabízela). Stav po smazání je prázdný, protože služba už neexistuje.
- **Důkaz:** Databáze: služba S v tabulce služeb není; jeden nový záznam o smazání služby S, jehož původcem je majitelka; „před“ nese hodnoty služby, „po“ je prázdné.

## TC-06-70: Změna pracovní doby jedné středy zapíše záznam jen pro středu

- **AK:** TK-06/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Středa je otevřená od 9:00 do 17:00 (nastaví test). Ostatní dny zůstávají, jak jsou.
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Majitelka otevře nastavení a u středy v pracovní době změní „Od“ na 10:00 a „Do“ na 18:00.
  3. Majitelka klikne na „Uložit“ u pracovní doby.
  4. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Změna se uloží. V auditu přibude právě jeden záznam o změně pracovní doby a týká se středy. Záznam má původní a nové časy otevření a zavření (9:00 → 10:00, 17:00 → 18:00). Pro ostatních šest dní žádný záznam nevznikne.
- **Důkaz:** Databáze: středa má časy 10:00 a 18:00; jeden nový záznam o změně pracovní doby pro středu, „před“ jen 9:00 a 17:00, „po“ jen 10:00 a 18:00; jiný nový záznam v auditu není.

## TC-06-71: Změna limitu rezervací na telefon z 2 na 3 zapíše záznam jen s limitem

- **AK:** TK-06/AK5, TK-06/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit rezervací na telefon je 2 (nastaví test). Ostatní pravidla jsou výchozí.
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Majitelka otevře nastavení a v pravidlech rezervací změní limit rezervací na jeden telefon z 2 na 3.
  3. Majitelka klikne na „Uložit“ u pravidel rezervací.
  4. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Změna se uloží. V auditu přibude právě jeden záznam o změně pravidel. Obsahuje jen limit před (2) a po (3). Pauzy, začátky, uzávěrka ani nejzazší den dopředu v něm nejsou, protože se nezměnily.
- **Důkaz:** Databáze: limit v pravidlech je 3; jeden nový záznam o změně pravidel, „před“ jen limit 2, „po“ jen limit 3; jiný nový záznam v auditu není.

## TC-06-72: Změna kontaktního telefonu zapíše záznam s původním a novým telefonem

- **AK:** TK-06/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Kontaktní telefon pro klienty je telefon X (nastaví test).
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu.
  2. Majitelka otevře nastavení a v kontaktu pro klienty změní telefon na jiný telefon Y.
  3. Majitelka klikne na „Uložit“ u kontaktu.
  4. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Změna se uloží. V auditu přibude právě jeden záznam o změně kontaktu s původním telefonem X a novým telefonem Y.
- **Důkaz:** Databáze: kontaktní telefon je Y; jeden nový záznam o změně kontaktu, „před“ jen X, „po“ jen Y; původce je majitelka.

## TC-06-73: Uložení služby i nastavení beze změny nezapíše do auditu nic

- **AK:** TK-06/AK6
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S. Nastavení (pracovní doba, pravidla, kontakt) je nějaké platné; test ho nemění.
- **Kroky:**
  1. Test si zapamatuje poslední záznam v auditu a hodnoty služby S a nastavení.
  2. Majitelka otevře správu služeb a u služby S klikne na „Uložit změny“, aniž by cokoli změnila.
  3. Test přečte nové záznamy v auditu.
  4. Majitelka otevře nastavení a klikne na „Uložit“ u pracovní doby, aniž by cokoli změnila.
  5. Test přečte nové záznamy v auditu.
  6. Majitelka klikne na „Uložit“ u pravidel rezervací, aniž by cokoli změnila.
  7. Test přečte nové záznamy v auditu.
  8. Majitelka klikne na „Uložit“ u kontaktu, aniž by cokoli změnila.
  9. Test přečte nové záznamy v auditu.
- **Očekávaný výsledek:** Po každém uložení se ukáže „Uloženo.“ a hodnoty zůstanou stejné. V auditu nepřibude žádný záznam, ani po jednom z čtyř uložení.
- **Důkaz:** Databáze: po každém z kroků 3, 5, 7 a 9 nepřibyl v auditu od kroku 1 ani jeden záznam; hodnoty služby S a nastavení jsou stejné jako v kroku 1. Pohled majitelky: po každém uložení „Uloženo.“.

## TC-06-74: Když selže zápis auditu, změna služby se neuloží

- **AK:** TK-06/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S (60 minut, 800 Kč). Test připraví, že zápis auditu o změně služby S selže.
- **Kroky:**
  1. Test připraví selhání zápisu auditu pro službu S a zapíše si hodnoty služby a poslední záznam v auditu.
  2. Majitelka u služby S změní cenu na 1 000 Kč a klikne na „Uložit změny“.
  3. Test přečte službu S a nové záznamy v auditu.
  4. Test selhání odstraní.
  5. Majitelka na téže stránce znovu klikne na „Uložit změny“.
  6. Test přečte službu S a nové záznamy v auditu.
- **Očekávaný výsledek:** Po kroku 2 se ukáže chyba. Služba má v databázi pořád původní cenu 800 a v auditu nic nepřibylo. Po odstranění příčiny se tatáž změna uloží a vznikne jeden záznam, takže selhání nic nezablokovalo.
- **Důkaz:** Databáze: po kroku 3 jsou všechny hodnoty služby S původní a nový záznam v auditu není; po kroku 6 je cena 1 000 a je tam jeden nový záznam o změně služby S. Pohled majitelky: po kroku 2 hláška o chybě, bez „Uloženo.“.

## TC-06-75: Když selže zápis auditu, nezmění se pravidla, kontakt ani pracovní doba

- **AK:** TK-06/AK7
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit rezervací na telefon je 2, kontaktní telefon je X a středa je otevřená od 9:00 do 17:00 (nastaví test). Test připraví, že zápis auditu o změně pravidel, kontaktu i středy selže.
- **Kroky:**
  1. Test připraví tři selhání zápisu auditu a zapíše si hodnoty nastavení a poslední záznam v auditu.
  2. Majitelka otevře nastavení, změní limit rezervací na telefon na 3 a klikne na „Uložit“ u pravidel rezervací.
  3. Majitelka změní kontaktní telefon na jiný a klikne na „Uložit“ u kontaktu.
  4. Majitelka u středy změní „Od“ na 10:00 a „Do“ na 18:00 a klikne na „Uložit“ u pracovní doby.
  5. Test přečte nastavení a nové záznamy v auditu.
- **Očekávaný výsledek:** Po každém uložení se ukáže chyba. Limit zůstane 2, kontakt X a středa 9:00 až 17:00. V auditu nic nepřibude.
- **Důkaz:** Databáze: limit v pravidlech, kontaktní telefon i časy středy jsou stejné jako v kroku 1; nový záznam v auditu není. Pohled majitelky: po každém uložení hláška o chybě, bez „Uloženo.“.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují. Čísla test casů jsou od 61, protože TC-06-01 až 40 patří US-06 (TK nemá vlastní předponu).

### Společné

- **Místa v kódu.** Zápis auditu: `app_src/src/modules/audit/api.ts` (`recordAudit` zapíše celý záznam, `recordChange` jen změněné hodnoty a při žádné změně nic; rozdíl počítá `domain/changes.ts`). Rezervace: `app_src/src/modules/bookings/api.ts` (vytvoření klientem 203-210, úprava 380-403, potvrzení 659-665, zrušení 717-723, smazání 754-760, přiřazení klienta 905-911). Služby: `modules/services/api.ts:51-120` (hodnoty `auditValues`: `name`, `description`, `durationMinutes`, `priceCzk`, `active`). Nastavení: `modules/settings/api.ts:140-203`. Tvary záznamů jsou z kódu (štítek `kód`): AK říká jen „stav před a po“, „jen změněné hodnoty“, „kdo, kdy, co“.
- **Čtení auditu.** `TestAudit` (`support/audit.ts`) umí jen počítat `booking.created`. Builder doplní čtení řádků (`id`, `occurred_at`, `action`, `actor`, `entity_id`, `before`, `after`) od „snímku“: nejvyšší `id` těsně před akcí. Po akci se čtou jen řádky s vyšším `id`. Sada běží po jednom testu (`workers: 1`), takže cizí řádek mezi snímkem a čtením nepřibude. `before` a `after` jsou JSON, porovnávají se celé objekty. „Nepřibyl žádný záznam“ znamená žádný řádek s vyšším `id`, ne jen žádný s danou akcí.
- **Hledání osobních údajů.** Celý řádek auditu se čte jako text (např. `to_jsonb(audit_log)::text`) a hledá se v něm každá hodnota bez ohledu na velikost písmen: jméno, telefon v uloženém tvaru `NNN NNN NNN` i jen číslice, adresa, poznámka. Hodnoty jsou jedinečné a ASCII s různými předponami (např. `QA Osobni Jmeno <id>`, `QA Osobni Adresa <id>`), aby žádná nebyla částí druhé ani názvu služby nebo akce. Než test hledá, ověří, že hledaná hodnota je v databázi v rezervaci opravdu uložená (jinak by nic neprokázal).
- **Úklid.** Audit se po testech neuklízí (aplikační role ho mazat nemůže). Vlastník databáze smaže po testu jen řádky s `id` vyšším než snímek, i při pádu. Karty klientů vzniklé potvrzením nebo přiřazením (`clients`, podle jedinečného telefonu) a jejich záznamy `client.created` se mažou až po rezervacích, na které odkazují. Služby a rezervace uklízí fixtury (`testServices`, `testBookings`: rezervace dřív než služby). Pravidla, pracovní dobu a kontakt vrací `testSettings` a `testContact`.
- **Selhání zápisu auditu.** Mechanismus je v `docs/decisions.md` (Vyvolání chyby zápisu auditu). `TestAuditFailure.arm` umí zatím jen začátek jména klienta; spouštěč v databázi umí i `entity_id` (`scripts/lib/test-db.mjs:139-163`), builder doplní variantu podle `entity_id` a podle akce. `entity_id` je id služby (`service.updated`), `booking_rules` (`rules.updated`), `contact` (`contact.updated`) a číslo dne v týdnu 1 až 7 (`schedule.updated`, středa je `3`). Zásah pravidla se dokládá nezávisle jako v TC-10-13: test v transakci, kterou vždy vrátí zpět, vloží do auditu záznam s danou akcí a `entity_id` a čeká chybu spouštěče „qa: forced audit_log failure“. Když chyba nepřijde, je výsledek `BLOKOVÁNO: pravidlo selhání auditu nezabralo`. Po potvrzeném zásahu je jakákoli změna proti stavu „před“ pád testu, ne `BLOKOVÁNO`. Pravidlo se maže i při pádu.
- **Majitelka, klient, čas.** Přihlášení majitelky a fixtura `testOwner` podle `docs/test-cases/US-08-prihlaseni-majitelky.md`. Klient je druhý kontext prohlížeče s vlastní hlavičkou `x-forwarded-for` (fixtura `extraHTTPHeaders`) a skutečným widgetem ALTCHA. Hodiny serveru se nenastavují (den D je první otevřený den od pozítří, čas nehraje roli). Před odesláním registrovat jméno klienta k úklidu (`newClient`, `testBookings.track`). Před zápisem ověřit, že den D nemá cizí nezrušené rezervace a blokace (`requireEmptyDays`).
- **Texty z `data/`.** Zdroj `app_src/src/texts/cs.ts`, štítek `kód` (specifikace znění nepředepisuje): „Uloženo.“ (`texts.services.saved`, prvek s rolí `status`), chyba kontroly hodnot `INVALID_INPUT` (`adminErrors`, řádek 378), obecná chyba majitelky `UNEXPECTED` (řádek 387), obsazený čas pro klienta `SLOT_TAKEN` (řádek 440). Chyby majitelky jsou prvek s rolí `alert`.
- **Lokátory majitelky.** Služby: oblast každé služby je `data-testid="managed-service"` s `aria-label` rovným názvu, přístupný název tlačítek „Vypnout“, „Znovu zapnout“ a „Smazat“ nese název služby („Vypnout: <název>“), „Uložit změny“ ho nemá, proto vždy zúžit na oblast služby (viz `docs/test-cases/US-14-sprava-sluzeb.md`). Nastavení: tři formuláře `/sprava/nastaveni` s nadpisy „Pracovní doba“, „Pravidla rezervací“ a „Kontakt pro klienty“ a stejným tlačítkem „Uložit“; zúžit podle formuláře. Den v pracovní době je skupina `fieldset` s legendou „Středa“ a polí „Od“ a „Do“ (`schedule-form.tsx`). Čísla se píší bez mezer (`1000`).
- **Každé odeslání dokládá databáze**, ne jen hláška. Před každým kliknutím na odeslání test zachytí odpověď serverové akce (vzor `submitAndWaitForReply` v `pages/booking-page.ts`) a hlášku i databázi čte až po ní, ne na čas. Platí hlavně tam, kde se tentýž formulář odesílá podruhé (TC-06-66 krok 3, TC-06-74 krok 5): formuláře používají `useActionState`, takže hláška z minulého odeslání ve stránce zůstává.

### TC-06-61

- Místo „U nás“ je v databázi `studio` a rezervace `pending`. Záznam: `action = 'booking.created'`, `actor = 'client'`, `entity_id` = `id` rezervace, `before` null, `after` `{status:'pending', serviceId, startsAt (ISO), location:'studio'}` (kód: `api.ts:203-210`). AK říká jen „kdo, kdy, co“, přesné klíče jsou z kódu.
- „Stejná transakce“: sloupce `bookings.created_at` a `audit_log.occurred_at` mají výchozí hodnotu `now()`, tedy začátek transakce (dokumentace PostgreSQL, jak už uvádí US-10, Společné zásady). Pokud aplikace zapíše rezervaci a záznam v jedné transakci, jsou časy stejné. Builder ověří, že vkládání `created_at` nenastavuje samo (`bookings/db/repository.ts:125-145`). `created_at` číst přes nového pomocníka `TestBookings`.
- Čas „mezi kroky 1 a 5“: čas z hodin databáze (`select now()`), ne z hodin počítače nebo serveru (`serverClock` se nenastavuje).
- Úklid: rezervace podle jména, řádek `audit_log` podle `entity_id`, řádek `booking_submissions` podle adresy testu a spotřebovaná výzva ALTCHA (vzor TK-04, Společné zásady, bod Úklid).

### TC-06-62

- Místo „U vás doma (přijedeme za vámi)“ je v databázi `client_home`, adresa 5 až 200 znaků. Záznam: `after.location = 'client_home'` (kód). Hledání osobních údajů podle Společných zásad (čtyři hodnoty: jméno, telefon, adresa, poznámka).
- Zkouší i AK10 pro vytvoření klientem; ostatní akce jsou v TC-06-65.

### TC-06-63

- Postup jako TC-05-12 (`docs/test-cases/US-05-formular-a-kontroly.md`): cizí rezervace přes `insertForeign` až po výběru času, bez hodin serveru. Kód chyby `SLOT_TAKEN` (`app_src/src/modules/bookings/domain/availability.ts:113-133`, text klientovi `cs.ts:440`, štítek `kód`: AK říká jen „neuloží se“).
- Důkaz „nic nepřibylo“: žádný řádek `audit_log` s `id` vyšším než snímek z kroku 3 (ne jen `booking.created`). Zápis cizí rezervace přímo do tabulky audit nevytváří.
- Úklid cizí rezervace i rezervace klienta (kdyby vznikla) podle jmen.

### TC-06-64

- Cena `20001` se píše bez mezery. Server ji odmítne mimo rozsah 0 až 20 000 (`modules/services/contracts.ts`, viz TC-14-06) kódem `INVALID_INPUT` a nic nezapíše (`services/api.ts:55`). Test ověří odpověď, ne jen hlášku: čeká prvek `alert` s textem `INVALID_INPUT` z `data/`.
- „Žádný záznam“ znamená žádný řádek s `id` vyšším než snímek.

### TC-06-65

- Rezervace R se zapíše přímo (`insertOccupying`, `pending`, `client_home`, adresa a poznámka vyplněné), jedinečné jméno z `uniqueName`, telefon z `uniquePhone()`. Potvrzení: výběr klienta je předvyplněný na „Nový klient“, protože v kartotéce není karta se stejným jménem ani telefonem (`client-select.tsx:30`); potvrzení vytvoří kartu klienta (úklid podle Společných zásad). Tlačítko „Potvrdit: <jméno>“ (název z `aria-label`). Po úpravě jména se mění texty s jménem, proto po kroku 2 hledat prvky podle nového jména.
- Zrušení: formulář „Zrušit rezervaci“, volba „Ruším já“. Smazání má dva kroky (první „Smazat rezervaci“ nic nesmaže a ukáže „Smazat natrvalo“), postup v `docs/test-cases/US-10-smazani-rezervace.md`. Každé odeslání čte test z vlastní odpovědi (HTTP 200, bez `"status":"error"`).
- Čtyři záznamy se čtou podle `entity_id` = `id` R v pořadí `id`. Očekávané akce: `booking.confirmed`, `booking.updated`, `booking.cancelled`, `booking.deleted`, vždy `actor = 'owner'`. Přesné tvary (`after` potvrzení má i `clientId`, úprava `changedPersonal`) ověřují US-10 a US-12; tady se ověřuje počet, pořadí a nepřítomnost osmi hodnot. Záznam `booking.deleted` zůstane i po smazání rezervace, proto se hledá podle `entity_id`, ne spojením s tabulkou rezervací.
- Databáze nepustí do záznamu rezervace klíče se jménem, telefonem, adresou ani poznámkou (migrace 0014 a 0016, `modules/audit/db/schema.ts:59-66`), ale text uvnitř hodnoty povoleného klíče (např. `serviceName`) pustí. Proto se hledá v celém textu záznamu, ne jen podle názvů klíčů.

### TC-06-66

- Sada zatím nemá pomocníka pro zápis karty klienta (tabulka `clients`: `name`, `phone`, `address`; zápis přímo nevytváří záznam auditu). Builder ho doplní do `support/clients.ts` a úklid karet (po rezervacích, na které odkazují) přidá k úklidu.
- Pole „Klient“ je `select`, jehož volby mají text v atributu `label` (`<jméno> · <telefon>`, `client-select.tsx:26`), ne v obsahu: vybírat přes `selectOption({ label })`. Jméno P a C se liší od jména K, takže se karta K nabízí v části „Ostatní klienti“ a P nemá navrženou kartu. Tlačítko „Uložit klienta“ je v detailu potvrzené rezervace (`texts.admin.client.save`).
- Očekávané záznamy podle kódu (štítek `kód`): P `booking.confirmed` s `after.clientId` = id karty K; C první `booking.client_assigned` s `before` null a `after.clientId` = id K, druhý s `before.clientId` = id K a `after.clientId` = id nové karty (`api.ts:905-911`). Nová karta vznikne z údajů rezervace C (`api.ts:896`); její záznam `client.created` patří US-17, tady se čtou jen záznamy rezervací P a C.
- Hledání osmi a dvou hodnot podle Společných zásad (jméno, telefon, adresa, poznámka P a C; jméno a telefon K).

### TC-06-67

- Záznam: `action = 'service.updated'`, `entity_id` = `id` služby, `before` `{name, priceCzk:'800'}`, `after` `{name, priceCzk:'1000'}` bez dalších klíčů (kód: `services/api.ts:77`, `changedValues`). AK říká „jen se změněnými hodnotami“; názvy klíčů jsou z kódu. Přejmenování služby mění `aria-label` její oblasti, takže po uložení hledat oblast podle nového názvu (viz US-14).
- Jedinečný nový název z `uniqueName`, bez mezer na krajích.

### TC-06-68

- Záznamy `service.deactivated` (`before {active:'true'}`, `after {active:'false'}`) a `service.activated` (obráceně), `entity_id` = `id` služby (`services/api.ts:93-99`, kód). Úspěch vypnutí a zapnutí se pozná podle popisku „Nabízí se klientům“ / „Vypnutá, klientům se nenabízí“ (`cs.ts:246-247`), ne podle hlášky; čekat na změnu popisku.

### TC-06-69

- Záznam: `action = 'service.deleted'`, `before` s pěti hodnotami `name`, `description`, `durationMinutes`, `priceCzk`, `active`, `after` null (kód: `services/api.ts:117`). AK nepředepisuje tvar smazání; „stav po“ je u smazání prázdný z povahy věci. Hodnoty se porovnají s tím, co si test přečetl ze služby před smazáním.
- Služba bez rezervací, zapnutá. Řádek `audit_log` zůstane i po smazání služby (služba nemá cizí klíč z auditu), úklid podle snímku.

### TC-06-70

- Středu nastaví test pomocníkem `testSettings.setWeekday` (potřebuje ISO datum nějaké středy, vypočtené relativně k dnešku; pomocník den po testu vrátí). Číslo dne v týdnu pro `entity_id` je 3 (pondělí = 1). Záznam: `action = 'schedule.updated'`, `entity_id = '3'`, `before {opensAt:'09:00', closesAt:'17:00'}`, `after {opensAt:'10:00', closesAt:'18:00'}` (kód: `settings/api.ts:140-160`; ostatních šest dnů `recordChange` nezapíše, protože se nezměnily). Časy se píší jako `10:00`, pole mají `maxLength=5`.
- Když se po „Uložit“ ukáže upozornění na rezervace mimo novou pracovní dobu (v databázi jsou cizí nezrušené rezervace ve středu mimo 10:00–18:00), je výsledek `BLOKOVÁNO: v databázi jsou cizí rezervace ve středu`, ne pád.

### TC-06-71

- Limit 2 test zapíše přímo: tabulka `booking_rules`, sloupec `max_bookings_per_phone` (migrace 0011). Pomocník `testSettings.useRules` ho zatím nezná (`RuleValues` ho nemá), builder ho doplní tak, aby se původní hodnota vrátila (viz `docs/test-cases/US-06-limit-na-telefon.md`, Pro buildera). Ostatní pravidla přes `useRules()` výchozí.
- Záznam: `action = 'rules.updated'`, `entity_id = 'booking_rules'`, `before {maxBookingsPerPhone:'2'}`, `after {maxBookingsPerPhone:'3'}` (kód: `settings/api.ts:178-184`; formulář posílá všech šest hodnot, `recordChange` nechá jen změněné). Číselná pole jsou textová, píše se `3`; pole „Nejvýš budoucích rezervací přes web na jeden telefon (1–10)“.

### TC-06-72

- Telefony X a Y z `data/` ve tvaru, který kontakt přijme (např. `+420 602 111 222` a `+420 602 333 444`; formát podle `ContactInput`, builder ověří při prvním uložení). Nastavení X a návrat původní hodnoty dělá `testContact` (`set`, `restore`).
- Záznam: `action = 'contact.updated'`, `entity_id = 'contact'`, `before {phone:X}`, `after {phone:Y}` (kód: `settings/api.ts:200`).

### TC-06-73

- Čtyři uložení v jednom testu, po každém se čte audit zvlášť (aby chyba v jednom nezakryla druhou). Po prvním uložení se mění jen stránka, formuláře zůstanou, takže druhé až čtvrté uložení jde na téže stránce. Uložení se pozná podle `status` „Uloženo.“ ve formuláři, který se právě odeslal.
- Aplikace u „beze změny“ nic nezapíše: `recordChange` vrací `false` (`audit/api.ts:22-23`); u pracovní doby `replaceSchedule` volá `recordChange` pro každý z sedmi dnů zvlášť (`settings/api.ts:148-160`), proto je kontrola „žádný nový řádek“ citlivá na všechny dny, ne jen na jeden.
- Pokud se po „Uložit“ u pracovní doby ukáže upozornění na rezervace mimo pracovní dobu (nemělo by, hodnoty se nemění), je to `BLOKOVÁNO: cizí data`.

### TC-06-74

- Selhání podle `entity_id` = `id` služby a akce `service.updated`. Majitelka klikne podruhé na „Uložit změny“ na téže stránce: formulář po chybě ukazuje odeslané hodnoty (viz TC-14-17), takže znovu vyplňovat není potřeba. Kontrola obsahu formuláře `toHaveValue` s čekáním (React formulář po akci nejdřív vrátí na výchozí hodnoty).
- Selhání akce zachytí aplikace a vrátí `UNEXPECTED` (`admin-actions.ts:77-82`, kód). AK požaduje jen to, že se změna neuloží.
- Po kroku 6: právě jeden nový záznam `service.updated` s cenou 800 → 1000.

### TC-06-75

- Tři pravidla selhání: (`rules.updated`, `booking_rules`), (`contact.updated`, `contact`), (`schedule.updated`, `3`). Zásah každého se dokládá zvlášť (Společné). Středu nastaví test jako v TC-06-70; limit 2 a kontakt X zapíše test přímo (jako v TC-06-71 a TC-06-72).
- Po chybě v jednom formuláři zůstávají ostatní dva na stránce beze změny, takže tři uložení jdou za sebou na téže stránce. Po každém počkat na prvek `alert` ve formuláři, který se právě odeslal.
