# Test casy: Správa služeb

Story: US-14

## Rozsah

- US-14/AK1
- US-14/AK2
- US-14/AK3
- US-14/AK4
- US-14/AK5
- US-14/AK6
- US-14/AK7
- US-14/AK8
- US-14/AK9
- US-14/AK10
- US-14/AK11
- US-14/AK12
- US-14/AK13

## Odloženo

Žádné. Všech 13 kritérií story je v Rozsahu. Co story vyjmenovává jako „Mimo rozsah“ (oprávnění, smazání přímo v databázi, audit, výběr služby klientem, snímek služby v rezervaci), řeší jiné dávky.

## Otázky pro zadavatele

Žádné.

## TC-14-01: Majitelka přidá službu a klient ji hned uvidí

- **AK:** US-14/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba s názvem, který si test vymyslí, ještě neexistuje.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Majitelka otevře správu služeb.
  3. Majitelka ve formuláři „Nová služba“ vyplní název, popis, délku 60 minut a cenu 900 Kč.
  4. Majitelka klikne na „Přidat službu“.
  5. Klient znovu otevře úvodní stránku.
- **Očekávaný výsledek:** V kroku 1 klient novou službu nevidí. Po kroku 4 se služba objeví v seznamu majitelky jako nabízená klientům. V kroku 5 ji klient vidí s názvem, popisem, délkou a cenou a může ji vybrat.
- **Důkaz:** Databáze: je tam jedna nová zapnutá služba se zadanými hodnotami. Pohled klienta: služba je na úvodní stránce i ve výběru služby.

## TC-14-02: Majitelka změní cenu služby a klient hned uvidí novou cenu

- **AK:** US-14/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba (60 minut, 800 Kč).
- **Kroky:**
  1. Klient otevře úvodní stránku a podívá se na cenu služby.
  2. Majitelka otevře správu služeb a u služby změní cenu na 1 000 Kč.
  3. Majitelka klikne na „Uložit změny“.
  4. Klient znovu otevře úvodní stránku.
- **Očekávaný výsledek:** V kroku 1 klient vidí 800 Kč. Po kroku 3 se ukáže „Uloženo.“. V kroku 4 klient vidí 1 000 Kč. Název, popis a délka zůstaly stejné.
- **Důkaz:** Databáze: cena služby je 1 000, ostatní hodnoty beze změny. Pohled klienta: nová cena na úvodní stránce.

## TC-14-03: Délka služby 15 a 240 minut se uloží

- **AK:** US-14/AK3
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená.
- **Kroky:**
  1. Majitelka přidá novou službu s délkou 15 minut.
  2. Majitelka u téže služby změní délku na 240 minut a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po kroku 1 se služba uloží s délkou 15 minut. Po kroku 2 se uloží délka 240 minut. Obě změny ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 1 délka 15, po kroku 2 délka 240.

## TC-14-04: Délka 10, 245 a 17 minut se neuloží

- **AK:** US-14/AK3
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba s délkou 60 minut.
- **Kroky:**
  1. Majitelka u služby změní délku na 10 a klikne na „Uložit změny“.
  2. Majitelka změní délku na 245 a klikne na „Uložit změny“.
  3. Majitelka změní délku na 17 a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška, že některá hodnota je mimo povolený rozsah nebo chybí, a nic se neuloží. Služba má pořád 60 minut.
- **Důkaz:** Databáze: po každém kroku má služba délku 60. Pohled majitelky: hláška o chybě.

## TC-14-05: Cena 0 a 20 000 Kč se uloží

- **AK:** US-14/AK4
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená.
- **Kroky:**
  1. Majitelka přidá novou službu s cenou 0 Kč.
  2. Majitelka u téže služby změní cenu na 20 000 Kč a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po kroku 1 se služba uloží s cenou 0. Po kroku 2 se uloží cena 20 000. Obě změny ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 1 cena 0, po kroku 2 cena 20 000.

