# Test casy: Úprava existující rezervace majitelkou

Story: US-12

## Rozsah

- US-12/AK14
- US-12/AK15
- US-12/AK16
- US-12/AK17
- US-12/AK18
- US-12/AK19
- US-12/AK20
- US-12/AK22
- US-12/AK28
- US-12/AK29
- US-12/AK30
- US-12/AK31
- US-12/AK32
- US-12/AK33
- US-12/AK34

## Odloženo

- US-12/AK1: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK2: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK3: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK4: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK5: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK6: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK7: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK8: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK9: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK10: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK11: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK12: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK13: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK21: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK23: pokryté v dávce `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`
- US-12/AK24: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK25: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK26: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK27: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`
- US-12/AK35: pokryté v dávce `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md`

## Otázky pro zadavatele

- **Q1:** Když majitelka u rezervace změní službu, zapíše aplikace do auditního logu jen ty údaje služby, které se opravdu změnily (`app_src/src/modules/bookings/api.ts:380-397`: do záznamu před a po se dá název, délka a cena jen tehdy, když se liší). Specifikace M-3/AK6 říká „audit zapíše název, délku a cenu služby před a po“ a L-1/AK4 u změn služeb, rozvrhu a pravidel říká „jen se změněnými hodnotami“; případ, kdy nová služba má stejnou délku nebo cenu, výslovně neřeší. Příklad: z masáže „A“ (60 minut, 800 Kč) na masáž „B“ se stejnou délkou i cenou, jen s jiným názvem: audit by měl jen název služby. Výpis auditu navíc ID služby neukazuje (`app_src/src/app/sprava/audit/audit-text.ts:52, 59`), takže přechod mezi dvěma službami se stejným názvem, délkou i cenou by majitelce ukázal záznam bez jediného řádku změny. Návrh: audit při změně služby nese vždy název, délku i cenu před a po, i když se délka nebo cena nezměnila; chování kódu (`api.ts:380-397`, jen změněné hodnoty) je pak chyba aplikace. Důvod: M-3/AK6 tři údaje výslovně vyjmenovává, zatímco L-1/AK4 ve stejné specifikaci výslovně říká „jen se změněnými hodnotami“, takže jde o rozpor uvnitř specifikace. Druhá možnost: přijmout jen změněné hodnoty (chování kódu). TC-12-33 očekává podle Návrhu (vždy všechny tři); po odpovědi se případně přepíše. Rozhodnutí o druhém názoru viz `docs/decisions.md`, oddíl Noční běh. Hlavní případ (služby se liší názvem, délkou i cenou, TC-12-32) na odpovědi nezávisí.
  - **Odpověď (Tomáš, 2026-12-12):** podle Návrhu („ať tam jsou tři údaje a je to sjednocené“): audit při změně služby nese vždy název, délku i cenu před a po. TC-12-33 platí, jak je; na současné aplikaci spadne a vznikne report chyby aplikace.

## TC-12-21: Přesun začátku mimo mřížku (9:15): upozornění a uložení až po potvrzení

- **AK:** US-12/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Rezervace R „u nás“ je ve dni D 10:00 až 11:00. Úprava mění jen čas na 9:15 (mimo mřížku po 30 minutách od 9:00). Žádné jiné pravidlo se neporuší.
- **Kroky:**
  1. Majitelka otevře detail R. Formulář „Upravit rezervaci“ ukazuje den D a čas 10:00.
  2. Majitelka změní čas na 09:15 a klikne na „Uložit změny“. Aplikace nic neuloží, upozorní na mřížku a nabídne „Přesto uložit“.
  3. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Po kroku 2 se úprava neuloží, aplikace upozorní na porušené pravidlo. Po kroku 3 se uloží: R začíná 9:15 a končí 10:15.
- **Důkaz:** Po kroku 2: upozornění na mřížku, R v databázi beze změny (10:00 až 11:00, verze 1), žádný záznam auditu. Po kroku 3: R 9:15 až 10:15, verze 2, jeden záznam auditu úpravy s původním a novým začátkem; detail ukazuje nový čas a „Uloženo.“.

## TC-12-22: Přesun rezervace na dnešek: upozornění a uložení až po potvrzení

- **AK:** US-12/AK15
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Server ukazuje dnes 12:00. Dnešní den je otevřený 9:00 až 17:00. R „u nás“ je ve dni D 10:00 až 11:00. Úprava mění den na dnešek a čas na 14:00 (na mřížce, v pracovní době). Porušené je jen pravidlo „dnešek“.
- **Kroky:**
  1. Majitelka otevře detail R, změní den na dnešek a čas na 14:00 a klikne na „Uložit změny“. Aplikace nic neuloží a upozorní, že termín je dnes.
  2. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Po kroku 1 se úprava neuloží, aplikace upozorní na pravidlo (dnešek). Po kroku 2 se uloží: R je dnes od 14:00 do 15:00.
- **Důkaz:** Po kroku 1: upozornění se slovem „dnes“, R beze změny, žádný záznam auditu. Po kroku 2: R dnes 14:00 až 15:00, verze 2, jeden záznam auditu úpravy.

## TC-12-23: Přesun na zítra po uzávěrce: v 18:00 upozornění, před uzávěrkou bez upozornění

- **AK:** US-12/AK16
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Zítřek je otevřený 9:00 až 17:00. R „u nás“ je ve dni D 10:00 až 11:00, R2 „u nás“ ve dni D 14:00 až 15:00. Část A: server ukazuje dnes 18:00, úprava přesouvá R na zítra 10:00. Část B: server ukazuje dnes 17:59, úprava přesouvá R2 na zítra 14:00. Porušené je jen pravidlo uzávěrky.
- **Kroky:**
  1. Test nastaví čas serveru na dnes 18:00.
  2. Majitelka otevře detail R, změní den na zítra a čas na 10:00 a klikne na „Uložit změny“. Aplikace nic neuloží a upozorní na uzávěrku.
  3. Majitelka klikne na „Přesto uložit“.
  4. Majitelka otevře detail R2 a změní den na zítra a čas na 14:00.
  5. Test nastaví čas serveru na dnes 17:59 a majitelka hned klikne na „Uložit změny“.
- **Očekávaný výsledek:** Přesun na zítra po uzávěrce (úprava v 18:00 na 10:00) se neuloží hned: aplikace upozorní a uloží až po potvrzení. Tentýž přesun o minutu před uzávěrkou (17:59) se uloží rovnou, bez upozornění.
- **Důkaz:** Po kroku 2: upozornění, R beze změny. Po kroku 3: R zítra 10:00 až 11:00, verze 2, jeden záznam auditu úpravy. Po kroku 5: R2 zítra 14:00 až 15:00, verze 2, jeden záznam auditu, žádné upozornění na stránce.

## TC-12-24: Přesun na den „dnes + 91“: upozornění; na den „dnes + 90“ bez upozornění

- **AK:** US-12/AK17
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Nejzazší termín je výchozích 90 dní. Server ukazuje dnes 12:00. Dny „dnes + 91“ a „dnes + 90“ jsou otevřené 9:00 až 17:00. R „u nás“ je ve dni D 10:00 až 11:00, R2 „u nás“ ve dni D 14:00 až 15:00. Porušené je jen pravidlo nejzazšího termínu.
- **Kroky:**
  1. Majitelka otevře detail R, změní den na „dnes + 91“ a čas na 10:00 a klikne na „Uložit změny“. Aplikace nic neuloží a upozorní na nejzazší termín.
  2. Majitelka klikne na „Přesto uložit“.
  3. Majitelka otevře detail R2, změní den na „dnes + 90“ a čas na 10:00 a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Přesun na den „dnes + 91“ se neuloží hned: aplikace upozorní a uloží až po potvrzení. Přesun na den „dnes + 90“ se uloží rovnou, bez upozornění.
- **Důkaz:** Po kroku 1: upozornění, R beze změny. Po kroku 2: R v den „dnes + 91“ od 10:00, verze 2, jeden záznam auditu. Po kroku 3: R2 v den „dnes + 90“ od 10:00, verze 2, jeden záznam auditu, žádné upozornění.

## TC-12-25: Přesun na zavřený den: upozornění a uložení až po potvrzení

- **AK:** US-12/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den S je první sobota od pozítří, test ho výslovně zavře. R „u nás“ je ve dni D 10:00 až 11:00. Úprava mění den na S, čas zůstává 10:00. Porušené je jen pravidlo zavřeného dne.
- **Kroky:**
  1. Majitelka otevře detail R, změní den na S a klikne na „Uložit změny“. Aplikace nic neuloží a napíše „V tento den podle pracovní doby nepracujete“.
  2. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Po kroku 1 se úprava neuloží, aplikace upozorní na zavřený den (a na nic jiného). Po kroku 2 se uloží: R je na den S 10:00 až 11:00.
- **Důkaz:** Po kroku 1: upozornění jen na zavřený den, R beze změny, žádný záznam auditu. Po kroku 2: R na den S 10:00 až 11:00, verze 2, jeden záznam auditu úpravy.

## TC-12-26: Přesun zčásti mimo pracovní dobu: 16:30 s upozorněním, 16:00 bez upozornění; prodloužení služby spustí kontrolu

- **AK:** US-12/AK19
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pracovní doba dne D, D2 i D3 je 9:00 až 17:00, mřížka 30 minut. Služba A (60 minut), služba B (90 minut). R „u nás“ je ve dni D 10:00 až 11:00, R2 ve dni D2 10:00 až 11:00 (obě se službou A). R3 „u nás“ je ve dni D3 16:00 až 17:00 se službou A. Porušené je jen pravidlo pracovní doby.
- **Kroky:**
  1. Majitelka otevře detail R, změní čas na 16:30 a klikne na „Uložit změny“. Aplikace nic neuloží a upozorní na pracovní dobu.
  2. Majitelka klikne na „Přesto uložit“.
  3. Majitelka otevře detail R2, změní čas na 16:00 a klikne na „Uložit změny“.
  4. Majitelka otevře detail R3, změní jen službu na B (delší, končila by v 17:30) a klikne na „Uložit změny“. Aplikace nic neuloží a upozorní na pracovní dobu.
  5. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Přesun zčásti mimo pracovní dobu (60 minut od 16:30 při zavření v 17:00) se neuloží hned: aplikace upozorní a uloží až po potvrzení. Přesun, který končí přesně v 17:00, se uloží rovnou. Samotné prodloužení rezervace změnou služby spustí stejnou kontrolu.
- **Důkaz:** Po kroku 1: upozornění, R beze změny. Po kroku 2: R 16:30 až 17:30, verze 2, jeden záznam auditu. Po kroku 3: R2 16:00 až 17:00, verze 2, jeden záznam auditu, žádné upozornění. Po kroku 4: upozornění, R3 beze změny (služba A, 60 minut, konec 17:00, verze 1, žádný audit). Po kroku 5: R3 se službou B, 90 minut, konec 17:30, verze 2, jeden záznam auditu se změnou služby.

## TC-12-27: Zkrácení pauzy mezi masážemi u klienta: upozornění na 11:15, bez upozornění na 11:30; změna místa spustí kontrolu

- **AK:** US-12/AK20
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Pauza na přesun je 30 minut, mřížka 15 minut (aby 11:15 ležel na mřížce a upozornění se týkalo jen pauzy), pauza u nás 0. Služba A (60 minut). Den D: potvrzená P u klienta 10:00 až 11:00 a R u klienta 14:00 až 15:00. Den D2: potvrzená P2 u klienta 10:00 až 11:00 a R2 u klienta 14:00 až 15:00. Den D3: R3 „u nás“ 10:00 až 11:00 a potvrzená Y „u nás“ 11:00 až 12:00. Všechny rezervace u klienta mají adresu.
- **Kroky:**
  1. Majitelka otevře detail R, změní čas na 11:15 a klikne na „Uložit změny“. Aplikace nic neuloží a upozorní na pauzu.
  2. Majitelka klikne na „Přesto uložit“.
  3. Majitelka otevře detail R2, změní čas na 11:30 a klikne na „Uložit změny“.
  4. Majitelka otevře detail R3, změní jen místo na „u klienta“, doplní adresu a klikne na „Uložit změny“. Aplikace nic neuloží a upozorní na pauzu (masáž u klienta potřebuje 30 minut pauzy a navazuje na Y).
  5. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Zkrácení pauzy pod nastavenou hodnotu (u klienta od 11:15 po masáži do 11:00 při pauze 30 minut) se neuloží hned: aplikace upozorní a uloží až po potvrzení. Mezera přesně 30 minut upozornění nevyvolá. Samotná změna místa spustí stejnou kontrolu.
- **Důkaz:** Po kroku 1: upozornění jen na pauzu, R beze změny. Po kroku 2: R 11:15 až 12:15, verze 2, jeden záznam auditu. Po kroku 3: R2 11:30 až 12:30, verze 2, jeden záznam auditu, žádné upozornění. Po kroku 4: upozornění jen na pauzu, R3 beze změny („u nás“, bez adresy, verze 1, žádný audit). Po kroku 5: R3 „u klienta“ s adresou, čas beze změny, verze 2, jeden záznam auditu se změnou místa.

## TC-12-28: Úprava telefonu na číslo, které vyčerpalo limit rezervací přes web, se uloží

- **AK:** US-12/AK22
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Limit rezervací na telefon test nastaví na 2. Telefon P1 je jedinečný a má ve dni D2 dvě budoucí rezervace přes web: čekající 10:00 až 11:00 a potvrzenou 13:00 až 14:00. R (přes web, jiný telefon P0) je ve dni D 10:00 až 11:00. Úprava mění jen telefon na P1 zapsaný jako `+420` a devět číslic.
- **Kroky:**
  1. Majitelka otevře detail R, změní telefon a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Změna telefonu se uloží, protože operace majitelky limit nekontrolují. Žádná chyba o limitu, žádné upozornění.
- **Důkaz:** Databáze před úpravou: telefon P1 má 2 rezervace přes web a limit je 2 (webovému klientovi by další zápis neprošel). Po úpravě: R má telefon P1 ve tvaru `NNN NNN NNN`, čas beze změny, verze 2, jeden záznam auditu a telefon P1 má teď 3 rezervace přes web.

## TC-12-29: Úprava jen telefonu u rezervace, která dnes porušuje pravidla, nevyvolá upozornění

- **AK:** US-12/AK22
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Den S je první sobota od pozítří, výslovně zavřená. R je potvrzená „u nás“ ve dni S od 10:15 do 11:15 (zavřený den a čas mimo mřížku). Chování je z kódu, specifikace mlčí.
- **Kroky:**
  1. Majitelka otevře detail R, změní jen telefon na jiný jedinečný a klikne na „Uložit změny“.
  2. Majitelka změní jen poznámku na `QA poznamka nova` a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Změna telefonu se uloží rovnou, bez upozornění na zavřený den ani na mřížku, protože se čas, délka ani místo nemění. Samotná změna poznámky se také uloží rovnou.
- **Důkaz:** Po kroku 1: R má nový telefon, čas ve dni S 10:15 až 11:15 beze změny, verze 2, jeden záznam auditu; žádné upozornění na stránce. Po kroku 2: nová poznámka, verze 3, druhý záznam auditu, čas beze změny.

## TC-12-30: Úprava z detailu (čas, místo, jméno, telefon, adresa, poznámka) se zapíše do auditního logu bez osobních údajů

- **AK:** US-12/AK28
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. R „u nás“ je ve dni D 10:00 až 11:00 s jménem N1, telefonem P1 a poznámkou `QA poznamka puvodni`. Úprava mění místo na „u klienta“, adresu na `QA Ulice 5, Praha`, čas na 11:00, jméno na N2, telefon na P2 a poznámku na `QA poznamka nova` (jedinečné hodnoty). Žádné pravidlo se neporuší, takže se úprava uloží rovnou.
- **Kroky:**
  1. Majitelka otevře detail R, změní všechna uvedená pole a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Úprava se uloží a zapíše do auditního logu. Záznam říká, kdo úpravu udělal, co se u času a místa změnilo a které osobní údaje se změnily, ale žádnou z jejich hodnot neobsahuje.
- **Důkaz:** Databáze: R je „u klienta“ s adresou, 11:00 až 12:00, jméno N2, telefon P2, nová poznámka, verze 2. Právě jeden nový záznam auditu úpravy od majitelky, v jehož textu není N2, P2, adresa ani nová poznámka. Pohled majitelky: detail s novými hodnotami.

## TC-12-31: Úprava jen poznámky se zapíše do auditu s prázdným „před“ a s názvem pole

- **AK:** US-12/AK28
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. R „u nás“ je ve dni D 10:00 až 11:00 s poznámkou `QA poznamka puvodni`.
- **Kroky:**
  1. Majitelka otevře detail R, změní jen poznámku na `QA poznamka nova` a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Úprava se zapíše do auditního logu i tehdy, když se změní jen osobní údaj: záznam nese jen název změněného pole, ne jeho hodnotu.
- **Důkaz:** Databáze: nová poznámka, čas beze změny, verze 2, jeden nový záznam auditu úpravy od majitelky, v němž není text poznámky.

## TC-12-32: Změna služby uloží nový snímek služby a audit zapíše název, délku a cenu před a po

- **AK:** US-12/AK29
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (60 minut, 800 Kč) a služba B (90 minut, 1 200 Kč), obě aktivní a s jinými názvy. R „u nás“ se službou A je ve dni D 10:00 až 11:00. Nová délka se vejde do pracovní doby a žádné pravidlo se neporuší.
- **Kroky:**
  1. Majitelka otevře detail R. Pole „Služba“ nabízí A i B.
  2. Majitelka vybere službu B a klikne na „Uložit změny“.
  3. Majitelka obnoví detail R.
- **Očekávaný výsledek:** Rezervace dostane nový snímek služby (název, délku a cenu služby B) a audit zapíše název, délku a cenu služby před a po. Detail ukazuje službu B, 90 min a 1 200 Kč.
- **Důkaz:** Databáze: R se službou B (název B, 90 minut, 1 200 Kč), konec 11:30, verze 2, jeden nový záznam auditu se službou před a po. Pohled majitelky: detail se službou B, 90 min a 1 200 Kč.

## TC-12-33: Změna služby se stejnou délkou a cenou: audit nese název, délku i cenu před a po (podle Návrhu v Q1)

- **AK:** US-12/AK29
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (60 minut, 800 Kč), služba B2 se stejnou délkou a cenou (60 minut, 800 Kč) a jiným názvem a služba B3 se stejnou délkou, cenou i názvem jako A. R „u nás“ se službou A je ve dni D 10:00 až 11:00, R2 se službou A ve dni D 14:00 až 15:00. Očekávání vychází z odpovědi Tomáše na Q1 (audit nese vždy název, délku i cenu před a po); aplikace dnes zapisuje jen změněné hodnoty, takže test case na aplikaci spadne a vznikne report chyby aplikace. Test se kvůli tomu nemění.
- **Kroky:**
  1. Majitelka otevře detail R, vybere službu B2 a klikne na „Uložit změny“.
  2. Majitelka otevře detail R2, vybere službu B3 (podle jejího ID, protože se jmenuje stejně jako A) a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Rezervace dostane nový snímek služby a audit zapíše název, délku a cenu služby před a po, i když se některé z nich nezměnily. Platí i tehdy, když se změní jen služba samotná (stejný název, délka i cena).
- **Důkaz:** Po kroku 1: R se snímkem B2 (60 minut, 800 Kč), čas beze změny, verze 2, jeden nový záznam auditu s názvem, délkou i cenou před a po. Po kroku 2: R2 patří k službě B3 (ID v databázi), snímek se stejným názvem, délkou i cenou, verze 2, jeden nový záznam auditu, který má všechny tři údaje před a po.

## TC-12-34: Úprava poznámky po změně služby nechá původní snímek služby

- **AK:** US-12/AK30
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (název NA, 60 minut, 800 Kč). R „u nás“ se službou A je ve dni D 10:00 až 11:00 s poznámkou `QA poznamka puvodni` a snímkem NA, 60 minut, 800 Kč. Potom test změní službu A přímo v databázi: název NB, 90 minut, 1 200 Kč (příprava, ne zkoušené chování). Úprava rezervace mění jen poznámku.
- **Kroky:**
  1. Majitelka otevře detail R. Detail ukazuje NA, 60 min a 800 Kč a pole „Služba“ je nastavené na NA.
  2. Majitelka změní poznámku na `QA poznamka nova` a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Úprava beze změny služby původní snímek nezmění: rezervace drží název, délku a cenu z doby vzniku, i když se služba mezitím změnila.
- **Důkaz:** Databáze: R má dál NA, 60 minut, 800 Kč, konec 11:00, novou poznámku, verze 2; jeden záznam auditu bez údajů o službě; tabulka služeb má stále NB, 90, 1 200.

## TC-12-35: Přesun času po změně služby počítá s původní délkou a snímek nezmění

- **AK:** US-12/AK30
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Jako TC-12-34 (R má snímek 60 minut, služba A se mezitím změnila na 90 minut a 1 200 Kč). Ve dni D je navíc potvrzená X „u nás“ 12:00 až 13:00. S původní délkou 60 minut končí R ve 12:00 a s X jen sousedí; s novou délkou služby (90 minut) by končila 12:30 a překrývala by X.
- **Kroky:**
  1. Majitelka otevře detail R, změní jen čas na 11:00 a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Úprava času se uloží bez upozornění a bez chyby překryvu a snímek služby zůstane původní: R je 11:00 až 12:00, ne 11:00 až 12:30.
- **Důkaz:** Databáze: R 11:00 až 12:00, 60 minut, 800 Kč, původní název, verze 2; jeden záznam auditu jen se změnou začátku; X beze změny.

## TC-12-36: Uložení úpravy, v níž nic nezměnila, nezapíše auditní záznam ani nezvýší verzi

- **AK:** US-12/AK31
- **Typ:** negativní
- **Vrstva:** E2E, API, databáze
- **Předpoklady:** Majitelka je přihlášená. R „u nás“ je ve dni D 10:00 až 11:00 s poznámkou `QA poznamka` a telefonem ve tvaru `NNN NNN NNN`.
- **Kroky:**
  1. Majitelka otevře detail R a klikne na „Uložit změny“, aniž cokoli změnila.
  2. Test pošle kopii požadavku úpravy s týmž telefonem zapsaným jako `+420` a devět číslic (stejné číslo v jiném zápisu).
- **Očekávaný výsledek:** Úprava, v níž majitelka nic nezměnila, nezapíše auditní záznam a rezervace zůstane přesně taková, jaká byla, včetně verze. Totéž platí pro tentýž telefon v jiném zápisu. Aplikace obě odeslání přijme jako uložená.
- **Důkaz:** Databáze po obou krocích: řádek R shodný s původním (verze 1, všechna pole), žádný záznam auditu rezervace R.

## TC-12-37: Úprava ze zastaralého formuláře se nepřepíše a stránka ukáže aktuální stav

- **AK:** US-12/AK32
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená a má dvě záložky A a B téhož prohlížeče. R „u nás“ je ve dni D 10:00 až 11:00 s telefonem P a poznámkou `QA poznamka puvodni`.
- **Kroky:**
  1. Majitelka otevře detail R v záložce A. Formulář ukazuje telefon P a původní poznámku.
  2. Majitelka v záložce B otevře detail R, změní telefon na P2 a klikne na „Uložit změny“.
  3. Majitelka v záložce A změní poznámku na `QA poznamka z A` a klikne na „Uložit změny“.
  4. Majitelka v záložce A znovu změní poznámku na `QA poznamka z A` (formulář už nese novou verzi) a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Po kroku 3 úprava ze zastaralého formuláře neprojde a nic se nepřepíše: změna telefonu ze záložky B zůstane. Aplikace ukáže aktuální stav rezervace: formulář v záložce A má telefon P2 a původní poznámku (ne odeslanou). Po kroku 4 se úprava uloží.
- **Důkaz:** Po kroku 2: R má telefon P2, verze 2, jeden záznam auditu. Po kroku 3: hláška „Rezervace se mezitím změnila a nic jsem neuložil. Níže je její aktuální stav, zkontrolujte ho a zkuste to znovu.“, formulář v záložce A ukazuje telefon P2 a původní poznámku; R v databázi beze změny proti kroku 2. Po kroku 4: R má telefon P2 a poznámku `QA poznamka z A`, verze 3, dva záznamy auditu.

## TC-12-38: Zastaralý formulář po upozornění: potvrzení původním upozorněním se odmítne dřív, než se zkoumají pravidla

- **AK:** US-12/AK32
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená a má dvě záložky A a B téhož prohlížeče. Čekající R „u nás“ je ve dni D 10:00 až 11:00 s telefonem P.
- **Kroky:**
  1. Majitelka v záložce A otevře detail R, změní čas na 09:15 a klikne na „Uložit změny“. Aplikace upozorní na mřížku.
  2. Majitelka v záložce B otevře detail R, změní telefon na P2 a klikne na „Uložit změny“. Změna se uloží.
  3. Majitelka v záložce A klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Úprava ze zastaralého formuláře neprojde a nic se nepřepíše: aplikace nezačne znovu zkoumat pravidla ani uložit čas 9:15, ale odmítne zastaralý formulář a ukáže aktuální stav rezervace (telefon P2, čas 10:00).
- **Důkaz:** Po kroku 2: R má telefon P2, verze 2, jeden záznam auditu. Po kroku 3: hláška „Rezervace se mezitím změnila a nic jsem neuložil. Níže je její aktuální stav, zkontrolujte ho a zkuste to znovu.“ (ne nové upozornění, ne uložení); formulář v záložce A ukazuje čas 10:00 a telefon P2; R v databázi beze změny proti kroku 2.

## TC-12-39: Posun rezervace u klienta o 30 minut se uloží bez chyby překryvu a bez upozornění na pauzu

- **AK:** US-12/AK33
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. R „u klienta“ (s adresou) je ve dni D 10:00 až 11:00, služba A (60 minut), pauza na přesun 30 minut. Ve dni D nejsou jiné rezervace ani blokace. Úprava mění jen čas na 10:30 (na mřížce).
- **Kroky:**
  1. Majitelka otevře detail R, změní čas na 10:30 a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Posun o 30 minut se uloží rovnou, bez chyby překryvu a bez upozornění, protože rezervace nekoliduje sama se sebou. R je pak od 10:30 do 11:30.
- **Důkaz:** Databáze: R 10:30 až 11:30, verze 2, jeden záznam auditu se změnou začátku. Pohled majitelky: „Uloženo.“, žádné upozornění ani chyba.

## TC-12-40: Po změně služby majitelkou rezervace v přehledu, v detailu i při potvrzení drží původní název, délku a cenu

- **AK:** US-12/AK34
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A (název NA, 60 minut, 800 Kč). Ve dni D jsou dvě rezervace: W čekající „u nás“ 13:00 až 14:00 (přes web) a M, kterou majitelka zapíše formulářem „Zapsat rezervaci“ („u nás“, 10:00; vznikne potvrzená). Obě mají snímek NA, 60 minut, 800 Kč. Potvrzení klientovi dokládá `docs/test-cases/US-05-odolnost-odeslani.md` (TC-05-38); tady se zkouší pohled majitelky a její potvrzení rezervace W. Správa služeb patří US-14, tady je jen prostředek.
- **Kroky:**
  1. Majitelka zapíše rezervaci M formulářem „Zapsat rezervaci“.
  2. Majitelka otevře správu služeb a u služby A změní název na NB, délku na 90 a cenu na 1 200 a klikne na „Uložit změny“.
  3. Majitelka otevře přehled dne D.
  4. Majitelka otevře detail W a detail M.
  5. Majitelka v detailu W klikne na „Potvrdit“.
  6. Majitelka znovu otevře detail W.
  7. Majitelka zapíše novou rezervaci N formulářem „Zapsat rezervaci“: služba NB, „u nás“, den D, čas 15:00.
  8. Majitelka otevře přehled dne D a detail N.
- **Očekávaný výsledek:** Po úpravě služby se existující rezervace W a M v přehledu majitelky ani při potvrzení nezmění a drží původní název, délku a cenu. Nový název, délka a cena platí jen pro další rezervace: N dostane NB, 90 minut a 1 200 Kč.
- **Důkaz:** Po kroku 2: služba má název NB, 90 minut, 1 200 Kč. Po kroku 3: řádek W ukazuje „13:00–14:00“ a NA a řádek M „10:00–11:00“ a NA; ani jeden neobsahuje NB. Po kroku 4: detail ukazuje NA, 60 min a 800 Kč. Po kroku 5: W je potvrzená. Po kroku 6: detail W pořád ukazuje NA, 60 min a 800 Kč. Databáze: W i M mají NA, 60 minut, 800 Kč, konce 14:00 a 11:00; N má NB, 90 minut, 1 200 Kč a konec 16:30; v přehledu řádek N ukazuje „15:00–16:30“ a NB.

## TC-12-64: Při selhání zápisu auditu se úprava neuloží a po odstranění příčiny se uloží

- **AK:** US-12/AK28
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. R „u nás“ je ve dni D 10:00 až 11:00 s poznámkou `QA poznamka puvodni`. Úprava mění jen poznámku (žádné pravidlo se nekontroluje). Test před prvním odesláním připraví vynucené selhání zápisu auditu.
- **Kroky:**
  1. Test vynutí selhání zápisu auditu o úpravě rezervace R.
  2. Majitelka otevře detail R, změní poznámku na `QA poznamka nova` a klikne na „Uložit změny“.
  3. Test selhání zápisu auditu zruší.
  4. Majitelka klikne na „Uložit změny“ znovu.
- **Očekávaný výsledek:** Po kroku 2 majitelka dostane obecnou chybovou hlášku „Něco se pokazilo. Zkuste to prosím znovu.“ a nic se neuloží: rezervace zůstane přesně taková, jaká byla. Úprava a její audit se ukládají společně. Po kroku 4 se tatáž úprava uloží.
- **Důkaz:** Po kroku 2: R v databázi beze změny (poznámka původní, verze 1, všechna pole), žádný záznam auditu úpravy. Po kroku 4: nová poznámka, verze 2, jeden záznam auditu úpravy.

## TC-12-65: Úprava rezervace, kterou majitelka sama zapsala, se uloží a zapíše oba záznamy do auditu

- **AK:** US-12/AK28
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Služba A, den D, „u nás“, čas 10:00, jedinečné jméno a telefon. Rezervaci M zapíše majitelka formulářem (ne přímo do databáze), aby měla zdroj „majitelka“, kartu klienta a záznam o vzniku.
- **Kroky:**
  1. Majitelka zapíše M formulářem „Zapsat rezervaci“. Skončí na detailu M.
  2. Majitelka na detailu M změní poznámku na `QA poznamka nova` a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Úprava rezervace zapsané majitelkou se uloží stejně jako u rezervace z webu. Rezervace zůstane potvrzená, zapsaná majitelkou a patří dál téže kartě klienta. V auditu jsou záznam o vzniku i záznam o úpravě.
- **Důkaz:** Databáze po kroku 2: M je potvrzená, zdroj majitelka, stejná karta klienta jako po kroku 1, nová poznámka, verze 2; dva záznamy auditu M v tomto pořadí (vznik a úprava).

## TC-12-66: Druhé odeslání původním tlačítkem po upozornění při úpravě se nepovažuje za potvrzení

- **AK:** US-12/AK14
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. R „u nás“ je ve dni D 10:00 až 11:00. Úprava mění čas na 9:15 (porušená je jen mřížka).
- **Kroky:**
  1. Majitelka otevře detail R, změní čas na 09:15 a klikne na „Uložit změny“. Aplikace upozorní na mřížku a nabídne „Přesto uložit“.
  2. Majitelka znovu klikne na původní tlačítko „Uložit změny“ (ne na „Přesto uložit“) a nic nemění.
  3. Majitelka klikne na „Přesto uložit“.
- **Očekávaný výsledek:** Další odeslání bez výslovného potvrzení úpravu neuloží: aplikace upozorní znovu. Uloží až „Přesto uložit“.
- **Důkaz:** Po kroku 2: upozornění na mřížku, R v databázi beze změny (10:00 až 11:00, verze 1), žádný záznam auditu. Po kroku 3: R 9:15 až 10:15, verze 2, jeden záznam auditu úpravy.

## TC-12-67: Rezervace zrušená v jiné záložce: úprava ze starého formuláře se neuloží a detail ukáže zrušenou

- **AK:** US-12/AK32
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená a má dvě záložky A a B téhož prohlížeče. R „u nás“ je ve dni D 10:00 až 11:00 s poznámkou `QA poznamka puvodni`.
- **Kroky:**
  1. Majitelka otevře detail R v záložce A.
  2. Majitelka v záložce B otevře detail R a zruší ji volbou „Ruším já“.
  3. Majitelka v záložce A změní poznámku na `QA poznamka z A` a klikne na „Uložit změny“.
- **Očekávaný výsledek:** Úprava ze zastaralého formuláře u mezitím zrušené rezervace neprojde a nic se nepřepíše. Stránka ukáže aktuální stav: rezervace je zrušená.
- **Důkaz:** Po kroku 2: R je zrušená. Po kroku 3: hláška „Rezervace už je zrušená a nejde upravit.“, detail v záložce A ukazuje zrušenou rezervaci. Databáze: R zůstala zrušená, poznámka původní, verze stejná jako po kroku 2, žádný záznam auditu úpravy.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Navazuje na** `docs/test-cases/US-08-prihlaseni-majitelky.md` (přihlášení), `docs/test-cases/US-10-potvrzeni-a-zruseni.md` (odpověď serveru, zachycení požadavku, tvar auditu, zrušená rezervace, selhání auditu) a `docs/test-cases/US-12-upozorneni-a-potvrzeni-pravidel.md` (dvoukrokové odeslání, překryv, neexistující čas). Hranice pravidel pro klienta (mřížka, uzávěrka, nejzazší termín, pracovní doba, pauza) jsou v US-02, US-03 a US-04. Ruční zápis nové rezervace je v `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`.
- **Přihlášení.** Správné heslo z fixtury `ownerPassword`, fixtura `testOwner`, úklid relace (US-10, Společné, „Přihlášená majitelka“). Přihlášení se tu nezkouší.
- **Data.** Služba A (60 minut, 800 Kč, jedinečný název) a tam, kde je řečeno, služba B (90 minut, 1 200 Kč, jiný jedinečný název). Den D je `firstOpenDayFromDayAfterTomorrow`, D2 je `openDayAfter(D)`, D3 `openDayAfter(D2)`. Výchozí pravidla (mřížka 30, pauza na přesun 30, pauza u nás 0, uzávěrka 18:00, nejzazší termín 90 dní) a rozvrh pondělí až pátek 9:00 až 17:00 si test zapíše (`useRules`, `setWeekday`, `requireOpeningHours` v `support/settings.ts`) a po testu vrátí i při pádu. Upravovaná rezervace R je (pokud není řečeno jinak) čekající, „u nás“, ve dni D 10:00 až 11:00 se službou A, zapsaná přímo do `bookings` (`insertOccupying`; příprava, ne zkoušené chování; `source = web`, `version = 1`, bez záznamu auditu), s jedinečným jménem a telefonem `NNN NNN NNN`. Rezervace „u klienta“ má vždy adresu 5 až 200 znaků. Před zápisem `requireEmptyDays` pro použité dny, jinak `BLOKOVÁNO: v použitém čase je cizí rezervace`.
- **Čas.** Test před první akcí, která volá server, nastaví `serverClock` na dnešek 12:00 v Praze (kde test case neuvádí jinou hodinu) a dny počítá ze stejného „dneška“. Hodiny po nastavení běží dál. Po testu se vrátí fixturou.
- **Jak majitelka upravuje** (`rezervace/[id]/detail-forms.tsx:67-94`, `admin-actions.ts:191-206`, `api.ts:301-406`). Detail `/sprava/rezervace/<id>`. Formulář „Upravit rezervaci“ má pole „Služba“, „Místo“ („u nás“ a „u klienta“), „Den“, „Čas (po 5 minutách)“, „Jméno“, „Telefon“, „Adresa“, „Poznámka“ s uloženými hodnotami a tlačítko „Uložit změny“. Služba v seznamu je ta, ke které rezervace patří (pod uloženým názvem, i když se služba mezitím změnila), a ostatní aktivní služby; službu se stejným názvem jako jiná vybrat podle `value` (ID), ne podle textu. Po uložení ukáže formulář „Uloženo.“ (role `status`) a zůstane na detailu. Texty z `data/` (zdroj `app_src/src/texts/cs.ts`, štítek `kód`).
- **Čekání na odpověď (rozhodnutí 2026-12-12, `useActionState`).** Formulář úpravy je `useActionState` (`detail-forms.tsx:68`), takže „Uloženo.“, upozornění nebo chyba z minulého odeslání zůstávají ve stránce, dokud nedojde nová odpověď. Proto test před každým kliknutím na „Uložit změny“ a „Přesto uložit“ zachytí odpověď právě tohoto odeslání (POST stránky s hlavičkou `next-action`; vzor `submitAndWaitForReply`, `pages/booking-page.ts:230-237`) a hlášku, upozornění i databázi čte až po ní. Platí pro každé odeslání v test casu: i přípravné, v druhé záložce, i úprava služby ve správě služeb (TC-12-40). Hláška z předchozího kroku není výsledek.
- **Upozornění při úpravě (U1 až U3).** Změna času, délky (nová služba) nebo místa projde stejnými pravidly jako zápis; pravidla, která smí majitelka porušit, první odeslání nic neuloží a vrátí upozornění (`api.ts:341-368`). **U1:** změna pole, kliknutí na „Uložit změny“, test čeká na odpověď tohoto odeslání. **U2:** odpověď prvního kroku jako strukturovaný výsledek: HTTP 200, `status` `confirm`, pole `violations` přesně s těmi porušeními, která test case uvádí (celý seznam, žádné další ze šesti kódů `BOOKING_CLOSED`, `TOO_FAR_AHEAD`, `DAY_CLOSED`, `OUTSIDE_HOURS`, `NOT_ON_GRID`, `PAUSE`), neprázdný `fingerprint`; stránka zůstane na detailu a ukáže prvek `violations` (`data-testid`, role `alert`) a „Přesto uložit“; R v databázi beze změny (začátek, konec, `version`, pole) a žádný záznam auditu. **U3:** po „Přesto uložit“ HTTP 200 se `status` `saved` bez přesměrování, stránka ukáže „Uloženo.“ a nové hodnoty. POST z „Uložit změny“ pole `confirm` nenese (`detail-forms.tsx:84-91`). Změna jen jména, telefonu, adresy nebo poznámky pravidla nekontroluje a uloží se rovnou (`api.ts:346`, kód).
- **Jedno porušení na jeden důvod.** Každý test case zapisuje rozvrh a pravidla tak, aby porušil jen pravidlo, které zkouší (`availability.ts:81-126`). Na zavřený den se nekontroluje mřížka ani pracovní doba (`availability.ts:89-99`). Dnešek, minulost a zítřek po uzávěrce dávají týž kód `BOOKING_CLOSED` a týž text (`availability.ts:53-59`, štítek `kód`), test je rozliší situací, ne textem.
- **Uložení úpravy (Ud).** Po uložení řádek `bookings` rezervace R: nové hodnoty podle test casu (začátek a konec v pražském čase počítá test), `version` o 1 vyšší než před úpravou (`bookings/db/repository.ts:175`), `source` beze změny. Právě jeden nový záznam `audit_log` s akcí `booking.updated`, `actor = 'owner'`, `entity_id` = `id` R. Jeho `before` a `after` obsahují jen změněné hodnoty (`api.ts:380-403`, kód): čas jako `startsAt` (ISO UTC), místo jako `location`, služba jako `serviceId`, `serviceName`, `serviceDurationMinutes`, `servicePriceCzk` (hodnoty jako text; při změně služby se podle odpovědi na Q1 uvádí vždy název, délka i cena před a po, TC-12-33) a změněné osobní údaje jen jako výčet názvů `changedPersonal` v `after` (`customerName`, `customerPhone`, `customerAddress`, `note`, v tomto pořadí, oddělené čárkou). Žádná hodnota jména, telefonu, adresy ani poznámky v auditu není (spec L-1, M-11/AK2; databáze to hlídá omezením `audit_log_booking_without_personal_data`). **Výjimka:** když se nic nezměnilo (TC-12-36), aplikace vrátí `saved`, ale `version` zůstane, žádný audit nevznikne a `after` by byl prázdný (`api.ts:400`). Důkaz uložení je databáze, ne hláška.
- **Čtení odpovědi.** Strukturovaný výsledek (`status`, `code`, `violations`, `fingerprint`; typ v `admin-actions.ts:36-56, 61-65, 83-87`), ne podřetězce v těle: kódy a otisk mohou být i v odeslaných hodnotách (`values`). Zápisy `"status":"confirm"` nebo `"code":"STALE"` v Důkazech jsou jen zkratka pro hodnotu pole `status` nebo `code`. Dekodér builder ověří na známých odpovědích (uložení TC-12-21, upozornění, odmítnutí). Odpověď, kterou dekodér nepřečte, je **pád testu**, ne `BLOKOVÁNO`. Každé odeslání v test casu má vlastní zachycený POST a vyhodnocenou odpověď (HTTP 200); test se nespoléhá jen na DOM.
- **Odpověď, která není očekávaná.** Odpověď, která není HTTP 200 nebo nese jiný stav nebo kód, než test case říká (např. `UNEXPECTED`, `FOREIGN_REQUEST`, `NOT_LOGGED_IN`), je pád testu. `BLOKOVÁNO` je jen chybějící prostředí nebo příprava (databáze, cookie, cizí rezervace v použitém čase, pravidlo selhání auditu, které nezabralo, nastavení limitu na telefon, které nejde zapsat).
- **Zachycení a kopie požadavku (vrstva API).** Požadavek akce majitelky vznikne skutečným kliknutím, originál se zachytí a propustí (`page.on('request')`), aby test mohl číst odpověď i reakci stránky; z něj se dělají kopie přes `context.request` (nese přihlášení) s původními hlavičkami `origin`, `next-action` a `content-type` a se změněnými poli v těle.
- **Selhání zápisu auditu (TC-12-64).** Pravidlo do `qa.audit_fail_rules` s akcí `booking.updated` a `entity_id` = `id` R (mechanismus z `docs/decisions.md`, „Vyvolání chyby zápisu auditu“; jako v TC-10-13). Zásah pravidla test doloží nezávisle na aplikaci (vložení záznamu v transakci, kterou vždy vrátí zpět, očekává chybu spouštěče „qa: forced audit_log failure“, `scripts/lib/test-db.mjs:150-157`). Když úprava přes zapnuté pravidlo projde, je výsledek `BLOKOVÁNO`. Pravidlo se maže i při pádu.
- **Úklid.** Rezervace uklízí `testBookings`, služby `testServices` (až po rezervacích), blokace `testBlocks`; záznamy `audit_log` vlastních rezervací (podle `entity_id`) smaže vlastník databáze. Karty klientů, které test vytvořil (TC-12-40 a TC-12-65: zápis M, N), a jejich záznamy `client.created` (podle `entity_id` = `id` karty) smaže test až po rezervacích (`bookings.client_id` odkazuje na kartu cizím klíčem, `migrations/0017_phase7-clients.sql:38`); záznamy `service.updated` služby A smaže test při úklidu služby. Úklid běží i při pádu a jen nad vlastními řádky (podle `id`, jmen, telefonů), nikdy plošně.
- **Pro buildera (pomocníci, které sada zatím nemá, jen pojmenování).** Page object detailu a formuláře „Upravit rezervaci“ (pole, „Uložit změny“, „Přesto uložit“, `violations`, `alert`, `status`), „Zapsat rezervaci“ (`/sprava/rezervace/nova`, TC-12-40, 65), přehledu dne (`booking-row`, řádek `<od>–<do> · <služba> · <místo>`, `admin-section.tsx:120-121`) a správy služeb (`/sprava/sluzby`; patří US-14); fixtura `testOwner`; zachycení akce majitelky, kopie a změna pole (rozšíření `support/replay.ts`); čtení `version`, `source`, `client_id` a konce rezervace (`TestBookings`); čtení záznamů `audit_log` podle `entity_id` v pořadí zápisu (`TestAudit` umí jen počítat `booking.created`); zápis rezervace se zdrojem `owner` a libovolným začátkem, koncem, stavem, místem a telefonem (`insertOccupying` už je, zdroj zatím jen výchozí `web`); „první sobota od pozítří“, čtení `services` pro TC-12-40; úprava služby v databázi (`testServices.edit`), pravidla, rozvrh a hodiny (`useRules`, `setWeekday`, `serverClock`) už sada má.

### TC-12-21

- Kód: `(9:15 − 9:00) % 30 ≠ 0` (`availability.ts:98`), `violations` přesně `["NOT_ON_GRID"]`. U2: R beze změny proti stavu před úpravou. U3: `saved`, R 9:15 až 10:15, `version = 2`, jeden záznam `booking.updated` s `before` `{"startsAt":"<původní začátek>"}` a `after` `{"startsAt":"<nový začátek>"}`.

### TC-12-22

- Dnešní den týdne test otevře 9:00 až 17:00 (`setWeekday`, jinak by se v sobotu a v neděli přidal zavřený den). Kód `BOOKING_CLOSED` (`availability.ts:55`). U3: R dnes 14:00 až 15:00, jeden záznam `booking.updated` s `startsAt` před a po.

### TC-12-23

- Kód `BOOKING_CLOSED`: porovnání `>= 18:00` (`availability.ts:56`). Zítřek test otevře 9:00 až 17:00 (`setWeekday`). Hodiny běží dál po nastavení, proto je test nastaví hned před kliknutím (poslední akce před ním) a po odpovědi hodiny serveru přečte zpět. Část A: první odeslání musí být vyřízeno ještě v minutě 18:00, jinak by pozdní vyhodnocení v 18:01 zakrylo chybu na přesné hranici (např. `>` místo `>=`). Část B: odpověď musí přijít ještě před 18:00, jinak by správně přijatý přesun mohl dostat upozornění. Když hodiny po odpovědi ukážou minutu mimo požadovanou, výsledek je `BLOKOVÁNO: pomalý běh, hranice minuty se minula, zopakovat` (příprava neplatí, není to chyba aplikace); odpověď v požadované minutě s jinou hodnotou než očekávanou je pád. Krok 3 („Přesto uložit“ v části A) časovou hranici nemá.
- U3 u R: `saved`, R zítra 10:00 až 11:00, `version = 2`, jeden záznam `booking.updated`. Část B: `saved` bez předchozího `confirm`, na stránce není `violations` ani „Přesto uložit“, R2 zítra 14:00 až 15:00, `version = 2`, jeden záznam `booking.updated`.

### TC-12-24

- Dny „dnes + 91“ a „dnes + 90“ vzniknou přes `dayFromToday`, jejich dny týdne test otevře 9:00 až 17:00 (`setWeekday`). Kód `TOO_FAR_AHEAD` (`availability.ts:57`: dnů dopředu > 90).

### TC-12-25

- Den S je první sobota od pozítří, test ho výslovně zavře (`setWeekday` s `closed: true`), aby výsledek nezávisel na výchozím rozvrhu. Na zavřeném dni se mřížka ani pracovní doba nekontrolují (`availability.ts:89-99`), proto `violations` přesně `["DAY_CLOSED"]`, text „V tento den podle pracovní doby nepracujete“.

### TC-12-26

- Kód `OUTSIDE_HOURS`: konec 17:30 je po zavření (`availability.ts:106-108`). Rozvrh test ověří přečtením zpět (`requireOpeningHours`). Samotné prodloužení služby spouští kontrolu (`api.ts:341-343`, délka se mění). Krok 4: R3 zapsat na D3 16:00 až 17:00 se službou A; po kroku 4 snímek A zůstává, konec 17:00, `version = 1`, žádný záznam auditu; po kroku 5 snímek B (`service_duration_minutes = 90`), konec 17:30, jeden záznam `booking.updated` se změnou služby.

### TC-12-27

- Mřížku 15 minut zapíše `useRules({ slotIntervalMinutes: 15 })` (při 30 minutách by upozornění vyjmenovalo i `NOT_ON_GRID`, `availability.ts:98`). Kód: `violations` přesně `["PAUSE"]`. Samotná změna místa spouští kontrolu (`api.ts:341-343`; pauza u nás je 0, mezi dvěma masážemi u nás stačí navazující čas, ale masáž u klienta proti Y potřebuje 30 minut a mezera je 0). Po kroku 5 R3 `location = 'client_home'`, adresa, čas beze změny, `version = 2`, jeden záznam `booking.updated` s `before` `{"location":"studio"}` a `after` `{"location":"client_home","changedPersonal":"customerAddress"}`.

### TC-12-28

- Limit rezervací na telefon test nastaví na 2 (`useRules({ maxBookingsPerPhone: 2 })`, `admin-actions.ts:146`), přečte zpět z `booking_rules.max_bookings_per_phone` (`migrations/0011_phase5-phone-limit.sql:1`) a po testu vrátí; když ho nejde zapsat, je to `BLOKOVÁNO`. Dvě rezervace P1 zapsat přímo (zdroj `web`, jiná jména) ve dni D2. Kód: úprava limit nekontroluje (`api.ts:301-406` nevolá `countFutureByPhone`). Odpověď HTTP 200 `saved`, bez `confirm` a bez `PHONE_LIMIT`. Záznam `booking.updated` s `before` `{}` a `after` `{"changedPersonal":"customerPhone"}`.

### TC-12-29

- Chování je z kódu (`api.ts:345-346`, komentář „Only a new time, length or place is checked: a change of the phone keeps a booking the rules no longer allow“); specifikace mlčí. Den S je první sobota od pozítří, výslovně zavřená (`setWeekday` s `closed: true`); R je potvrzená „u nás“ ve dni S 10:15 až 11:15 (zapsaná přímo). Odpovědi `saved` (ne `confirm`), na stránce není `violations`. Po kroku 1: jeden záznam `booking.updated` s `after` `{"changedPersonal":"customerPhone"}`. Po kroku 2: druhý záznam s `before` `{}` a `after` `{"changedPersonal":"note"}`.

### TC-12-30

- Jedinečné hodnoty N1, N2, P1, P2. Čas 11:00 je na mřížce a bez sousedů. Záznam `booking.updated` má `actor = 'owner'`, `before` `{"location":"studio","startsAt":"<původní začátek>"}` a `after` `{"location":"client_home","startsAt":"<nový začátek>","changedPersonal":"customerName,customerPhone,customerAddress,note"}`; v textu záznamu (`before` i `after`) se nevyskytuje N2, P2, adresa ani nová poznámka.

### TC-12-31

- Čas, služba ani místo se nemění, takže se pravidla nekontrolují. Záznam `booking.updated` má `before` `{}` a `after` `{"changedPersonal":"note"}`; v záznamu se nevyskytuje text poznámky.

### TC-12-32

- Kód: změna délky ověřuje pravidla (`api.ts:341-343`), proto je výsledná délka 90 minut v pracovní době (10:00 až 11:30). `before` záznamu `{"serviceName":"<název A>","serviceId":"<id A>","serviceDurationMinutes":"60","servicePriceCzk":"800"}`, `after` se stejnými klíči a hodnotami B (`"90"`, `"1200"`). R: `service_id` = id B, snímek B, konec 11:30 (přepočítá se z nové délky).

### TC-12-33

- Q1 odpověď: vždy název, délka i cena před a po (štítek: odpověď zadavatele). Část 1: `before` `{"serviceName":"<název A>","serviceId":"<id A>","serviceDurationMinutes":"60","servicePriceCzk":"800"}`, `after` `{"serviceName":"<název B2>","serviceId":"<id B2>","serviceDurationMinutes":"60","servicePriceCzk":"800"}`. Část 2 (B3 se stejným názvem jako A, `testServices.create` s týmž názvem; výběr podle `value` = ID): `bookings.service_id` R2 = id B3 a oba záznamy mají všechny čtyři klíče; kód dnes porovnává po klíčích (`api.ts:380-397`), zapíše jen `serviceId`, takže tento test case spadne i v části 2. Oprava „vynechat jen nezměněný název“ by prošla částí 1, ale ne částí 2.

### TC-12-34

- Službu A po zápisu R změní `testServices.edit` (NB, 90, 1 200). Záznam `booking.updated` má `before` `{}` a `after` `{"changedPersonal":"note"}` (žádný klíč služby). Konec R 11:00.

### TC-12-35

- Kód: pravidla se počítají s délkou ze snímku rezervace (`api.ts:323-349`). `saved` (ne `confirm`, ne `SLOT_TAKEN`). Záznam `booking.updated` má `before` `{"startsAt":"<původní>"}`, `after` `{"startsAt":"<nový>"}` (žádný klíč služby).

### TC-12-36

- Část 1 pošle test z kliknutí na „Uložit změny“ bez změny (originál propustit). Část 2 je kopie tohoto požadavku s polem „Telefon“ ve tvaru `+420` a devět číslic téhož čísla (R-06/AK2, `api.ts:266`, `domain/phone.ts:4-6`). Obě odpovědi HTTP 200 se `status` `saved`, ne `confirm`. Kód: obě větve vrací `saved` (`api.ts:400`, `changed: false`), proto je důkaz v databázi: řádek R shodný s původním (`version = 1`), žádný záznam `audit_log` s `entity_id` R.

### TC-12-37

- Kód: úprava s jinou verzí skončí `STALE` (`api.ts:321`); po odmítnutí se stránka znovu vykreslí a formulář ukáže aktuální hodnoty s novou verzí, ne odeslané (`detail-forms.tsx:70-77`, `admin-actions.ts:157, 199`). Po kroku 3: HTTP 200, `status` `error`, `code` `STALE`, alert s textem `STALE` z `data/`, pole „Telefon“ = P2, „Poznámka“ = původní. Krok 3: test začal čekat na odpověď tohoto odeslání v záložce A. Po kroku 4: `saved`, `version = 3`, dva záznamy `booking.updated`.

### TC-12-38

- Kód: zastaralá verze se kontroluje před pravidly času (`api.ts:316-321` před `api.ts:349`), takže odpověď je `STALE`, ne nové upozornění ani uložení. Krok 1: `violations` přesně `["NOT_ON_GRID"]`, test zapamatuje otisk F (`version = 1`). Krok 3: test zachytí POST (`confirm` = F, `version` = 1) a vyhodnotí odpověď: HTTP 200, `error`, `STALE` (ne `confirm`, ne `saved`), alert s textem `STALE`, žádný `violations`; formulář v záložce A nese verzi 2.

### TC-12-39

- Kód: úprava rezervaci z výpočtu vynechává (`api.ts:349`, `exceptId`); bez toho by se 10:30 až 11:30 překrývalo s R samotnou. `saved` (ne `confirm`, ne `SLOT_TAKEN`), záznam `booking.updated` s `startsAt` před a po.

### TC-12-40

- W zapsat přímo (zdroj `web`), M zapsat formulářem „Zapsat rezervaci“ (tatáž příprava jako v US-12 dávce zápisu; bez porušení se uloží rovnou). Správa služeb `/sprava/sluzby`, karta služby A (název NB, délka 90, cena 1200); odpověď úpravy HTTP 200, `saved`; řádek služby v `services` (NB, 90, 1200). Přehled dne `/sprava?pohled=den&den=<D>`, řádky `booking-row` (`<od>–<do> · <služba> · <místo>`): oba obsahují čas konce (W `13:00–14:00`, M `10:00–11:00`, chybný zobrazený konec projde jen bez této kontroly) a „NA“, ne „NB“. Detail `/sprava/rezervace/<id>` s `data-testid="booking-detail"` a názvem služby, délkou a cenou (`detail-section.tsx:40-46`). Potvrzení W tlačítkem „Potvrdit: <jméno>“, odpověď HTTP 200 `saved`, počkat na „potvrzená“. Rezervace N: formulář „Zapsat rezervaci“, služba NB vybraná podle jedinečného názvu, čas 15:00 (na mřížce, v pracovní době); `service_name = 'NB'`, `service_duration_minutes = 90`, `service_price_czk = 1200`, konec 16:30 (dokládá, že nová rezervace nebere natvrdo 60 minut a 800 Kč). Úklid: karty klientů z M a N.

### TC-12-64

- Pravidlo selhání auditu: akce `booking.updated`, `entity_id` = `id` R. Odpověď HTTP 200 se `status` `error` a `code` `UNEXPECTED` (kód: `admin-actions.ts:77-82`, štítek `kód`), alert s obecnou hláškou. R před krokem 1 a po kroku 2: všechna pole a `version = 1`, žádný záznam `booking.updated`. Po kroku 4 (formulář drží odeslané hodnoty, tatáž verze 1): `saved`, `version = 2`, jeden záznam `booking.updated`.

### TC-12-65

- M zapsat formulářem „Zapsat rezervaci“ a z jeho odpovědi (cíl přesměrování) vzít `id`. Po kroku 2: `status = 'confirmed'`, `source = 'owner'`, `client_id` shodné s hodnotou po kroku 1, `version = 2`, záznamy `audit_log` podle `entity_id` v pořadí: `booking.created` (`actor = 'owner'`) a `booking.updated` s `before` `{}` a `after` `{"changedPersonal":"note"}`. Úklid: karta klienta z M.

### TC-12-66

- Kód: tlačítko „Uložit změny“ pole `confirm` neposílá (`detail-forms.tsx:84-91`), takže druhé odeslání vrátí znovu `confirm` s `violations` přesně `["NOT_ON_GRID"]`. Test zachytí POST kroku 2 a ověří, že pole `confirm` v něm není. Krok 3: `saved`, R 9:15 až 10:15, `version = 2`, jeden záznam `booking.updated`.

### TC-12-67

- Kód: u zrušené rezervace má `ALREADY_CANCELLED` přednost před `STALE` (`api.ts:320-321`); zrušení dělá majitelka v záložce B jako v TC-10-11 (detail, „Ruším já“, „Zrušit rezervaci“). Odpověď kroku 3: HTTP 200, `status` `error`, `code` `ALREADY_CANCELLED`. Stránka se po odmítnutí znovu načte (`bookingPages()`, `admin-actions.ts:157, 199`), proto detail ukáže stav „zrušená“; konkrétní text a to, zda se formulář úpravy ještě zobrazí, builder ověří na stránce. Databáze: stav zrušená, `cancelled_by = 'owner'`, poznámka původní, verze stejná jako po kroku 2, žádný `booking.updated`.
