# Test casy: Rezervace klientem u nás (jádro)

Story: US-05, US-07

## Rozsah

- US-05/AK2
- US-05/AK11
- US-05/AK15
- US-07/AK1
- US-07/AK2
- US-07/AK3
- US-07/AK4
- US-07/AK5

## Odloženo

- US-05/AK1: fáze 5 (rozšíření po nácviku)
- US-05/AK3: fáze 5 (rozšíření po nácviku)
- US-05/AK4: fáze 5 (rozšíření po nácviku)
- US-05/AK5: fáze 5 (rozšíření po nácviku)
- US-05/AK6: fáze 5 (rozšíření po nácviku)
- US-05/AK7: fáze 5 (rozšíření po nácviku)
- US-05/AK8: fáze 5 (rozšíření po nácviku)
- US-05/AK9: fáze 5 (rozšíření po nácviku)
- US-05/AK10: fáze 5 (rozšíření po nácviku)
- US-05/AK12: fáze 5 (rozšíření po nácviku)
- US-05/AK13: fáze 5 (rozšíření po nácviku)
- US-05/AK14: fáze 5 (rozšíření po nácviku)
- US-05/AK16: vyžaduje vyvolat selhání zápisu auditu (trigger `qa_fail_audit`, `docs/decisions.md`, Vyvolání chyby zápisu auditu); fáze 5
- US-05/AK17: vyžaduje spotřebované nebo prošlé řešení ALTCHA (vlastní řešení v testu a řízení času serveru, `docs/decisions.md`, ALTCHA v testech a Řízení času aplikace); fáze 5
- US-05/AK18: fáze 5 (rozšíření po nácviku)
- US-05/AK19: fáze 5 (rozšíření po nácviku)
- US-05/AK20: fáze 5 (rozšíření po nácviku)
- US-05/AK21: fáze 5 (rozšíření po nácviku)
- US-05/AK22: fáze 5 (rozšíření po nácviku)
- US-05/AK23: fáze 5 (rozšíření po nácviku)
- US-07/AK6: fáze 5 (rozšíření po nácviku)

## Otázky pro zadavatele

Žádné.

## TC-05-01: Platná rezervace U nás bez adresy se uloží a čeká na potvrzení

- **AK:** US-05/AK11, US-05/AK15, US-07/AK1
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba připravená testem s jedinečným jménem; první den od pozítří, který je podle rozvrhu otevřený; jedinečné jméno a telefon klienta, které žádná jiná rezervace nemá; klient posílá vlastní adresu v hlavičce `x-forwarded-for`.
- **Kroky:**
  1. Klient otevře úvodní stránku.
  2. Zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  3. Ověří, že hláška o přijetí rezervace zatím není na stránce.
  4. Vybere první nabízený čas.
  5. Vyplní jméno a telefon; adresu nevyplňuje (pole není), poznámku nechá prázdnou.
  6. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání (ALTCHA se vyřeší sama).
  7. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Prázdná adresa odeslání nebrání (AK11). Klientovi se ukáže hláška o přijetí rezervace (AK15). V databázi je právě jedna rezervace tohoto klienta ve stavu `pending` (čeká na potvrzení) s místem `studio`, názvem připravené služby, adresou `null`, poznámkou `null` a začátkem odpovídajícím zvolenému dni a času v pražském čase (AK1).
- **Důkaz:** nadpis potvrzení „Děkujeme, rezervaci jsme přijali“ (kontejner `data-testid="confirmation"`) až po odeslání; řádek v tabulce `bookings`: `status = 'pending'`, `location = 'studio'`, `customer_address is null`, `note is null`, `service_name` = jméno připravené služby, `starts_at` = zvolený den a čas; počet řádků s tímto jménem = 1

## TC-05-02: U místa „U nás“ se adresa ve formuláři nezobrazí