## TC-14-06: Cena −1 a 20 001 Kč se neuloží, ani u nové služby

- **AK:** US-14/AK4
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba s cenou 800 Kč. Služba s názvem, který si test vymyslí pro krok 3, ještě neexistuje.
- **Kroky:**
  1. Majitelka u služby změní cenu na −1 a klikne na „Uložit změny“.
  2. Majitelka změní cenu na 20 001 a klikne na „Uložit změny“.
  3. Majitelka ve formuláři „Nová služba“ vyplní název, popis, délku 60 minut a cenu 20 001 a klikne na „Přidat službu“.
- **Očekávaný výsledek:** Po každém kroku se ukáže hláška, že některá hodnota je mimo povolený rozsah nebo chybí, a nic se neuloží. Služba z kroků 1 a 2 má pořád cenu 800 Kč. V kroku 3 nová služba nevznikne.
- **Důkaz:** Databáze: po krocích 1 a 2 je cena 800, po kroku 3 tam služba s názvem z kroku 3 není. Pohled majitelky: hláška o chybě po každém kroku.

## TC-14-07: Název o 80 znacích a o jednom znaku se uloží

- **AK:** US-14/AK5, US-14/AK7
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená.
- **Kroky:**
  1. Majitelka přidá novou službu s názvem o přesně 80 znacích.
  2. Majitelka u téže služby změní název na jediné písmeno a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po kroku 1 se služba uloží s celým názvem. Po kroku 2 se uloží název o jednom znaku. Obě změny ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 1 má název 80 znaků a je přesně takový, jaký majitelka zadala. Po kroku 2 má název 1 znak.

## TC-14-08: Název o 81 znacích, jen z mezer a prázdný se neuloží

- **AK:** US-14/AK5
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba s krátkým názvem.
- **Kroky:**
  1. Majitelka změní název služby na text o 81 znacích a klikne na „Uložit změny“.
  2. Majitelka změní název na samé mezery a klikne na „Uložit změny“.
  3. Test vypne kontrolu formuláře v prohlížeči, majitelka název úplně smaže a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po každém kroku se nic neuloží. Po každém kroku se ukáže hláška, že některá hodnota je mimo povolený rozsah nebo chybí (od aplikace); v kroku 3 ji nezpůsobí prohlížeč, protože jeho kontrola je vypnutá. Služba má pořád původní název.
- **Důkaz:** Databáze: po každém kroku je název beze změny. Pohled majitelky: hláška o chybě v krocích 1, 2 a 3 (v kroku 3 od aplikace).

## TC-14-09: Popis o 500 znacích a o jednom znaku se uloží

- **AK:** US-14/AK6, US-14/AK8
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená.
- **Kroky:**
  1. Majitelka přidá novou službu s popisem o přesně 500 znacích.
  2. Majitelka u téže služby změní popis na jediné písmeno a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po kroku 1 se služba uloží s celým popisem. Po kroku 2 se uloží popis o jednom znaku. Obě změny ukážou „Uloženo.“.
- **Důkaz:** Databáze: po kroku 1 má popis 500 znaků a je přesně takový, jaký majitelka zadala. Po kroku 2 má popis 1 znak.

## TC-14-10: Popis o 501 znacích, jen z mezer a prázdný se neuloží

- **AK:** US-14/AK6
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba s krátkým popisem.
- **Kroky:**
  1. Majitelka změní popis služby na text o 501 znacích a klikne na „Uložit změny“.
  2. Majitelka změní popis na samé mezery a klikne na „Uložit změny“.
  3. Test vypne kontrolu formuláře v prohlížeči, majitelka popis úplně smaže a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po každém kroku se nic neuloží. Po každém kroku se ukáže hláška, že některá hodnota je mimo povolený rozsah nebo chybí (od aplikace); v kroku 3 ji nezpůsobí prohlížeč, protože jeho kontrola je vypnutá. Služba má pořád původní popis.
