# TK-01: Ochrana přihlášení majitelky

## Kontext

Přihlášení majitelky je jediná brána do správy rezervací a osobních údajů klientů. Kritérium ověřuje, že se heslo nikde neukládá v čitelné podobě, že nejde hádat heslo neomezeně mnoho pokusů a že cookie s přihlášením má bezpečné příznaky a v databázi je jen její otisk. Samotné přihlášení, vypršení po 12 hodinách a odhlášení jsou ve story US-08.

Předpoklad testu: test řídí aktuální čas aplikace (ne jen prohlížeče); způsob určí příprava prostředí.

## Navázáno na

US-08

## Akceptační kritéria

- **AK1:** Když je nastaveno heslo majitelky, pak sloupec s heslem v tabulce majitelky obsahuje jen otisk scrypt se solí a parametry odpovídajícími minimu OWASP, ne heslo ani jeho jednoduchý otisk. *(zdroj: Z-1/AK1)* *(vrstva: databáze)*
- **AK2:** Když se stejné heslo nastaví dvakrát po sobě, pak jsou oba uložené otisky různé (různá sůl). *(zdroj: Z-1/AK1)* *(vrstva: databáze)*
- **AK3:** Když se příkazem na serveru nastavuje heslo o délce 11 znaků, pak se nepřijme; o délce 12 znaků se přijme. *(zdroj: Z-1/AK1)* *(vrstva: kód)*
- **AK4:** Když se příkazem na serveru nastavuje heslo o délce 256 znaků, pak se přijme; o délce 257 znaků se nepřijme. *(zdroj: Z-1/AK1)* *(vrstva: kód)*
- **AK5:** Když z jedné IP adresy proběhne 5 neúspěšných pokusů o přihlášení během 15 minut a šestý pokus pošle správné heslo, pak se přihlášení odmítne a žádná session nevznikne. *(zdroj: Z-1/AK3)* *(vrstva: API)*
- **AK6:** Když z jedné IP adresy proběhnou 4 neúspěšné pokusy během 15 minut a pátý pošle správné heslo, pak se přihlášení povede. *(zdroj: Z-1/AK3)* *(vrstva: API)*
- **AK7:** Když z jedné IP adresy proběhne 5 neúspěšných pokusů a po nich dva odmítnuté pokusy, pak se oba odmítnuté pokusy započítají jako neúspěšné (v záznamu pokusů je 7 neúspěšných) a adresa zůstává zablokovaná. *(zdroj: Z-1/AK3)* *(vrstva: API, databáze)*
- **AK8:** Když od neúspěšných pokusů z jedné IP adresy uplynulo víc než 15 minut, pak se tyto pokusy do limitu nepočítají a přihlášení se správným heslem projde. *(zdroj: Z-1/AK3)* *(vrstva: API, databáze)*
- **AK9:** Když na účet za posledních 15 minut připadá 20 neúspěšných pokusů z různých IP adres (z každé nejvýš 5) a z nové IP adresy přijde pokus se správným heslem, pak se odmítne. *(zdroj: Z-1/AK3)* *(vrstva: API)*
- **AK10:** Když na účet za posledních 15 minut připadá 19 neúspěšných pokusů z různých IP adres a z nové IP adresy přijde pokus se správným heslem, pak se přihlášení povede. *(zdroj: Z-1/AK3)* *(vrstva: API)*
- **AK11:** Když z jedné IP adresy proběhly 4 neúspěšné pokusy během 15 minut a pak přijde současně 10 pokusů se špatným heslem, pak se heslo zkontroluje nejvýš u jednoho z nich (ostatní se odmítnou bez kontroly), v záznamu pokusů je z této adresy celkem 14 neúspěšných a následný pokus se správným heslem se odmítne. *(zdroj: Z-1/AK3)* *(vrstva: API, databáze)*
- **AK12:** Když na účet připadá za posledních 15 minut 18 neúspěšných pokusů z různých IP adres (z každé nejvýš 5) a z několika dalších, dosud čistých adres přijde současně 10 pokusů, pak se heslo zkontroluje nejvýš u dvou z nich (limit účtu 20 se nepřekročí) a každý další pokus s tímto účtem se odmítne i se správným heslem. *(zdroj: Z-1/AK3)* *(vrstva: API, databáze)*
- **AK13:** Když se majitelka úspěšně přihlásí, pak odpověď nastaví cookie `__Host-session` s příznaky HttpOnly, Secure a SameSite=Lax (a bez atributu Domain, s Path=/). *(zdroj: Z-1/AK4)* *(vrstva: API)*
- **AK14:** Když se majitelka úspěšně přihlásí, pak tabulka session obsahuje jen otisk obsahu cookie a samotná hodnota cookie se v databázi nenajde. *(zdroj: Z-1/AK4)* *(vrstva: databáze)*

## Mimo rozsah

- Úspěšné přihlášení, špatné heslo, vypršení po 12 hodinách, odhlášení a zrušení všech přihlášení po změně hesla: US-08.
- Ověřování přihlášení u každé operace správy: TK-02.
- Ochrana proti podvrženým požadavkům z cizích webů (Origin): TK-02.

## Otázky pro zadavatele

Žádné.