- **AK:** US-05/AK2
- **Typ:** pozitivní
- **Vrstva:** E2E
- **Předpoklady:** aktivní služba připravená testem; první den od pozítří, který je podle rozvrhu otevřený.
- **Kroky:**
  1. Klient otevře úvodní stránku a zvolí místo „U nás“, svou službu a připravený den.
  2. Klikne na „Zobrazit volné časy“.
  3. Test projde pole formuláře rezervace.
  4. Klient zvolí místo „U vás doma (přijedeme za vámi)“ a znovu klikne na „Zobrazit volné časy“.
- **Očekávaný výsledek:** U „U nás“ formulář nemá pole s adresou (jméno, telefon a poznámka tam jsou). Po přepnutí na „U vás doma“ pole s adresou je, takže test rozlišuje, že zmizelo kvůli místu, ne kvůli chybě stránky.
- **Důkaz:** u „U nás“ na stránce není pole s popiskem „Adresa, kam máme přijet“ a jsou tam pole „Jméno a příjmení“, „Telefon“, „Poznámka (nepovinná)“; u „U vás doma“ pole s popiskem „Adresa, kam máme přijet“ je

## TC-05-03: Adresa přijatá v odeslaných datech u „U nás“ se neuloží

- **AK:** US-05/AK2
- **Typ:** negativní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-01; navíc hodnota adresy z `data/`, např. „Zkušební ulice 12, Praha“ (5 až 200 znaků, aby ji server u „U vás doma“ přijal).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test do formuláře v prohlížeči doplní skryté pole `address` s hodnotou adresy (pole se tím pošle spolu s ostatními údaji, formulář ho sám nemá).
  3. Klient vybere první nabízený čas a vyplní jméno a telefon.
  4. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Rezervace se uloží (hláška o přijetí) a server adresu zahodí: v uložené rezervaci adresa není.
- **Důkaz:** zachycený požadavek odeslání formuláře (ten, po kterém přijde potvrzení) obsahuje pole `address` s hodnotou adresy; řádek v tabulce `bookings` s `customer_address is null`; nikde v řádku (`customer_name`, `note`) není text adresy. Bez zachyceného požadavku s adresou test nic nedokazuje: když pole v požadavku chybí (widget ALTCHA odešle formulář bez něj), je výsledek `BLOKOVÁNO`, ne zelený test.

## TC-05-04: Neplatná adresa u „U nás“ odeslání nebrání a neuloží se

- **AK:** US-05/AK2, US-05/AK11
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-03.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Test do formuláře doplní pole `address` s hodnotou „ab“ (2 znaky, u „U vás doma“ by neprošla).
  3. Klient vybere první nabízený čas a vyplní jméno a telefon.
  4. Klikne na „Odeslat rezervaci“ a počká na výsledek odeslání.
  5. Test se podívá do databáze na rezervaci podle jedinečného jména klienta.
- **Očekávaný výsledek:** Adresa se u „U nás“ nevyžaduje ani nekontroluje: rezervace se uloží a adresa se neuloží.
- **Důkaz:** hláška o přijetí; řádek v tabulce `bookings` s `customer_address is null` a `status = 'pending'`

## TC-05-05: Obrazovka potvrzení ukáže shrnutí a větu o čekání na potvrzení

- **AK:** US-07/AK2, US-07/AK3
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-01; služba má jedinečné jméno, aby šlo shrnutí poznat.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas a zapamatuje si ho.
  3. Vyplní jméno a telefon (např. `777 123 456`) a odešle formulář.
  4. Test počká na obrazovku potvrzení a přečte její obsah.
  5. Test načte rezervaci z databáze.
- **Očekávaný výsledek:** Obrazovka ukáže jméno připravené služby, zvolený den, zvolený čas (v pražském čase), jméno a telefon klienta (AK2) a větu „Rezervace čeká na potvrzení, ozveme se vám telefonicky“ (AK3). Vše odpovídá uložené rezervaci.
- **Důkaz:** v kontejneru `data-testid="confirmation"`: hodnoty ve dvojicích „Služba“, „Termín“, „Jméno“, „Telefon“ a věta o čekání na potvrzení; den a čas v „Termín“ odpovídají zvolenému dni a času a `starts_at` řádku v tabulce `bookings`