- **Důkaz:** Databáze: po každém kroku je popis beze změny. Pohled majitelky: hláška o chybě v krocích 1, 2 a 3 (v kroku 3 od aplikace).

## TC-14-11: Majitelka službu vypne, klient ji nevidí a rezervace zůstane

- **AK:** US-14/AK9
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S. Na den D (první otevřený den od pozítří) je u služby S čekající rezervace R na 10:00.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Majitelka otevře správu služeb a u služby S klikne na „Vypnout“.
  3. Klient znovu otevře úvodní stránku.
  4. Majitelka otevře detail rezervace R.
- **Očekávaný výsledek:** V kroku 1 klient službu S vidí. Po kroku 2 je služba S ve správě označená jako vypnutá. V kroku 3 ji klient nevidí na úvodní stránce ani ve výběru služby. V kroku 4 detail rezervace R ukazuje službu S.
- **Důkaz:** Databáze: služba S je vypnutá a rezervace R existuje, má stejný stav a pořád patří ke službě S. Pohled klienta: služba S není v nabídce. Pohled majitelky: detail rezervace R se službou S.

## TC-14-12: Majitelka vypnutou službu znovu zapne a klient ji zase uvidí

- **AK:** US-14/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje vypnutá služba S.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Majitelka otevře správu služeb a u služby S klikne na „Znovu zapnout“.
  3. Klient znovu otevře úvodní stránku.
- **Očekávaný výsledek:** V kroku 1 klient službu S nevidí. Po kroku 2 je služba S ve správě označená jako nabízená klientům. V kroku 3 ji klient vidí a může ji vybrat.
- **Důkaz:** Databáze: služba S je zapnutá. Pohled klienta: služba S je v nabídce.

## TC-14-13: Službu s čekající rezervací nejde smazat

- **AK:** US-14/AK11
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S. Na den D (první otevřený den od pozítří) je u služby S čekající rezervace R.
- **Kroky:**
  1. Majitelka otevře správu služeb a u služby S klikne na „Smazat“.
- **Očekávaný výsledek:** Ukáže se hláška, že službu už někdo rezervoval a jde ji jen vypnout. Služba S zůstane v seznamu a rezervace R také.
- **Důkaz:** Databáze: služba S i rezervace R existují beze změny. Pohled majitelky: služba S je dál v seznamu.

## TC-14-14: Službu jen se zrušenou rezervací taky nejde smazat

- **AK:** US-14/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S. Na den D (první otevřený den od pozítří) je u služby S jediná rezervace R, a ta je zrušená.
- **Kroky:**
  1. Majitelka otevře správu služeb a u služby S klikne na „Smazat“.
- **Očekávaný výsledek:** Ukáže se hláška, že službu už někdo rezervoval a jde ji jen vypnout. Služba S zůstane v seznamu. Zrušená rezervace R zůstane.
- **Důkaz:** Databáze: služba S i zrušená rezervace R existují beze změny. Pohled majitelky: služba S je dál v seznamu.

## TC-14-15: Majitelka smaže službu bez rezervací a služba zmizí

- **AK:** US-14/AK12
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S, kterou nikdo nerezervoval.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Majitelka otevře správu služeb a u služby S klikne na „Smazat“.
  3. Majitelka znovu otevře správu služeb.
  4. Klient znovu otevře úvodní stránku.
- **Očekávaný výsledek:** V kroku 1 klient službu S vidí. Po kroku 2 služba S ze seznamu zmizí. V kroku 3 tam zůstane pryč. V kroku 4 ji klient nevidí.
- **Důkaz:** Databáze: služba S tam není. Pohled majitelky: služba S není v seznamu. Pohled klienta: služba S není v nabídce.

## TC-14-16: Nová služba s chybnou délkou se neuloží a formulář ukáže zadané hodnoty

