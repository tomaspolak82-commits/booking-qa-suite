# Test casy: Responzivita (úzký a široký displej) a podoba úvodní stránky

Story: TK-07

## Rozsah

- TK-07/AK1
- TK-07/AK2
- TK-07/AK3
- TK-07/AK4
- TK-07/AK5
- TK-07/AK6
- TK-07/AK7
- TK-07/AK16
- TK-07/AK17
- TK-07/AK18
- TK-07/AK19
- TK-07/AK20

## Odloženo

- TK-07/AK8: první dávka `docs/test-cases/TK-07-pristupnost.md`
- TK-07/AK9: první dávka `docs/test-cases/TK-07-pristupnost.md`
- TK-07/AK10: první dávka `docs/test-cases/TK-07-pristupnost.md`
- TK-07/AK11: první dávka `docs/test-cases/TK-07-pristupnost.md`
- TK-07/AK12: první dávka `docs/test-cases/TK-07-pristupnost.md`
- TK-07/AK13: první dávka `docs/test-cases/TK-07-pristupnost.md`
- TK-07/AK14: první dávka `docs/test-cases/TK-07-pristupnost.md`
- TK-07/AK15: první dávka `docs/test-cases/TK-07-pristupnost.md`

## Otázky pro zadavatele

Žádné.

## TC-07-81: Stránky klienta na šířce 360 px nemají vodorovný posuvník

- **AK:** TK-07/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Okno je široké 360 px. Test si připraví vlastní zapnutou službu a vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) s volnými časy. Klient vybírá tuto službu a tento den.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Test zkontroluje, jestli jde stránka posunout do strany.
  3. Klient vybere místo „U nás“ a klikne na „Zobrazit volné časy“.
  4. Test zkontroluje to samé.
  5. Klient vybere místo „U vás doma“ a klikne na „Zobrazit volné časy“.
  6. Test zkontroluje to samé.
  7. Klient otevře adresu, která neexistuje.
  8. Test zkontroluje to samé.
- **Očekávaný výsledek:** Stránka se nedá posunout do strany v žádném z kroků.
- **Důkaz:** Měření v prohlížeči: šířka obsahu stránky není větší než šířka okna.

## TC-07-82: Stránky správy na šířce 360 px nemají vodorovný posuvník

- **AK:** TK-07/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Okno je široké 360 px. Majitelka zatím není přihlášená. Test si připraví vlastní čekající rezervaci na den D (první otevřený den od pozítří), vlastního klienta s kartou a vlastní záznam v auditu.
- **Kroky:**
  1. Někdo bez přihlášení otevře správu. Ukáže se přihlášení.
  2. Test zkontroluje, jestli jde stránka posunout do strany.
  3. Majitelka se přihlásí. Ukáže se přehled týdne.
  4. Test zkontroluje to samé.
  5. Majitelka otevře přehled dne D.
  6. Test zkontroluje to samé.
  7. Majitelka otevře další stránky správy jednu po druhé: Zapsat rezervaci, detail rezervace, Blokace, Zrušit dny, Klienti, karta klienta, Audit, Služby, Nastavení.
  8. Na každé z nich test zkontroluje to samé.
- **Očekávaný výsledek:** Žádná stránka správy se nedá posunout do strany.
- **Důkaz:** Měření v prohlížeči: šířka obsahu stránky není větší než šířka okna. Test vypíše seznam projitých stránek.

## TC-07-83: Široký výpis auditu se posouvá jen uvnitř svého rámečku

- **AK:** TK-07/AK1
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Test si připraví vlastní čekající rezervaci s jedinečným jménem a majitelka ji potvrdí, aby v auditu byl záznam vlastní rezervace testu s údaji změny. Výpis auditu se stránkuje po 50 záznamech a nemaže se nikdy, proto test hledá jen svůj záznam.
- **Kroky:**
  1. Majitelka otevře Audit na šířce 360 px a ve výpisu najde záznam své rezervace.
  2. Test zkontroluje, jestli jde stránka posunout do strany.
  3. Test zkontroluje, že údaje jejího záznamu (čas, kdo, co, jméno rezervace a změna) jsou na stránce vidět.
  4. Majitelka otevře Audit na šířce 700 px a znovu najde záznam své rezervace.
  5. Test zkontroluje, jestli jde stránka posunout do strany.
  6. Test zkontroluje, jestli se výpis posouvá uvnitř svého rámečku.