## TC-05-06: Obrazovka potvrzení ukáže kontaktní telefon z nastavení majitelky

- **AK:** US-07/AK4
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** aktivní služba a den jako v TC-05-01; test si před během uloží původní kontaktní telefon z tabulky `contact` (jediný řádek `id = 1`) a nastaví vlastní platnou hodnotu z `data/`, odlišnou od výchozí, např. `+420 602 111 222`; po testu původní hodnotu vrátí (i při pádu).
- **Kroky:**
  1. Test zapíše vlastní kontaktní telefon do tabulky `contact`.
  2. Klient otevře úvodní stránku, zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  3. Vybere první nabízený čas, vyplní jméno a telefon a odešle formulář.
  4. Test přečte obrazovku potvrzení.
- **Očekávaný výsledek:** U textu o zrušení nebo změně termínu je kontaktní telefon z nastavení majitelky, tedy hodnota, kterou test zapsal. Výchozí telefon z migrace se neukáže.
- **Důkaz:** v kontejneru `data-testid="confirmation"` odkaz s textem rovným hodnotě z tabulky `contact` (dotaz na `contact.phone` v testu); text odkazu se nerovná výchozímu telefonu z migrace

## TC-05-07: Telefon zadaný bez mezer se na potvrzení ukáže jako `777 123 456`

- **AK:** US-07/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-01; klient zadá telefon `777123456`.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas, vyplní jméno a telefon `777123456` a odešle formulář.
  3. Test přečte telefon na obrazovce potvrzení.
  4. Test načte rezervaci z databáze.
- **Očekávaný výsledek:** Obrazovka potvrzení ukáže telefon klienta jako `777 123 456`.
- **Důkaz:** hodnota „Telefon“ v kontejneru `data-testid="confirmation"` je přesně `777 123 456`; `customer_phone` v tabulce `bookings` je `777 123 456`

## TC-05-08: Telefon s předvolbou +420 se na potvrzení ukáže jako `777 123 456`

- **AK:** US-07/AK5
- **Typ:** pozitivní
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-01; klient zadá telefon `+420777123456`.
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas, vyplní jméno a telefon `+420777123456` a odešle formulář.
  3. Test přečte telefon na obrazovce potvrzení.
  4. Test načte rezervaci z databáze.
- **Očekávaný výsledek:** Obrazovka potvrzení ukáže telefon klienta jako `777 123 456`, bez předvolby.
- **Důkaz:** hodnota „Telefon“ v kontejneru `data-testid="confirmation"` je přesně `777 123 456`; `customer_phone` v tabulce `bookings` je `777 123 456`

## TC-05-09: Telefon zapsaný s mezerami se na potvrzení ukáže jako `777 123 456`

- **AK:** US-07/AK5
- **Typ:** hraniční
- **Vrstva:** E2E, databáze
- **Předpoklady:** jako TC-05-01; telefon se zadává ve dvou podobách, každá v samostatném běhu téhož testu (jedna rezervace na běh, úklid mezi běhy): `777 123 456` (už ve výsledném tvaru) a `+420 777 123 456` (předvolba s mezerami).
- **Kroky:**
  1. Klient otevře úvodní stránku, zvolí místo „U nás“, svou službu a připravený den a klikne na „Zobrazit volné časy“.
  2. Vybere první nabízený čas, vyplní jméno a zvolenou podobu telefonu a odešle formulář.
  3. Test přečte telefon na obrazovce potvrzení.
  4. Test načte rezervaci z databáze.
  5. Test uklidí rezervaci a zopakuje kroky 1 až 4 s druhou podobou telefonu.
- **Očekávaný výsledek:** V obou případech obrazovka potvrzení ukáže telefon klienta jako `777 123 456`.
- **Důkaz:** hodnota „Telefon“ v kontejneru `data-testid="confirmation"` je přesně `777 123 456`; `customer_phone` v tabulce `bookings` je `777 123 456`