- **AK:** US-14/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba s názvem, který si test vymyslí, ještě neexistuje.
- **Kroky:**
  1. Majitelka otevře správu služeb.
  2. Majitelka ve formuláři „Nová služba“ vyplní název, popis, délku 17 minut a cenu 900 Kč.
  3. Majitelka klikne na „Přidat službu“.
- **Očekávaný výsledek:** Ukáže se hláška, že některá hodnota je mimo povolený rozsah nebo chybí. Ve formuláři zůstane všechno, co majitelka zadala: název, popis, délka 17 a cena 900. Formulář není vyprázdněný. Nová služba se nevytvoří.
- **Důkaz:** Pohled majitelky: hláška a čtyři zadané hodnoty ve formuláři. Databáze: služba s tímto názvem tam není.

## TC-14-17: Úprava s chybnou délkou se neuloží a formulář ukáže zadané hodnoty, ne původní

- **AK:** US-14/AK13
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existuje zapnutá služba S (60 minut, 800 Kč).
- **Kroky:**
  1. Majitelka otevře správu služeb.
  2. Majitelka u služby S změní název, popis a cenu na 950 Kč a délku na 17 minut.
  3. Majitelka klikne na „Uložit změny“.
- **Očekávaný výsledek:** Ukáže se hláška, že některá hodnota je mimo povolený rozsah nebo chybí. Ve formuláři služby S zůstanou nově zadaný název, popis, cena 950 a délka 17. Původní hodnoty (60 minut, 800 Kč, původní název a popis) se ve formuláři nevrátí. Služba S se nezměnila.
- **Důkaz:** Pohled majitelky: hláška a nově zadané hodnoty ve formuláři. Databáze: služba S má pořád původní hodnoty.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Místa v kódu.** Stránka správy služeb je `/sprava/sluzby` (`app_src/src/app/sprava/sluzby/services-section.tsx`). Formulář je v `service-form.tsx`, tlačítka Vypnout, Znovu zapnout a Smazat v `service-actions.tsx`, akce v `app_src/src/app/sprava/admin-actions.ts:98-113`, pravidla hodnot v `app_src/src/modules/services/contracts.ts:18-26`, logika v `modules/services/api.ts:51-120`.
- **Lokátory.** Formulář „Nová služba“ je v oblasti s nadpisem „Nová služba“. Každá služba je oblast s `data-testid="managed-service"` a `aria-label` rovným názvu služby. Stejné popisky „Název“, „Popis“, „Délka v minutách (15–240, po 5 minutách)“, „Cena v Kč (0–20 000)“ a stejná tlačítka „Uložit změny“, „Vypnout“, „Znovu zapnout“, „Smazat“ jsou v každé oblasti, proto vždy zúžit na oblast služby. Tlačítka Vypnout a Smazat mají i přístupný název s názvem služby (`Vypnout: <název>`, `Smazat: <název>`). Po přejmenování služby se mění i název její oblasti.
- **Texty.** „Uloženo.“ je prvek s rolí `status` (`texts.services.saved`, `cs.ts:245`). Chyby jsou prvek s rolí `alert`: neplatná hodnota `texts.adminErrors.INVALID_INPUT` (`cs.ts:378`), služba s rezervací `SERVICE_IN_USE` (`cs.ts:383`). Texty brát z `data/` (zdroj `cs.ts`, štítek `kód`: specifikace znění nepředepisuje). Vypnutí, zapnutí a smazání úspěch hláškou neukazují; úspěch se pozná podle popisku „Nabízí se klientům“ / „Vypnutá, klientům se nenabízí“ (`cs.ts:246-247`) a podle seznamu.
- **Pohled klienta.** Úvodní stránka `/` čte služby při každém požadavku (`booking-section.tsx:20`, jen aktivní: `db/repository.ts:28`). Stránka používá `searchParams`, takže je vždy vykreslená za běhu (ověřeno v dokumentaci Next.js přes Context7: `searchParams` přepne stránku na dynamické vykreslení), a „hned“ tedy nezávisí na ruční obnově mezipaměti. Klient je druhý kontext prohlížeče bez přihlášení a každé „znovu otevře“ je nové načtení stránky (`goto`). Karta služby je `data-testid="service"` s nadpisem názvu, popisem a řádkem `<délka> min · <cena> Kč`; služba je i volbou ve výběru „Služba“ (`booking-section.tsx:42-72`).
- **Data.** Služby „připravené“ vytvoří `testServices.create` (`support/services.ts`) s `uniqueName`; hodnoty mimo test (zapnutá/vypnutá) jsou předpoklad, ne zkoušené chování. Rezervace v databázi přes `testBookings.insertOccupying` (`support/bookings.ts:126`; stav `pending` nebo `cancelled`, u zrušené sám doplní `cancelled_by = 'owner'`), s jedinečným jménem a telefonem; den D je `firstOpenDayFromDayAfterTomorrow`. Před zápisem `requireEmptyDays`. Hodiny serveru se nenastavují, čas nehraje roli. Migrace aplikace založí jednu výchozí službu (`migrations/0001`); testy ji nesmí měnit ani se na ni spoléhat, služby hledají podle vlastního jedinečného názvu.
- **Úklid.** Služba vytvořená majitelkou přes formulář není v seznamu `TestServices.created`, proto builder přidá do `support/` způsob, jak ji zaregistrovat a po testu smazat (podle jedinečného názvu nebo podle `id`); rezervace se mažou dřív než služby (cizí klíč `bookings_service_id_services_id_fk`, `migrations/0001`, viz pořadí fixtur v `support/fixtures.ts`). Registrovat před odesláním formuláře, aby úklid proběhl i při pádu.
- **Přihlášení.** Majitelka se přihlašuje jako v `docs/test-cases/US-08-prihlaseni-majitelky.md` (fixtura `ownerPassword`, úklid relace).
- **Čekání.** Po kliknutí čekat na výsledek akce (hláška `status` nebo `alert`, změna popisku u vypnutí), ne na čas. U mazání čekat, až oblast služby zmizí, nebo až se ukáže hláška. Formulář služby je `useActionState` (`service-form.tsx:13`) a hláška `status` nebo `alert` (`form-message.tsx`) z minulého odeslání zůstává na stránce, dokud nedojde nová odpověď. Proto před každým kliknutím na „Přidat službu“ a „Uložit změny“ nejdřív zachytit odpověď serverové akce (POST stránky; vzor `submitAndWaitForReply` v `pages/booking-page.ts:230-237`, kde se čekání na odpověď připraví před kliknutím) a teprve po ní číst hlášku a databázi. Hláška z předchozího kroku není výsledek. Platí pro každé odeslání v testu, tedy i pro druhý a třetí krok u TC-14-03 až TC-14-10.
- **Každé odeslání dokládá databáze**, ne jen hláška. Dotaz na tabulku `services` (sloupce `name`, `description`, `duration_minutes`, `price_czk`, `active`) a u rezervací na `bookings` (`service_id`, `status`).