- **Očekávaný výsledek:** Na šířce 360 px stránka nejde posunout do strany a údaje záznamu vlastní rezervace jsou vidět. Na šířce 700 px stránka také nejde posunout do strany. Výpis je na šířce 700 px širší než okno a posouvá se uvnitř rámečku „Audit“.
- **Důkaz:** Měření v prohlížeči: stránka je v obou krocích stejně široká jako okno. Řádek vlastní rezervace obsahuje její jméno a údaje změny. Rámeček výpisu má na 700 px vlastní posuv (jeho obsah je širší než rámeček).

## TC-07-84: Dlouhé jméno bez mezer nerozšíří stránku na šířce 360 px

- **AK:** TK-07/AK1
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Okno je široké 360 px. Majitelka je přihlášená. Na den D (první otevřený den od pozítří) je čekající rezervace, jejíž jméno má 100 znaků bez mezer a poznámka 500 znaků bez mezer. Test rezervaci založí tak, aby k ní vznikl záznam auditu „Nová rezervace“ (např. ji odešle jako klient formulářem). Jméno klienta se do změny záznamu neukládá; v řádku auditu je jako odkaz za názvem akce.
- **Kroky:**
  1. Majitelka otevře přehled dne D.
  2. Test zkontroluje, jestli jde stránka posunout do strany.
  3. Majitelka otevře detail té rezervace.
  4. Test zkontroluje to samé.
  5. Majitelka otevře Audit s filtrem na ID té rezervace.
  6. Test zkontroluje to samé.
- **Očekávaný výsledek:** Žádná z těch stránek se nedá posunout do strany. Jméno se zalomí a je vidět celé, v řádku auditu jako odkaz.
- **Důkaz:** Měření v prohlížeči: šířka stránky není větší než okno a celý text jména je v textu stránky.

## TC-07-85: Potvrzení rezervace a chybové hlášky na šířce 360 px nemají vodorovný posuvník

- **AK:** TK-07/AK1
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Okno je široké 360 px. Majitelka je přihlášená. Test si připraví vlastní zapnutou službu a vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) s volnými časy. Klient vybírá tuto službu a tento den. Změna délky v kroku 8 se dělá na této vlastní službě.
- **Kroky:**
  1. Klient vybere místo „U nás“ a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas, napíše platné jméno a telefon „123“ a odešle formulář.
  3. Ukáže se hláška „Telefon napište jako 9 číslic, například 777 123 456, případně s +420 na začátku.“
  4. Test zkontroluje, jestli jde stránka posunout do strany.
  5. Klient opraví telefon a odešle formulář.
  6. Ukáže se potvrzení.
  7. Test zkontroluje to samé.
  8. Majitelka otevře správu služeb, u služby změní délku na 17 minut a klikne na „Uložit změny“.
  9. Ukáže se hláška „Některá hodnota je mimo povolený rozsah nebo chybí. Zkontrolujte prosím vyplněná pole.“
  10. Test zkontroluje to samé.
- **Očekávaný výsledek:** V krocích 4, 7 a 10 se stránka nedá posunout do strany. Hlášky a potvrzení jsou celé vidět.
- **Důkaz:** Měření v prohlížeči: šířka stránky není větší než okno. Databáze: rezervace z kroku 5 existuje, služba z kroku 8 má původní délku.

## TC-07-86: Ovládací prvky klienta na šířce 360 px jsou dost velké

- **AK:** TK-07/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Okno je široké 360 px. Test si připraví vlastní zapnutou službu a vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) s volnými časy. Klient vybírá tuto službu a tento den. Test si vymyslí jméno a telefon klienta.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Test změří všechny viditelné ovládací prvky: tlačítka, odkazy, pole, výběry a přepínače.
  3. Klient vybere místo „U vás doma“ a klikne na „Zobrazit volné časy“.
  4. Test změří všechny viditelné ovládací prvky znovu, včetně časů a polí formuláře.
  5. Klient vyplní a odešle platnou rezervaci „U nás“. Ukáže se potvrzení.
  6. Test změří všechny viditelné ovládací prvky na potvrzení (včetně odkazu na telefon).
  7. Klient otevře adresu, která neexistuje.
  8. Test změří všechny viditelné ovládací prvky na stránce „nenalezeno“.
- **Očekávaný výsledek:** Každý ovládací prvek je velký aspoň 24 × 24 px. Tlačítka a volby klienta (místo, čas, výběry, pole) jsou vysoké aspoň 44 px.
- **Důkaz:** Měření v prohlížeči: seznam změřených prvků s rozměry u každé stránky (úvodní stránka, oba formuláře, potvrzení, „nenalezeno“). Žádný není menší, než AK dovoluje. Test vypíše počet změřených prvků. Databáze: rezervace s tímto jménem existuje (potvrzení v kroku 5 bylo skutečné).

