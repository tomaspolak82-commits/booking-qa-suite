# Test casy: Přístupnost (kontrola axe, kontrast, klávesnice, písmo, popisky)

Story: TK-07

## Rozsah

- TK-07/AK8
- TK-07/AK9
- TK-07/AK10
- TK-07/AK11
- TK-07/AK12
- TK-07/AK13
- TK-07/AK14
- TK-07/AK15

## Odloženo

- TK-07/AK1: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK2: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK3: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK4: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK5: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK6: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK7: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK16: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK17: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK18: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK19: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`
- TK-07/AK20: druhá dávka `docs/test-cases/TK-07-responzivita-a-uvodni-stranka.md`

## Otázky pro zadavatele

Žádné.

## TC-07-61: Úvodní stránka klienta nemá žádné porušení přístupnosti

- **AK:** TK-07/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Je zapnutá aspoň jedna služba a první nabízený den má volné časy. Test nic nerezervuje.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Spustí se kontrola přístupnosti.
  3. Klient vybere místo „U nás“ a klikne na „Zobrazit volné časy“.
  4. Spustí se kontrola přístupnosti.
  5. Klient vybere místo „U vás doma“ a klikne na „Zobrazit volné časy“.
  6. Spustí se kontrola přístupnosti.
- **Očekávaný výsledek:** Ve všech třech krocích kontrola nenajde žádné porušení pravidel WCAG 2.0, 2.1 a 2.2 úrovně A a AA. V krocích 3 a 5 je vidět formulář s volnými časy.
- **Důkaz:** Seznam porušení z kontroly je v každém kroku prázdný.

## TC-07-62: Potvrzení rezervace a stránka „Stránka nenalezena“ nemají žádné porušení přístupnosti

- **AK:** TK-07/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Je zapnutá aspoň jedna služba a první nabízený den má volné časy. Test si vymyslí jméno a telefon klienta.
- **Kroky:**
  1. Klient vyplní a odešle platnou rezervaci „U nás“.
  2. Ukáže se potvrzení.
  3. Spustí se kontrola přístupnosti.
  4. Klient otevře adresu, která neexistuje.
  5. Spustí se kontrola přístupnosti.
- **Očekávaný výsledek:** V kroku 2 je vidět potvrzení, že rezervace čeká na potvrzení. V krocích 3 a 5 kontrola nenajde žádné porušení.
- **Důkaz:** Seznam porušení je v obou krocích prázdný. Databáze: rezervace s tímto jménem existuje (potvrzení v kroku 2 tedy bylo skutečné).

## TC-07-63: Všechny stránky správy nemají žádné porušení přístupnosti

- **AK:** TK-07/AK8
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka zatím není přihlášená. Je čekající rezervace na den D (první otevřený den od pozítří), klient s kartou a aspoň jeden záznam v auditu.
- **Kroky:**
  1. Někdo bez přihlášení otevře správu. Ukáže se přihlášení.
  2. Spustí se kontrola přístupnosti.
  3. Majitelka se přihlásí. Ukáže se přehled týdne.
  4. Spustí se kontrola přístupnosti.
  5. Majitelka otevře přehled dne D.
  6. Spustí se kontrola přístupnosti.
  7. Majitelka otevře další stránky správy jednu po druhé: Zapsat rezervaci, detail rezervace, Blokace, Zrušit dny, Klienti, karta klienta, Audit, Služby, Nastavení.
  8. Na každé z nich se hned po otevření spustí kontrola přístupnosti.
- **Očekávaný výsledek:** Na žádné stránce správy kontrola nenajde žádné porušení.
- **Důkaz:** Seznam porušení je u každé stránky prázdný. Test vypíše seznam projitých stránek, aby bylo vidět, že žádná nechybí.

## TC-07-64: Stránka klienta s chybovou hláškou nemá žádné porušení přístupnosti

- **AK:** TK-07/AK9
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Je zapnutá aspoň jedna služba a první nabízený den má volné časy.
- **Kroky:**
  1. Klient vybere místo „U nás“ a klikne na „Zobrazit volné časy“.
  2. Klient vybere čas, do jména napíše samé mezery a vyplní platný telefon.
  3. Klient klikne na „Odeslat rezervaci“.
  4. Ukáže se chybová hláška.
  5. Spustí se kontrola přístupnosti.
  6. Klient změní jméno na platné a telefon na „123“ a znovu odešle.
  7. Ukáže se jiná chybová hláška, o telefonu.
  8. Spustí se kontrola přístupnosti.
- **Očekávaný výsledek:** V krocích 4 a 7 je vidět chybová hláška. V krocích 5 a 8 kontrola nenajde žádné porušení. Rezervace se neuloží.
- **Důkaz:** Seznam porušení je v obou krocích prázdný. Databáze: rezervace s těmito jmény neexistuje.

## TC-07-65: Stránky správy s chybovou hláškou nemají žádné porušení přístupnosti

- **AK:** TK-07/AK9
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka zatím není přihlášená. Existuje zapnutá služba.
- **Kroky:**
  1. Někdo otevře správu a zadá špatné heslo.
  2. Ukáže se chybová hláška.
  3. Spustí se kontrola přístupnosti.
  4. Majitelka se přihlásí správným heslem a otevře správu služeb.
  5. Majitelka u služby změní délku na 17 minut a klikne na „Uložit změny“.
  6. Ukáže se chybová hláška.
  7. Spustí se kontrola přístupnosti.
- **Očekávaný výsledek:** V krocích 2 a 6 je vidět chybová hláška. V krocích 3 a 7 kontrola nenajde žádné porušení. Služba se nezměnila.
- **Důkaz:** Seznam porušení je v obou krocích prázdný. Databáze: služba má původní délku.

## TC-07-66: Běžný text má dost silný kontrast proti pozadí

- **AK:** TK-07/AK10
- **Typ:** pozitivní
- **Vrstva:** E2E, kód
- **Předpoklady:** Majitelka je přihlášená. Jsou tři rezervace na den D (první otevřený den od pozítří): čekající, potvrzená a zrušená.
- **Kroky:**
  1. Klient otevře úvodní stránku s formulářem (místo „U nás“ je vybrané).
  2. Test změří kontrast každého viditelného běžného textu proti jeho pozadí.
  3. Klient odešle formulář s chybným telefonem, aby se ukázala chybová hláška.
  4. Test změří kontrast textu v hlášce.
  5. Majitelka otevře přehled dne D.
  6. Test změří kontrast každého viditelného běžného textu, včetně štítků stavu rezervací.
  7. Majitelka otevře správu služeb a nastavení.
  8. Test změří kontrast každého viditelného běžného textu.
- **Očekávaný výsledek:** Každý běžný text má proti svému pozadí kontrast aspoň 4,5 : 1.
- **Důkaz:** Měření v prohlížeči: seznam změřených textů s poměry. Žádný není pod 4,5 : 1.

## TC-07-67: Velký text, hranice polí a obrys při fokusu mají dost silný kontrast

- **AK:** TK-07/AK10
- **Typ:** hraniční
- **Vrstva:** E2E, kód
- **Předpoklady:** Majitelka je přihlášená. Je jedna zapnutá služba a první nabízený den má volné časy.
- **Kroky:**
  1. Klient otevře úvodní stránku s formulářem (místo „U nás“ je vybrané).
  2. Test změří kontrast velkého textu (nadpisů) proti pozadí.
  3. Test změří kontrast hranice každého pole a každého rámečku volby proti pozadí.
  4. Klient klávesou Tab přejde na první ovládací prvek.
  5. Test změří kontrast obrysu fokusu proti pozadí kolem prvku.
  6. Majitelka otevře správu služeb a zopakuje kroky 2 až 5.
- **Očekávaný výsledek:** Velký text, hranice polí a obrys fokusu mají kontrast aspoň 3 : 1.
- **Důkaz:** Měření v prohlížeči: seznam změřených prvků s poměry. Žádný není pod 3 : 1.

## TC-07-68: Klient dokončí celou rezervaci jen klávesnicí

- **AK:** TK-07/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Je zapnutá služba, kterou si test připravil, a první nabízený den má volné časy. Test si vymyslí jméno a telefon klienta.
- **Kroky:**
  1. Klient otevře úvodní stránku. Dál nepoužije myš.
  2. Klient klávesou Tab dojde k volbě místa a šipkou vybere „U nás“.
  3. Klient klávesou Tab dojde na „Zobrazit volné časy“ a stiskne Enter.
  4. Klient klávesou Tab dojde k časům a šipkou vybere jeden z nich.
  5. Klient klávesou Tab dojde do pole jména a napíše jméno.
  6. Klient klávesou Tab dojde do pole telefonu a napíše telefon.
  7. Klient klávesami Shift+Tab se vrátí do pole jména a jméno změní na jiné.
  8. Klient klávesou Tab dojde na „Odeslat rezervaci“ a stiskne Enter.
- **Očekávaný výsledek:** Ukáže se potvrzení, že rezervace čeká na potvrzení. Rezervace má poslední zadané jméno, vybraný čas a místo „U nás“.
- **Důkaz:** Databáze: jedna rezervace s tímto jménem, telefonem, časem a místem, ve stavu čeká na potvrzení. Žádná rezervace s prvním jménem.

## TC-07-69: Každý ovládací prvek má při fokusu viditelný obrys

- **AK:** TK-07/AK11
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Je čekající rezervace na den D (první otevřený den od pozítří) a první nabízený den má volné časy.
- **Kroky:**
  1. Klient otevře úvodní stránku s formulářem (místo „U vás doma“ je vybrané).
  2. Klient klávesou Tab projde všechny ovládací prvky stránky jeden po druhém.
  3. U každého prvku test zkontroluje, že kolem něj je při fokusu vidět obrys.
  4. Majitelka otevře přehled dne D a zopakuje kroky 2 a 3.
  5. Majitelka otevře Zapsat rezervaci a zopakuje kroky 2 a 3.
- **Očekávaný výsledek:** Každý ovládací prvek má při fokusu viditelný obrys. Žádný prvek není při procházení klávesou Tab přeskočený.
- **Důkaz:** Měření v prohlížeči: seznam prvků s obrysem. Počet projitých prvků odpovídá počtu ovládacích prvků na stránce.

## TC-07-70: Základní písmo je aspoň 18 px

- **AK:** TK-07/AK12
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Je jedna zapnutá služba a první nabízený den má volné časy.
- **Kroky:**
  1. Klient otevře úvodní stránku s formulářem.
  2. Test změří velikost písma základního textu, popisků, polí a tlačítek.
  3. Majitelka otevře přehled a správu služeb.
  4. Test změří velikost písma základního textu, popisků, polí a tlačítek.
- **Očekávaný výsledek:** Základní písmo má na všech stránkách aspoň 18 px.
- **Důkaz:** Měření v prohlížeči: velikost písma základního textu a nejmenší nalezená velikost u každé stránky.

## TC-07-71: Stránky nestahují žádné písmo

- **AK:** TK-07/AK12
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Prohlížeč začíná bez uložených souborů.
- **Kroky:**
  1. Test začne zaznamenávat všechno, co si stránka stahuje.
  2. Klient otevře úvodní stránku.
  3. Majitelka se přihlásí a otevře přehled.
  4. Test se podívá, co se stáhlo, a jaká písma stránky používají.
- **Očekávaný výsledek:** Nestáhl se žádný soubor s písmem. Stránky používají jen písmo zařízení.
- **Důkaz:** Seznam stažených souborů neobsahuje žádné písmo. Seznam písem načtených stránkou je prázdný.

## TC-07-72: Stránky klienta zůstanou čitelné při textu zvětšeném na 200 %

- **AK:** TK-07/AK13
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Je jedna zapnutá služba a první nabízený den má volné časy.
- **Kroky:**
  1. Test zvětší základní text stránek na dvojnásobek.
  2. Klient otevře úvodní stránku s formulářem na šířce 1280 px.
  3. Test zkontroluje, že se nic neztratilo ani nepřekrylo.
  4. Klient odešle formulář s chybným telefonem, aby se ukázala chybová hláška.
  5. Test zkontroluje to samé.
  6. Test zopakuje kroky 2 až 5 na šířce 360 px.
- **Očekávaný výsledek:** Na obou šířkách není vodorovný posuvník stránky, žádný text není oříznutý a žádné dva texty se nepřekrývají. Chybová hláška je celá vidět.
- **Důkaz:** Měření v prohlížeči: stránka se nedá posunout do strany, žádný prvek s textem nepřetéká přes okraj rámečku, který ho skrývá, a rámečky textů se nekříží.

## TC-07-73: Stránky správy zůstanou čitelné při textu zvětšeném na 200 %

- **AK:** TK-07/AK13
- **Typ:** hraniční
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Na den D (první otevřený den od pozítří) je čekající rezervace s dlouhým jménem. V auditu je aspoň jeden záznam.
- **Kroky:**
  1. Test zvětší základní text stránek na dvojnásobek.
  2. Majitelka otevře přehled dne D na šířce 1280 px.
  3. Test zkontroluje, že se nic neztratilo ani nepřekrylo.
  4. Majitelka postupně otevře Zapsat rezervaci, Služby, Nastavení a Audit a po každé stránce test zkontroluje to samé.
  5. Test zopakuje kroky 2 až 4 na šířce 360 px.
- **Očekávaný výsledek:** Na obou šířkách není vodorovný posuvník stránky (výpis auditu se smí posouvat jen uvnitř svého rámečku), žádný text není oříznutý a žádné dva texty se nepřekrývají.
- **Důkaz:** Měření v prohlížeči jako u TC-07-72.

## TC-07-74: Člověk při textu zvětšeném na 200 % nic neztratí ani nepřekryje

- **AK:** TK-07/AK13
- **Typ:** pozitivní
- **Vrstva:** ruční
- **Předpoklady:** Aplikace běží. Je připravená čekající rezervace a v auditu je záznam.
- **Kroky:**
  1. Otevři úvodní stránku v prohlížeči.
  2. Zvětši písmo na 200 % (v nastavení prohlížeče velikost písma, nebo zvětšení stránky).
  3. Projdi úvodní stránku, formulář a chybovou hlášku.
  4. Přihlas se do správy a projdi přehled, Zapsat rezervaci, Služby, Nastavení a Audit.
  5. Zopakuj kroky 2 až 4 na úzkém okně (asi 360 px).
- **Očekávaný výsledek:** Žádný text se neztratí, nic se nepřekryje, všechna tlačítka a pole jde pořád použít.
- **Důkaz:** Záznam ruční kontroly: seznam stránek, datum, zvětšení a výsledek u každé stránky. Důvod vrstvy je v oddílu Pro automatizaci.

## TC-07-75: Stav rezervace se pozná podle slova, ne jen podle barvy

- **AK:** TK-07/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** Majitelka je přihlášená. Na den D (první otevřený den od pozítří) jsou tři rezervace s různými jmény: čekající, potvrzená a zrušená.
- **Kroky:**
  1. Majitelka otevře přehled dne D.
  2. Majitelka najde řádek čekající rezervace a přečte její stav.
  3. Majitelka najde řádek potvrzené rezervace a přečte její stav.
  4. Majitelka najde řádek zrušené rezervace a přečte její stav.
- **Očekávaný výsledek:** Čekající rezervace má v řádku slova „čeká na potvrzení“, potvrzená slovo „potvrzená“ a zrušená slovo „zrušená“. Stav jde přečíst z textu, barva k tomu není potřeba.
- **Důkaz:** Text stavu v řádku každé ze tří rezervací. Databáze: stavy rezervací odpovídají přečteným slovům.

## TC-07-76: Chybová hláška je napsaná slovy, ne jen zvýrazněná barvou

- **AK:** TK-07/AK14
- **Typ:** negativní
- **Vrstva:** E2E
- **Předpoklady:** Je zapnutá aspoň jedna služba a první nabízený den má volné časy. Majitelka zatím není přihlášená.
- **Kroky:**
  1. Klient vyplní formulář s telefonem „123“ a odešle ho.
  2. Test přečte chybovou hlášku.
  3. Někdo otevře správu a zadá špatné heslo.
  4. Test přečte chybovou hlášku.
- **Očekávaný výsledek:** V obou případech je chyba napsaná větou česky. Hláška se čtečkou obrazovky ohlásí jako chyba.
- **Důkaz:** Text hlášky je neprázdný a viditelný v obou případech.

## TC-07-77: Vybrané místo a vybraný čas se poznají i bez barvy

- **AK:** TK-07/AK14
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Je zapnutá aspoň jedna služba a první nabízený den má aspoň dva volné časy.
- **Kroky:**
  1. Klient otevře úvodní stránku a vybere místo „U nás“.
  2. Klient klikne na „Zobrazit volné časy“.
  3. Klient vybere první volný čas.
  4. Test porovná vybraný čas s nevybraným.
  5. Test porovná vybrané místo s nevybraným.
- **Očekávaný výsledek:** Vybraná volba je zaškrtnutá a liší se od nevybrané tvarem nebo tučností písma, ne jen barvou.
- **Důkaz:** Měření v prohlížeči: vybraná volba je zaškrtnutá a má tučnější písmo nebo silnější okraj než nevybraná.

## TC-07-78: Člověk pozná stavy, chyby a volby na černobílé obrazovce

- **AK:** TK-07/AK14
- **Typ:** pozitivní
- **Vrstva:** ruční
- **Předpoklady:** Aplikace běží. Jsou připravené tři rezervace: čekající, potvrzená a zrušená.
- **Kroky:**
  1. Zapni černobílé zobrazení (Windows: Nastavení, Usnadnění, Barevné filtry, Stupně šedi; nebo ve vývojářských nástrojích prohlížeče zapni simulaci úplné barvosleposti).
  2. Přihlas se do správy a otevři přehled s třemi rezervacemi.
  3. U každé rezervace řekni, v jakém je stavu.
  4. Otevři úvodní stránku, vyvolej chybovou hlášku a vyber místo a čas.
- **Očekávaný výsledek:** Stav každé rezervace, chybu i vybranou volbu poznáš i bez barvy, protože je u nich slovo nebo jiný tvar.
- **Důkaz:** Záznam ruční kontroly: co jsi viděl u každého stavu, datum, výsledek. Důvod vrstvy je v oddílu Pro automatizaci.

## TC-07-79: Každé pole formuláře má viditelný popisek spojený s polem

- **AK:** TK-07/AK15
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** Majitelka je přihlášená. Je čekající rezervace na den D (první otevřený den od pozítří), klient s kartou a první nabízený den má volné časy.
- **Kroky:**
  1. Klient otevře úvodní stránku s formulářem (místo „U vás doma“ je vybrané).
  2. Test projde všechna pole a zkontroluje, že každé má viditelný popisek.
  3. Test klikne na popisek každého pole.
  4. Majitelka otevře správu a postupně Zapsat rezervaci, detail rezervace, Blokace, Zrušit dny, kartu klienta, Audit, Služby a Nastavení.
  5. Na každé stránce test zopakuje kroky 2 a 3.
- **Očekávaný výsledek:** Každé pole (text, telefon, heslo, datum, čas, výběr, volba, zaškrtávací políčko) má viditelný popisek. Kliknutí na popisek přenese fokus do pole nebo pole zvolí.
- **Důkaz:** Měření v prohlížeči: u každého pole je neprázdný viditelný popisek a po kliknutí na něj je pole vybrané nebo má fokus. Test vypíše počet polí na každé stránce.

## TC-07-80: Chybové hlášky říkají česky, co opravit

- **AK:** TK-07/AK15
- **Typ:** negativní
- **Vrstva:** E2E, ruční
- **Předpoklady:** Majitelka je přihlášená. Je zapnutá služba a první nabízený den má volné časy.
- **Kroky:**
  1. Klient odešle rezervaci s telefonem „123“.
  2. Test přečte hlášku.
  3. Klient odešle rezervaci se jménem z mezer.
  4. Test přečte hlášku.
  5. Majitelka u služby změní délku na 17 minut a klikne na „Uložit změny“.
  6. Test přečte hlášku.
  7. Majitelka ve zrušení dnů zadá poslední den dřív než první a odešle.
  8. Test přečte hlášku.
  9. Člověk přečte čtyři zapsané hlášky a posoudí, jestli je z nich jasné, co má opravit.
- **Očekávaný výsledek:** Každá hláška je česky a řekne, které pole nebo jakou hodnotu opravit. U telefonu řekne, že jde o telefon. U jména řekne, že jméno je prázdné nebo chybí. U délky služby řekne, že jde o délku a jaké hodnoty jsou povolené. U dnů řekne, že poslední den nesmí být dřív než první.
- **Důkaz:** Text každé hlášky zapsaný v záznamu testu. Test ověří, že je česky, neprázdná a že jmenuje opravované pole. Posouzení člověka je v záznamu ruční kontroly.

## Pro automatizaci

Oddíl je pro buildera. Test casy nahoře ho nepotřebují.

### Společné

- **Kód aplikace.** Úvodní stránka `app_src/src/app/page.tsx` a `booking-section.tsx`, formulář `booking-form.tsx`, vzhled `globals.css`, texty `app_src/src/texts/cs.ts`. Správa: `app_src/src/app/sprava/` (přehled `admin-section.tsx`, služby `sluzby/`, ruční zápis `rezervace/nova/`, detail `rezervace/[id]/`, blokace, zrušit dny, klienti `klienti/` a `klienti/[id]/`, audit `audit/`, nastavení `nastaveni/`). Stránka „nenalezeno“ je `not-found.tsx`.
- **Adresy.** Klient: `/`, volba přes adresu `?misto=studio` nebo `?misto=client_home` (a `sluzba`, `den`). Správa: `/sprava` (bez přihlášení ukáže přihlášení, s přihlášením přehled týdne), `/sprava?pohled=den&den=<den>` (přehled dne), `/sprava/rezervace/nova`, `/sprava/rezervace/<id>`, `/sprava/blokace`, `/sprava/zrusit-dny`, `/sprava/klienti`, `/sprava/klienti/<id>`, `/sprava/audit`, `/sprava/sluzby`, `/sprava/nastaveni`.
- **Okno.** Výchozí okno testů je 1280 × 720 (`devices['Desktop Chrome']` v `playwright.config.ts`). Šířku 360 nastavit pro jednotlivý test (`test.use({ viewport })`) nebo uvnitř testu (`page.setViewportSize`); obojí je v dokumentaci Playwrightu 1.65 (Context7, 2026-12-12).
- **Přihlášení majitelky, příprava dat, úklid, čekání.** Jako v `docs/test-cases/US-14-sprava-sluzeb.md` (oddíl Pro automatizaci, Společné) a `docs/test-cases/US-09-prehled-rezervaci.md`. Rezervace v databázi přes `testBookings.insertOccupying`, služby přes `testServices.create`, den D je `firstOpenDayFromDayAfterTomorrow`, před zápisem `requireEmptyDays`. Pomocník pro zápis karty klienta a pro záznam auditu v `support/` je potřeba ověřit; `support/clients.ts` umí jen jedinečné jméno a telefon. Záznam auditu jde vyrobit akcí majitelky (např. přidáním služby).
- **Klientské odeslání.** Skutečný widget ALTCHA, vlastní `x-forwarded-for` a jedinečné jméno a telefon jako v dávkách US-05.
- **Lokátory.** Jen v page objectech (`pages/`). Aplikace má `data-testid` jen na výpisech (`pending-row`, `booking-row`, `booking-status`, `confirmation`, `audit-row`, `service`, `managed-service`); ostatní prvky podle role a popisku. Viz `pages/page-controls.ts` (dosavadní pomocník pro ovládací prvky), jestli se hodí.

### Knihovna axe (TC-07-61 až 65)

- **Sada axe nemá.** `package.json` ji neobsahuje a je soudce. AK8 a AK9 výslovně chtějí axe-core (pravidla WCAG 2.0, 2.1 a 2.2, úroveň A a AA). Aplikace sama používá `@axe-core/playwright` s `new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()` (podle `app_src/docs/decisions.md`; `withTags` ověřeno v dokumentaci balíčku přes Context7). Přidání je rozhodnutí soudců, viz nález v hlášení analytika.
- **Bez knihovny.** Builder napíše jen kontroly, které jdou bez ní: každé tlačítko, odkaz a pole má přístupný název (role a název), stránka má jazyk `cs`, neprázdný název stránky a právě jeden hlavní nadpis `h1`, každý obrázek má atribut `alt`, žádné dvě stejná `id`. V hlášení výslovně napíše, že AK8 a AK9 jsou tím pokryty jen zčásti a kontrola axe čeká na knihovnu. Test tuto chybějící část nesmí tiše přeskočit ani nahradit; po přidání knihovny se doplní volání axe do téže pomocné funkce.
- **Po načtení widgetu.** Widget ALTCHA je vlastní prvek načítaný až v prohlížeči (`altcha-widget.tsx`, dynamický import). Kontrolu pustit po jeho zaregistrování (`customElements.whenDefined('altcha-widget')`), jinak se kontroluje jiná stránka, než jakou vidí klient. Výsledky „incomplete“ (např. kontrast přes fotku) nejsou porušení; AK mluví o porušeních.

### TC-07-61 až 63

- Stav „U vás doma“ má navíc pole adresy (`booking-form.tsx:93`). Stránka bez vybraného místa ukáže jen větu „Vyberte prosím, kde masáž proběhne…“ a nabídku služby a dne.
- TC-07-62: potvrzení má `data-testid="confirmation"` (`booking-form.tsx:32`). Rezervace v databázi se najde podle jedinečného jména a po testu se smaže (jako v US-05).
- TC-07-63: pro přihlášení i každou další stránku čekat na hlavní nadpis nebo oblast stránky, ne na čas. Detail rezervace a karta klienta mají adresu s ID, které test zná z přípravy dat.

### TC-07-64 a 65

- Prázdné jméno zastaví prohlížeč už před odesláním (`required`, `booking-form.tsx:85`), proto test píše jméno z mezer: projde prohlížečem a server ho odmítne s chybou `INVALID_INPUT` (`cs.ts:430`). Telefon „123“ vyvolá `INVALID_PHONE` (`cs.ts:432`). Zdroj textů pro ověření „hláška je vidět“: `data/`, štítek `kód`.
- Chyba je prvek s rolí `alert` (`booking-form.tsx:62`, `login-form.tsx:16`, `form-message.tsx:7`).
- TC-07-65: špatné heslo dává `LOGIN_FAILED`. Jeden špatný pokus z jedinečné adresy testu je pod limity (5 pokusů na adresu, 20 celkem, `docs/test-cases/TK-01-limit-pokusu.md`). Řádky `login_attempts` svého pokusu test po sobě smaže. Délka služby 17 vyvolá `INVALID_INPUT` (`cs.ts:378`) a službu v databázi nezmění.

### TC-07-66 a 67

- **Vrstva.** AK10 má štítek `kód` (výpočet z hodnot vzhledu). Sada nesmí číst zdrojové soubory, proto test měří skutečné barvy v prohlížeči (`getComputedStyle`) a počítá kontrast podle vzorce WCAG. Je to stejný důkaz z reálných hodnot a jde automatizovat. Vrstva je proto `E2E, kód`.
- **Jak měřit.** Pro každý viditelný prvek s textem vzít barvu písma a skutečné pozadí (nejbližší předek s neprůhlednou barvou, s průhledností složenou na bílé). Zdroj barev: `app_src/src/app/globals.css` (téma `@theme`). Tailwind nemusí vypsat všechny proměnné barev do stránky, proto se nesmí číst proměnné, ale hotové barvy prvků.
- **Velký text** je od 24 px, nebo od 18,66 px tučně (definice WCAG). Nadpisy: `h1` 1,75 až 3 rem, `h2` 1,375 rem tučně, `h3` 1,125 rem. Běžný text zbytek. Text na tmavém pásu s fotkou (`header[data-look="hero"]`) měří až druhá dávka (TC-07-93). Vypnuté prvky (`button:disabled`) WCAG z kontrastu vyjímá; test je vynechá a vypíše.
- **Hranice polí:** `input`, `select`, `textarea`, `fieldset` a rámečky voleb času (`label` kolem `input[name="time"]`). Barva okraje proti pozadí kolem prvku. Nativní kolečko a zaškrtávátko se neměří (kreslí je prohlížeč).
- **Fokus:** po klávese Tab přečíst `outline-color` a `outline-width` prvku a barvu pozadí kolem něj; obrys nesmí být `none` ani průhledný (`globals.css`, `:focus-visible`).
- Test má v hlášení vypsat počet změřených prvků, aby měření s nulou prvků nevypadalo jako úspěch.

### TC-07-68 a 69

- **Klávesy.** Playwright `page.keyboard.press('Tab')`, `'Shift+Tab'`, `'ArrowDown'`, `'Enter'`, `'Space'`. Nic se nesmí klikat ani zaostřovat metodou `focus()` ani `check()` (obešlo by klávesnici). Čekat na výsledek (potvrzení), ne na čas.
- **Pořadí v TC-07-68.** Skupina voleb místa je jedna zastávka Tab; šipka mění volbu v jejím rámci. Totéž časy. Do pole jméno Tab nedojde přes skryté pole (`type="hidden"`), ta se klávesou neprojdou. Tlačítko „Odeslat rezervaci“ je během ověřování ALTCHA vypnuté (`booking-form.tsx:118`), proto čekat, až bude použitelné, a pak stisknout Enter.
- **Měření obrysu v TC-07-69.** Po každém Tab přečíst `outline-style`, `outline-width` a `outline-color` aktivního prvku (`document.activeElement`); musí být vidět (ne `none`, šířka aspoň 2 px). Test končí, když Tab vrátí fokus na začátek stránky; počet zastávek se porovná s počtem viditelných ovládacích prvků, aby nic nechybělo.

### TC-07-70 a 71

- Kořenové písmo je `112.5 %` (`globals.css:41`), tedy 18 px při výchozím nastavení. Test měří `getComputedStyle(...).fontSize` u `body`, a u `p`, `label`, `input`, `select`, `button` a `li`. Nejmenší nalezená velikost se vypíše; pod 18 px je pád u základního textu, u drobností (`small`) rozhodne Tomáš (dnes `small` má 1 rem, tedy také 18 px).
- TC-07-71: `page.on('request')` s `request.resourceType() === 'font'` před prvním otevřením. Nic nesmí přijít z jiné adresy než z adresy aplikace. Seznam načtených písem z `document.fonts` (stav `loaded`) musí být prázdný. Písmo je `system-ui`, Segoe UI, Roboto, Arial (`globals.css:32`).

### TC-07-72 až 74

- **Proč ruční vrstva.** Že se „nic neztratí a nic se nepřekryje“, je do značné míry úsudek o tom, co vidí člověk (oříznutí písmen, nečitelné překrytí). Automatický test umí změřit okraje a posuvník, ne vždy to, co je skutečně čitelné.
- **Zvětšení textu.** Playwright nemá volbu „jen text na 200 %“ (v dokumentaci jsem ji nenašel; neověřeno). Test proto nastaví základní písmo stránky na dvojnásobek (`html { font-size: 225% }` místo 112,5 %, tedy 36 px místo 18 px) přidaným stylem před měřením. Aplikace počítá vše v `rem`, takže se zvětší text i prvky; to je totéž, co dělá nastavení „velikost písma“ v prohlížeči. Zvětšení celé stránky (Ctrl a +) by zúžilo okno a zkoušelo by jiné pravidlo (zalamování), proto ho zkouší ruční TC-07-74.
- **Měření.** (a) `document.documentElement.scrollWidth <= window.innerWidth`; (b) prvek, jehož `overflow` je `hidden` nebo `clip` a jehož `scrollWidth`/`scrollHeight` je větší než viditelná část, a který obsahuje text, je chyba; (c) rámečky (`getBoundingClientRect`) textových prvků, které nejsou jeden v druhém, se nesmí protínat. Výpis auditu se smí posouvat uvnitř oblasti „Audit“ (`audit-section.tsx:154`, `overflow-x-auto`); posuvník stránky ne. Rámečky obrázků a ozdob se z (c) vynechají.
- TC-07-73: dlouhé jméno bez mezer (asi 60 znaků) v čekající rezervaci ukáže, jestli se text zalomí (`overflow-wrap`, `globals.css:55`).

### TC-07-75 až 78

- **Rezervace tří stavů:** zapsat do databáze přes `testBookings.insertOccupying` (stav `pending`, `confirmed`, `cancelled`; u zrušené `cancelled_by = 'owner'` si pomocník doplní sám). Štítek stavu je `data-testid="booking-status"` v řádku `booking-row` (`booking-status.tsx`). Řádek najít podle jedinečného jména. Slova: „čeká na potvrzení“, „potvrzená“, „zrušená“ (`cs.ts:424-428`; první je v AK14, ostatní štítek `kód`).
- **TC-07-76:** chyba je prvek s rolí `alert`; test ověří viditelný text, ne barvu. Jeden špatný pokus o přihlášení, jako u TC-07-65.
- **TC-07-77:** vybrané místo: `fieldset > label:has(input:checked)` je tučnější (600 proti 400); vybraný čas má 2 px okraj proti 1 px u nevybraného (`globals.css:235-253, 445-453`). Test porovnává `font-weight` a šířku okraje vybrané a nevybrané volby a ověří `toBeChecked`. Rozdíl jen v barvě pozadí neobstojí.
- **TC-07-78 ruční:** posouzení barev očima nelze automatizovat, proto vrstva `ruční`.

### TC-07-79 a 80

- **Popisky.** Pole mají `<label htmlFor>` (např. `booking-form.tsx:84, 88, 110`), skupiny voleb mají `legend` a `label` kolem přepínače. U výběru klienta (`client-select.tsx`) je popisek „Klient“ a navíc `aria-label` s jménem rezervace. Test pro každé viditelné pole (`input` jiného typu než `hidden`, `select`, `textarea`) ověří, že má přístupný název a že existuje viditelný popisek; kliknutí na popisek pole zvolí nebo zaostří (`getByLabel`, kliknutí na `label`). Skrytá pole ALTCHA se nepočítají.
- **TC-07-80, hlášky.** Texty podle kódu: telefon `INVALID_PHONE` „Telefon napište jako 9 číslic…“ (`cs.ts:432`); jméno z mezer a obecná chyba `INVALID_INPUT` „Zkontrolujte prosím vyplněná pole: jméno nejvýš 100 znaků, poznámka nejvýš 500 znaků.“ (`cs.ts:430`); délka služby `INVALID_INPUT` správy „Některá hodnota je mimo povolený rozsah nebo chybí…“ (`cs.ts:378`); dny `RANGE_ENDS_BEFORE_START` „Poslední den nesmí být dřív než první.“ (`cs.ts:408`). Čekání: u jména z mezer a u délky služby hláška podle kódu nejmenuje, co je špatně (jméno není prázdné, nebo délka mimo 15 až 240 minut po 5), proto TC-07-80 u těchto dvou čeká pád a vznikne report chyby. Je to nález z `docs/decisions.md` („Hláška u prázdného jména“, nízká), jen teď podle AK15 s důsledkem pro test. Test je nemá obejít ani zjemnit.
- Hláška o zrušení dnů: formulář je `/sprava/zrusit-dny`; zadat poslední den dřív než první a odeslat; vyvolá se přímo chyba.