### TC-14-01

- Hodnoty: jedinečný název (např. `uniqueName('Nova sluzba')`), neprázdný popis, 60, 900. Databáze se hledá podle jedinečného názvu, očekává se právě jeden řádek s `active = true`.
- Nová služba se v seznamu majitelky objeví podle `revalidatePath('/sprava/sluzby')` (`admin-actions.ts:86`) bez ruční obnovy; kdyby ne, je to nález.

### TC-14-02

- Seznam majitelky řadí služby podle názvu (`repository.ts:40`); oblast služby se hledá podle názvu, ne podle pozice.
- Cena se píše bez mezery a bez „Kč“ (`1000`). Kontrola, že popis, název a délka se nezměnily, se dělá v databázi.

### TC-14-03

- Číselná pole jsou textová (`inputMode="numeric"`), hodnoty se píší jako `15`, `240`. Server bere jen číslice (`contracts.ts:18`, 1 až 6 znaků), čísla se pak ověřují na 15 až 240 po 5 minutách (`contracts.ts:24`) a stejné omezení má databáze (`services_duration_range`, `schema.ts:22`).
- Služba vytvořená v kroku 1 se v kroku 2 hledá podle `id` z databáze (po kroku 1), ne podle názvu.

### TC-14-04

- Hodnoty 10 (pod hranicí), 245 (nad hranicí), 17 (uvnitř, ale ne po 5). Ověřit i pro 17, že důvodem je krok 5 minut: stejná chybová hláška `INVALID_INPUT` (kód nerozlišuje).
- Po každém kroku znovu přečíst řádek z databáze; po chybě formulář ukazuje odeslané hodnoty (viz TC-14-17), proto před dalším krokem pole znovu přepsat (`fill`).