## TC-07-87: Ovládací prvky správy na šířce 360 px jsou dost velké

- **AK:** TK-07/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Okno je široké 360 px. Majitelka zatím není přihlášená. Test si připraví vlastní čekající rezervaci na den D (první otevřený den od pozítří), vlastního klienta s kartou a vlastní záznam v auditu.
- **Kroky:**
  1. Někdo bez přihlášení otevře správu. Ukáže se přihlášení.
  2. Test změří všechny viditelné ovládací prvky.
  3. Majitelka se přihlásí. Ukáže se přehled týdne.
  4. Test změří všechny viditelné ovládací prvky.
  5. Majitelka otevře přehled dne D.
  6. Test změří všechny viditelné ovládací prvky.
  7. Majitelka otevře postupně Zapsat rezervaci, detail rezervace, Blokace, Zrušit dny, Klienti, kartu klienta, Audit, Služby a Nastavení.
  8. Na každé stránce test změří všechny viditelné ovládací prvky.
- **Očekávaný výsledek:** Každý ovládací prvek správy je velký aspoň 24 × 24 px. To platí i pro malé prvky: zaškrtávací políčka, pole data a času a odkazy v seznamech.
- **Důkaz:** Měření v prohlížeči: seznam změřených prvků s rozměry u každé stránky. Žádný není menší než 24 × 24 px.

## TC-07-88: Klient dokončí rezervaci na šířce 360 px i 1280 px

- **AK:** TK-07/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Test si připraví vlastní zapnutou službu a vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) s aspoň dvěma volnými časy. Klient vybírá tuto službu a tento den. Test si vymyslí dvě různá jména a dva různé telefony.
- **Kroky:**
  1. Test nastaví šířku okna na 360 px.
  2. Klient otevře úvodní stránku.
  3. Klient vybere službu, den D, místo „U nás“ a klikne na „Zobrazit volné časy“.
  4. Klient vybere první volný čas, vyplní první jméno a první telefon a klikne na „Odeslat rezervaci“.
  5. Ukáže se potvrzení.
  6. Test nastaví šířku okna na 1280 px.
  7. Klient znovu otevře úvodní stránku.
  8. Klient vybere službu, den D, místo „U nás“ a klikne na „Zobrazit volné časy“.
  9. Klient vybere jiný volný čas, vyplní druhé jméno a druhý telefon a klikne na „Odeslat rezervaci“.
  10. Ukáže se potvrzení.
- **Očekávaný výsledek:** Rezervace se dokončí na obou šířkách. V krocích 5 a 10 je vidět potvrzení se zadaným jménem a vybraným časem.
- **Důkaz:** Databáze: dvě rezervace, každá se svým jménem, telefonem a časem, obě čekají na potvrzení. Potvrzení na obrazovce odpovídá uloženým údajům.

## TC-07-89: Majitelka potvrdí čekající rezervaci z lišty na šířce 360 px i 1280 px

- **AK:** TK-07/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Test si připraví vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) a na něm dvě vlastní čekající rezervace A a B s různými jmény a časy.
- **Kroky:**
  1. Test nastaví šířku okna na 360 px.
  2. Majitelka otevře přehled dne D.
  3. Majitelka v liště čekajících najde rezervaci A a klikne na její „Potvrdit“.
  4. Test nastaví šířku okna na 1280 px.
  5. Majitelka znovu otevře přehled dne D.
  6. Majitelka v liště čekajících najde rezervaci B a klikne na její „Potvrdit“.
- **Očekávaný výsledek:** Po kroku 3 rezervace A z lišty zmizí a v přehledu dne D je potvrzená. Rezervace B je pořád čekající. Po kroku 6 rezervace B z lišty zmizí a v přehledu je také potvrzená.
- **Důkaz:** Databáze: po kroku 3 je A potvrzená a B čekající, po kroku 6 jsou obě potvrzené. Pohled majitelky: řádek rezervace v přehledu ukazuje slovo „potvrzená“.

## TC-07-90: Majitelka změní telefon v detailu rezervace na šířce 360 px i 1280 px

- **AK:** TK-07/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Test si připraví vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) a na něm dvě vlastní rezervace A a B s různými jmény a telefony, v časech, které splňují pravidla rezervací.
- **Kroky:**
  1. Test nastaví šířku okna na 360 px.
  2. Majitelka otevře detail rezervace A.
  3. Majitelka změní telefon na nový a klikne na „Uložit změny“.
  4. Majitelka detail rezervace A znovu otevře.
  5. Test nastaví šířku okna na 1280 px.
  6. Majitelka otevře detail rezervace B.
  7. Majitelka změní telefon na nový a klikne na „Uložit změny“.
  8. Majitelka detail rezervace B znovu otevře.