### TC-14-05

- Cena 0 je platná, prázdné pole ne (server vyžaduje aspoň jednu číslici, `contracts.ts:18, 25`). V testu se píše `0`, ne prázdno.
- Cena 20 000 se píše `20000` bez mezery: server mezeru uvnitř čísla odmítne (`contracts.ts:18`), ač popisek pole ukazuje „20 000“. Odchylku sada nezkouší (specifikace tvar zápisu nepředepisuje).

### TC-14-06

- `-1` projde polem (typ text), server ho odmítne, protože obsahuje „-“ (`contracts.ts:18`). `20001` odmítne rozsah (`contracts.ts:25`) i databáze (`services_price_range`).
- Krok 3 jde přes formulář „Nová služba“ (první na stránce, `services-section.tsx:18-21`) s jedinečným názvem (`uniqueName`), neprázdným popisem, `60` a `20001`; ostatní hodnoty jsou platné, takže chybu způsobuje jen cena. Službu zaregistrovat k úklidu před odesláním (viz Úklid), i když se nemá vytvořit. Formulář „Nová služba“ má vlastní `useActionState`, proto hlášku čekat až po odpovědi na jeho odeslání, ne po odpovědi z kroků 1 a 2. Důkaz v databázi: žádný řádek `services` s tímto názvem.

### TC-14-07

- Název o 80 znacích: jedinečná předpona z `uniqueName` doplněná písmeny na přesně 80 znaků, bez mezer na krajích (server krajní mezery ořezává, `contracts.ts:22`, a databáze je zakazuje, `schema.ts:17`). Používat jen běžná písmena a české znaky s diakritikou v jednom znaku; ne emoji (viz Nález o délce).
- Jednoznakový název už nejde mít jedinečný: po kroku 2 hledat službu podle `id` uloženého po kroku 1.
- Pole názvu má `maxLength=80` (`service-form.tsx:26`); `fill` hodnotu zapisuje přímo, ale před odesláním ověřit `toHaveValue` s plným textem, jinak by test nic neprokázal.

### TC-14-08

- Krok 1: 81 znaků. Pole má `maxLength=80`; ověřit, že `fill` do pole opravdu vložil všech 81 znaků (jinak by se odeslal zkrácený text a test by prokázal něco jiného). Když `fill` zkrátí, odeslat bez omezení prohlížeče (např. upravit `maxlength` prvku před vyplněním); důkaz musí být, že na server přišlo 81.
- Krok 2: samé mezery projdou prohlížečem (`required` mezery bere), server je po ořezání odmítne jako prázdné (`contracts.ts:22`).
- Krok 3: prázdný název zastaví prohlížeč (`required`, `service-form.tsx:26`) ještě před odesláním. Aby test dokázal serverovou kontrolu, vypnout kontrolu prohlížeče pro formulář (`form.noValidate = true`, mění se jen stránka v prohlížeči testu) a pak kliknout; hláška `INVALID_INPUT` je od aplikace (po zachycené odpovědi serveru, viz Čekání), ne od prohlížeče. Stejně jako v TC-16-05 a TC-15-09 je to přímo v kroku. Úklid a návrat k původní hodnotě pole dělat přepsáním, ne obnovou stránky.

### TC-14-09

- Popis o 500 znacích jedním řádkem, bez zalomení (prohlížeč při odeslání mění zalomení řádku na dva znaky a výsledná délka by se lišila). Na krajích žádné mezery.
- Databáze: porovnat s přesně zadaným textem a `char_length = 500`.

### TC-14-10

- Stejné jako TC-14-08, ale pole „Popis“ (`textarea`, `maxLength=500`, `required`, `service-form.tsx:30`). 501 znaků ověřit v poli před odesláním; mezery projdou `required`; prázdný popis zastaví prohlížeč, serverovou kontrolu dokázat přes `noValidate` (krok 3 má hlášku `INVALID_INPUT` od aplikace, jako v TC-14-08).

### TC-14-11

- Rezervaci R zapsat `insertOccupying` (pending, „u nás“, 10:00 až 11:00 podle délky služby). Důkaz „zůstala“: stejné `id`, `status` a `service_id` před a po vypnutí.
- Detail rezervace je `/sprava/rezervace/<id>` s `data-testid="booking-detail"` a názvem služby (`app_src/src/app/sprava/rezervace/[id]/detail-section.tsx:40-46`); nezávisí na týdnu zobrazeném v přehledu.
- Klient nevidí službu: žádná karta `service` s názvem a žádná volba ve výběru „Služba“. Pozor: když zapnutá služba v nabídce zbude jen výchozí, výběr se nemění; hledat vždy podle jedinečného názvu.
- Server: `setServiceActive` jen přepíše `active` (`api.ts:83-102`).

### TC-14-12

- Vypnutou službu připravit `testServices.create({ ..., active: false })`.

### TC-14-13

- Smazání odmítá cizí klíč z `bookings` (kód chyby PostgreSQL 23503), aplikace ho převede na `SERVICE_IN_USE` (`repository.ts:61-71`, `api.ts:115`). Tlačítko „Smazat“ nemá potvrzovací krok.
- Důkaz v databázi se čte až po objevení hlášky `alert`.
- Úklid: nejdřív rezervace, pak služba.

### TC-14-14

- Zrušená rezervace: `insertOccupying` se stavem `cancelled` (doplní `cancelled_by = 'owner'`, kontrola `bookings_cancelled_by_with_status`). Aplikace nerozlišuje stav, rozhoduje cizí klíč; test ověřuje právě to (AK: „i zrušenou“).
- Služba S nesmí mít žádnou jinou rezervaci.

### TC-14-15

- Služba bez rezervací, zapnutá. Po smazání se oblast služby ze seznamu odstraní díky `revalidatePath` (`admin-actions.ts:86`); čekat na zmizení oblasti (`toHaveCount(0)`), pak znovu načíst stránku.
- Důkaz v databázi: dotaz podle `id` vrátí 0 řádků. Úklid služby v `TestServices` smazání takového řádku snese (`delete ... where id = any(...)` nic nenajde).

### TC-14-16

- Formulář „Nová služba“ je první na stránce (`services-section.tsx:18-21`). Po chybě ukazuje pole odeslané hodnoty (`service-form.tsx:17-18`, hodnoty z `state.values`). Pole číst až po objevení hlášky `alert`, protože React po akci formulář nejdřív vrátí na výchozí hodnoty a pak je nastaví (`toHaveValue` s čekáním).
- Kontroly: čtyři pole mají přesně odeslané hodnoty, žádné není prázdné. Databáze: žádná služba s jedinečným názvem.

### TC-14-17

- Hodnoty se mění ve všech čtyřech polích, aby šlo poznat, že se nevrátila žádná původní: nový název, nový popis, 17, 950. Původní hodnoty jsou jiné než odeslané v každém poli.
- Oblast služby se po neúspěšné úpravě nezmění (název v `aria-label` zůstane původní, protože se nic neuložilo), takže lokátor zůstane platný.
- Kontrola databáze: původní hodnoty všech čtyř polí.