- **Očekávaný výsledek:** Po krocích 3 a 7 se ukáže „Uloženo.“. V krocích 4 a 8 detail ukazuje nový telefon. Ostatní údaje rezervací se nezměnily.
- **Důkaz:** Databáze: telefon rezervací A a B je nový, jméno, čas a stav beze změny. Pohled majitelky: po novém načtení detail A (krok 4) i detail B (krok 8) ukazuje nový telefon; hláška „Uloženo.“ byla vidět po krocích 3 a 7.

## TC-07-91: Majitelka zapíše ruční rezervaci na šířce 360 px i 1280 px

- **AK:** TK-07/AK6
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Je zapnutá služba, kterou si test připravil. Den D je první otevřený den od pozítří a má dva volné časy, které splňují pravidla rezervací. Test si vymyslí dvě různá jména a telefony.
- **Kroky:**
  1. Test nastaví šířku okna na 360 px.
  2. Majitelka otevře Zapsat rezervaci.
  3. Majitelka vyplní službu, místo „U nás“, den D, první čas, první jméno a první telefon a klikne na „Zapsat rezervaci“.
  4. Majitelka otevře přehled dne D.
  5. Test nastaví šířku okna na 1280 px.
  6. Majitelka otevře Zapsat rezervaci.
  7. Majitelka vyplní službu, místo „U nás“, den D, druhý čas, druhé jméno a druhý telefon a klikne na „Zapsat rezervaci“.
  8. Majitelka otevře přehled dne D.
- **Očekávaný výsledek:** Po kroku 3 a 7 se otevře detail nové rezervace. V přehledu dne D v krocích 4 a 8 je rezervace vidět a je potvrzená.
- **Důkaz:** Databáze: dvě rezervace, každá se svými údaji, obě potvrzené. Pohled majitelky: řádek každé rezervace v přehledu ukazuje slovo „potvrzená“.

## TC-07-92: Majitelka změní telefon na kartě klienta na šířce 360 px i 1280 px

- **AK:** TK-07/AK7
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Existují dvě karty klientů K1 a K2 s různými jmény a telefony.
- **Kroky:**
  1. Test nastaví šířku okna na 360 px.
  2. Majitelka otevře kartu K1.
  3. Majitelka změní telefon na nový a klikne na „Uložit kontakty“.
  4. Majitelka kartu K1 znovu otevře.
  5. Test nastaví šířku okna na 1280 px.
  6. Majitelka otevře kartu K2.
  7. Majitelka změní telefon na nový a klikne na „Uložit kontakty“.
  8. Majitelka kartu K2 znovu otevře.
- **Očekávaný výsledek:** Po krocích 3 a 7 se ukáže „Uloženo.“. V krocích 4 a 8 karta ukazuje nový telefon. Jméno a adresa se nezměnily.
- **Důkaz:** Databáze: telefon karet K1 a K2 je nový, jméno beze změny. Pohled majitelky: po novém načtení karta K1 (krok 4) i karta K2 (krok 8) ukazuje nový telefon.

## TC-07-93: Bílý text v pásu úvodní stránky má dost kontrastu i nad bílým bodem fotky

- **AK:** TK-07/AK16
- **Typ:** hraniční
- **Vrstva:** E2E, kód
- **Předpoklady:** Aplikace běží.
- **Kroky:**
  1. Klient otevře úvodní stránku na šířce 1280 px.
  2. Test přečte barvu nadpisu a podtitulu v pásu.
  3. Test přečte barvu a průhlednost ztmavení, které leží přes fotku.
  4. Test spočítá, jakou barvu dá ztmavení nad čistě bílým bodem (#FFFFFF).
  5. Test spočítá kontrast nadpisu a podtitulu proti této barvě.
  6. Test zopakuje kroky 1 až 5 na šířce 360 px.
- **Očekávaný výsledek:** Nadpis i podtitul mají proti barvě ztmavení nad bílým bodem kontrast aspoň 4,5 : 1 na obou šířkách.
- **Důkaz:** Měření v prohlížeči: přečtené barvy, spočítaná barva pod ztmavením a dva poměry kontrastu na každé šířce.

## TC-07-94: Fotka pásu je jen ozdoba a fotka služby má popis

- **AK:** TK-07/AK17
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Je zapnutá aspoň jedna služba.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Test najde fotku v pásu nahoře a přečte její popis.
  3. Test najde fotku u služby a přečte její popis.
  4. Test se zeptá, jaké obrázky vidí čtečka obrazovky.
- **Očekávaný výsledek:** Fotka v pásu má popis prázdný (je to ozdoba). Fotka služby má popis neprázdný a srozumitelný. Čtečka obrazovky vidí jen fotku služby.
- **Důkaz:** Fotka v pásu má atribut popisu a je prázdný (ne chybějící). Popis fotky služby je neprázdný. V seznamu obrázků podle role je jen fotka služby.

## TC-07-95: Úvodní stránka na šířce 1280 px má pás nahoře a službu vlevo od formuláře

- **AK:** TK-07/AK18
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Okno je široké 1280 px. Test si připraví vlastní zapnutou službu a vlastní volný den D (první otevřený den od pozítří bez cizích rezervací) s volnými časy. Klient vybírá tuto službu a tento den.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Klient vybere místo „U nás“ a klikne na „Zobrazit volné časy“.
  3. Test změří polohu pásu, nadpisu, podtitulu, služby a formuláře.
  4. Test hledá na stránce nadpis „Proč si vybrat právě nás“.
- **Očekávaný výsledek:** Nahoře je pás s fotkou, nadpisem a podtitulem. Pod ním je služba vlevo a formulář vpravo, vedle sebe. Sekce „Proč si vybrat právě nás“ na stránce není.
- **Důkaz:** Měření v prohlížeči: pás je nad službou i formulářem, služba je celá vlevo od formuláře a oba začínají zhruba ve stejné výšce. Nadpis „Proč si vybrat právě nás“ se na stránce nenajde.

## TC-07-96: Všechny fotky se načtou z adresy aplikace

- **AK:** TK-07/AK19
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Okno je široké 1280 px a vysoké 720 px. Prohlížeč začíná bez uložených souborů. Je zapnutá aspoň jedna služba.
- **Kroky:**
  1. Test začne zaznamenávat všechny požadavky, které stránka pošle.
  2. Klient otevře úvodní stránku a počká, až jsou obě fotky vidět (fotku služby případně přiveze do okna).
  3. Test projde zaznamenané požadavky na obrázky.
- **Očekávaný výsledek:** Načetly se obě fotky (pás a služba). Každá přišla z adresy aplikace. Žádná fotka nepřišla z cizího serveru.
- **Důkaz:** Seznam adres požadavků na obrázky: aspoň dvě fotky, všechny na stejné adrese jako aplikace. Adresy fotek v kódu stránky také míří na aplikaci.

## TC-07-97: U každé fotky v aplikaci je v dokumentu rozhodnutí zdroj a licence

- **AK:** TK-07/AK20
- **Typ:** pozitivní
- **Vrstva:** ruční
- **Předpoklady:** Máš složku aplikace a její dokument s rozhodnutími (`decisions.md`).
- **Kroky:**
  1. Otevři složku s fotkami aplikace a vypiš názvy souborů.
  2. Otevři dokument s rozhodnutími aplikace.
  3. U každé fotky najdi zápis s jejím názvem.
  4. U každého zápisu zkontroluj, že je v něm zdroj (odkaz, odkud fotka pochází).
  5. U každého zápisu zkontroluj, že je v něm licence.
- **Očekávaný výsledek:** U každé fotky ve složce je zápis se zdrojem a licencí. Žádná fotka nechybí.
- **Důkaz:** Záznam ruční kontroly: seznam fotek, u každé zdroj a licence, datum a výsledek. Důvod vrstvy je v oddílu Pro automatizaci.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Kód aplikace a adresy stránek.** Jako v první dávce, `docs/test-cases/TK-07-pristupnost.md`, oddíl Pro automatizaci, Společné; platí tam i pravidlo pro přihlášení, data, lokátory a čekání. Vzhled je v `app_src/src/app/globals.css`, úvodní stránka `page.tsx` a `booking-section.tsx`.
- **Okno.** Výchozí je 1280 × 720. Šířku 360 nastavit v testu přes `page.setViewportSize`; změnu šířky pak následuje nové načtení stránky (`goto`), aby se nezkoumal stav z jiné šířky. Na výšce okna nezáleží (např. 800).
- **Čekání na odpověď serverové akce.** Formuláře klienta i správy používají `useActionState`, takže hláška z minulého odeslání (chyba, „Uloženo.“) zůstává ve stránce do nové odpovědi. Před každým kliknutím na odeslání (TC-07-85, 88 až 92) test zachytí odpověď serverové akce (vzor `submitAndWaitForReply` v `pages/booking-page.ts`) a hlášku, posuvník i databázi čte až po ní.
- **Místo „U vás doma“.** Popisek volby je „U vás doma (přijedeme za vámi)“ (`app_src/src/texts/cs.ts:27`); volit podle začátku názvu, ne přesnou shodou.
- **Vodorovný posuvník (TC-07-81 až 85).** Měřit `document.documentElement.scrollWidth <= window.innerWidth` (a stejně `document.body.scrollWidth`). Test vypíše šířku obsahu u každé stránky.
- **Stejné pomocníky jako jiné dávky.** Potvrzení, úprava, ruční zápis a karta klienta mají své lokátory v dávkách US-10, US-12, US-09 (`docs/test-cases/US-10-potvrzeni-a-zruseni.md`, `docs/test-cases/US-12-uprava-existujici-rezervace.md`, `docs/test-cases/US-12-rucni-zapis-nove-rezervace.md`, `docs/test-cases/US-09-prehled-rezervaci.md`). TK-07 jen mění šířku okna, ne rozsah chování; tyto dávky ověřují pravidla a hranice.
- **Zápis karty klienta a záznamu auditu.** `support/clients.ts` umí jen jedinečné jméno a telefon. Zápis karty do databáze (tabulka klientů, sloupce ověřit v migracích aplikace `app_src/migrations/`) je nový pomocník. Karta jde vyrobit i potvrzením rezervace s volbou „nový klient“. Záznam auditu jde vyrobit akcí majitelky (např. potvrzením rezervace).

### TC-07-81 až 85

- TC-07-81: stránky a stavy jsou v první dávce (TC-07-61): `/`, `?misto=studio`, `?misto=client_home`, neexistující adresa. Služba a den jsou vlastní testu (první dávka, Společné, „Vlastní služba a vlastní den“). Při měření nesmí být zbytek stránky skrytý pod animací (aplikace žádné nemá).
- TC-07-82: stejný seznam stránek a příprava dat jako v TC-07-63. Na šířce 360 px se přehled dne a seznamy rozvrhují pod sebe; kontrola je jen posuvník stránky.
- TC-07-83: na šířce 360 px se výpis mění v karty (`globals.css:313-345`, `@media (width < 40rem)`, v prohlížeči 640 px), takže rámeček se zde nepoužije; AK to připouští („smí se posouvat jen v rámečku“). Aby šla zkoušet i funkce rámečku, je šířka 700 px navíc: tam je výpis tabulka s minimální šířkou (`audit-section.tsx:155`, `sm:min-w-176`, asi 44 rem) širší než okno, takže se má posouvat rámeček `role="region"` s názvem „Audit“ (`audit-section.tsx:154`, `overflow-x-auto`, `tabIndex=0`), ne stránka. Šířka 700 px není v AK; AK mluví jen o 360 px. Rámeček se pozná podle role `region` a názvu; test porovná `scrollWidth` a `clientWidth` rámečku.
  - **Vlastní záznam.** Výpis auditu se stránkuje po 50 záznamech, nejnovější první (`app_src/src/modules/audit/contracts.ts:42`, `AUDIT_PAGE_SIZE`), a auditní log se nemaže nikdy, takže záznamů při běhu přibývá a „všechny záznamy“ nejsou ověřitelné. Test proto ověřuje jen svůj záznam: vyrobí si rezervaci, majitelka ji potvrdí (záznam auditu vznikne akcí, jak je ve Společném) a Audit otevře s filtrem na tuto rezervaci (`/sprava/audit?rezervace=<id>`; filtr `rezervace` čte `audit-section.tsx:81`, políčko `audit-section.tsx:143`). Údaje záznamu: řádek `data-testid="audit-row"` s odkazem se jménem rezervace (`audit-section.tsx:38`) a řádky změny; číst z textu řádku, ne počítat řádky výpisu.
- TC-07-84: záznam auditu „Nová rezervace“ vzniká při odeslání rezervace klientem (`app_src/src/modules/bookings/api.ts:203-209`); změna (`after`) obsahuje jen stav, službu, začátek a místo, jméno klienta v ní není („No personal data of the client“, ř. 208). Jméno je v řádku auditu jen jako odkaz za názvem akce (`audit-section.tsx:38`). Rezervaci proto vyrobit odesláním formuláře klientem (jméno o 100 znacích bez mezer je limit pole `maxLength=100`, poznámka 500 znaků se zadá ve formuláři), ne vložením do databáze. Přenos dlouhého slova řeší `overflow-wrap: break-word` na `body` (`globals.css:55`); u prvků ve flexu nebo mřížce to nemusí stačit, proto TC. Ověřit, že celé jméno je v textu stránky (`toContainText`) a že stránka není širší než okno.
- TC-07-85: chyba telefonu „123“ je `INVALID_PHONE`; délka služby 17 je `INVALID_INPUT` správy (viz první dávka, TC-07-64 a 65). Služba, na které se délka mění, je vlastní služba testu (ne první z nabídky). Rezervaci a službu po testu uklidit jako dosud.

### TC-07-86 a 87

- **Co se měří.** Každý viditelný prvek z `button`, `a[href]`, `input` (kromě `type="hidden"`), `select`, `textarea`, `[role="button"]` a prvků s `tabindex` (na správě kromě oblasti výpisu auditu, `tabIndex=0` je tam jen kvůli klávesnici, rámeček je velký; vypsat ji jako výjimku). Rozměry z `locator.boundingBox()` (vrací `null`, když prvek není vidět, takové se přeskočí a vypíší; ověřeno v dokumentaci Playwrightu přes Context7).
- **Volby klienta.** U přepínačů (místo, čas) se měří i rámeček popisku kolem nich (`fieldset > label`), protože klik na popisek volí a výška řádku je 2,75 rem (asi 49,5 px, `globals.css:235-243`). Samotné kolečko je 1,375 rem (asi 24,75 px) a musí splnit 24 × 24.
- **Tlačítka a pole klienta:** „Zobrazit volné časy“, „Odeslat rezervaci“, výběr služby a dne, pole jména, telefonu, adresy a poznámky (`min-height: 2.75rem`, `globals.css:187-199, 248-260`). Poznámka: odkaz na telefon uvnitř věty (`tel:`) je podle WCAG 2.5.8 z velikosti vyjmutý, ale AK říká „každý prvek“; test ho změří a kdyby byl pod 24 px, je to nález pro Tomáše, ne důvod test změkčit.
- **Stránky v TC-07-86 a 87.** Klient: úvodní stránka, formulář „U vás doma“ (časy a pole), potvrzení po odeslání (rezervace „U nás“ s vlastními daty, jedinečné jméno a telefon, skutečný ALTCHA, úklid jako v US-05; na potvrzení je odkaz na telefon `tel:`) a neexistující adresa. Správa: seznam jako v TC-07-63 v první dávce (`docs/test-cases/TK-07-pristupnost.md`), tedy včetně přihlášení (před přihlášením) a přehledu týdne.
- **Správa.** Malé prvky: zaškrtávátka „Zavřeno“ v Nastavení, pole data a času, odkazy v seznamech (`li > a` má minimálně 1,75 rem, `globals.css:145-151`), tlačítka v liště a v řádcích rezervací.
- Test vypíše počet změřených prvků, aby měření s nulou prvků nevypadalo jako úspěch.

### TC-07-88 až 92

- **Postup šířek.** Po `setViewportSize` vždy nové `goto` stránky (nebo `reload`), aby se nepoužil stav z předchozí šířky. Každá část má vlastní data (vlastní jméno, telefon, rezervace či karta), ostatní kroky jsou stejné jako v dávkách o chování (US-05, US-10, US-12, US-16).
- TC-07-88: dva různé časy (druhá část vybírá jiný než první, aby se rezervace nepřekryly a obě se uložily). Skutečný widget ALTCHA, vlastní `x-forwarded-for`, čekání na potvrzení (`data-testid="confirmation"`), jako v dávkách US-05. Důkaz uložení je databáze: obě rezervace podle jedinečných jmen.
- TC-07-89: lišta čekajících je oblast s názvem „Čeká na potvrzení“ a řádky `data-testid="pending-row"` (`admin-section.tsx:65-76`); tlačítko má přístupný název `Potvrdit: <jméno>`. Výběr klienta „Klient“ je u rezervace bez shody předvolený na „Nový klient“, takže stačí jedno kliknutí. Přehled dne D se otevírá adresou `/sprava?pohled=den&den=<den>`, aby den D byl na stránce i když není v aktuálním týdnu. Zmizení z lišty: čekat na `toHaveCount(0)` u řádku podle jména.
- TC-07-90: formulář úpravy je oblast „Upravit rezervaci“ (`detail-forms.tsx:77`), pole „Telefon“, tlačítko „Uložit změny“. Zbývající pole musí zůstat platná, aby se neukázalo upozornění na porušení pravidel (`confirm`): časy na mřížce, v pracovní době, v otevřený den. Stav „Uloženo.“ je `role="status"`. Nový telefon v platném tvaru (jedinečný z `uniquePhone`); porovnání v databázi v té podobě, v jaké aplikace telefon ukládá (podle dávek US-05).
- TC-07-91: formulář je oblast „Zapsat rezervaci“ (`manual-form.tsx:28`). Místo se musí zvolit (žádné není předvolené, `booking-fields.tsx`); „Klient“ je předvolený na „Nový klient“. Datum `YYYY-MM-DD` do pole typu date, čas `HH:MM` po 5 minutách do pole typu time. Po uložení akce přesměruje na detail (`admin-actions.ts:232`), pak otevřít přehled dne D (viz TC-07-89). Dva časy volit podle pravidel rezervací a mezer (US-04), aby nepřišlo upozornění.
- TC-07-92: karta klienta `/sprava/klienti/<id>`; formulář „Kontakty“, pole „Telefon“, tlačítko „Uložit kontakty“ (`card-forms.tsx:23-43`; texty `cs.ts:207-212`). Po „Uloženo.“ stránku načíst znovu a přečíst hodnotu pole. Karta se vyrábí v databázi; pomocník chybí (viz Společné).

### TC-07-93

- **Vrstva.** AK16 má štítek `kód` (výpočet z hodnot). Sada nesmí číst zdrojové soubory, proto test čte skutečné hodnoty v prohlížeči: barvu `h1` a `p` v `header[data-look="hero"]` a `getComputedStyle(hlavička, '::before').backgroundColor`. Ztmavení je `color-mix(in srgb, var(--color-night) var(--hero-shade), transparent)` (`globals.css:388-394`, `--hero-shade: 72%`); prohlížeč ho vrátí jako `rgba(...)` nebo `color(srgb ...)`, test musí zvládnout oba tvary. Barva pod ztmavením nad bílým bodem je `alpha × ztmavení + (1 − alpha) × bílá`; kontrast se počítá vzorcem WCAG. Orientační ruční výpočet z hodnot v kódu dává asi 6 : 1 (není ověřeno skriptem, není to očekávání testu, jen kontrola rozumnosti).
- Nadpis i podtitul jsou bílé (`color: var(--color-paper)` na pásu, `globals.css:382-387`); test přečte jejich skutečnou barvu, ne předpoklad.

### TC-07-94 a 95

- TC-07-94: fotka pásu je `<img alt="">` uvnitř `header[data-look="hero"]` (`page.tsx:15`), fotka služby je v sekci „Služba“ (`booking-section.tsx:39`) s popisem z `texts.app.servicePhoto` (`cs.ts:9`, štítek `kód`; test nepožaduje přesné znění, jen neprázdný popis). `getByRole('img')` obrázky s prázdným popisem nevrací, což je přesně to, co test ověřuje. Atribut `alt` pásu číst přes `getAttribute('alt')` a rozlišit `""` od `null` (chybějící).
- TC-07-95: polohy z `boundingBox()`. Pás: `header[data-look="hero"]`; služba a formulář jsou dvě sekce v `main[data-look="client"]` (`booking-section.tsx:38, 53`), na 1280 px jsou ve dvousloupcové mřížce (`globals.css:464-471`, od 56 rem, v prohlížeči 896 px). Test: spodní okraj pásu ≤ horní okraj obou sekcí, pravý okraj sekce služby ≤ levý okraj sekce formuláře, horní okraje obou sekcí se liší jen o pár pixelů. Texty nadpisu a podtitulu test nezapisuje natvrdo (AK je neuvádí). „Proč si vybrat právě nás“: `getByText(..., { exact: false })` musí dát 0; hledá se v celé stránce včetně skrytého textu.

### TC-07-96

- Záznam před prvním `goto`: `page.on('request')` a `request.resourceType() === 'image'` (ověřeno v dokumentaci Playwrightu přes Context7). Next.js obsluhuje fotky přes `/_next/image?url=...` na adrese aplikace; hostitel každého požadavku se porovná s hostitelem `baseURL`. Prohlížeč musí začít bez mezipaměti (nový kontext testu). Počet obrázků musí být aspoň 2, jinak test nic nedokázal. Navíc se z `img.currentSrc` ověří, že míří na aplikaci.

### TC-07-97

- **Který dokument.** Spec N-5/AK2 patří aplikaci a mluví o `decisions.md` aplikace: `app_src/docs/decisions.md` (zápis o fotkách je tam v tabulce rozhodnutí z 2026-11-11: oba soubory v `app_src/src/app/photos/` mají odkaz na Unsplash a licenci Unsplash License; u pásu je poznámka, že autor se ověřit nepodařilo; licence uvedení autora nevyžaduje). `docs/decisions.md` tohoto repa o fotkách aplikace nic nemá a nepatří sem.
- **Proč ruční.** Test nesmí číst soubory (lint testů zakazuje `fs`), a jde o posouzení textu dokumentu. Návrh pro soudce: kontrolní skript ve `scripts/` (jako u TK-02 AK5), který porovná seznam souborů ve složce fotek se zápisy v dokumentu; AK20 by pak mohla být kontrolována bránou.
