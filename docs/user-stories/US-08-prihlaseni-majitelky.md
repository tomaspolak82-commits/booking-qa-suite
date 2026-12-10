# US-08: Přihlášení majitelky

Jako majitelka chci se přihlásit svým heslem a po práci se odhlásit, abych měla správu rezervací jen pro sebe a nikdo cizí do ní nevstoupil.

## Kontext

Majitelka je jediný uživatel, který se přihlašuje; heslo jí nastaví správce příkazem na serveru, klienti účet nemají. Přihlašuje se na začátku práce se správou rezervací. Po přihlášení vidí správu, po odhlášení nebo po uplynutí doby přihlášení ji vidět nesmí.

## Akceptační kritéria

- **AK1:** Když majitelka zadá na přihlašovací stránce správné heslo, pak je přihlášená a vidí správu rezervací. *(zdroj: Z-1)*
- **AK2:** Když majitelka zadá špatné heslo, pak se nepřihlásí, zůstane na přihlašovací stránce a uvidí hlášku „Nesprávné heslo.“. *(zdroj: Z-1/AK2)*
- **AK3:** Když od přihlášení uplyne méně než 12 hodin (např. 11 hodin 59 minut), pak je majitelka stále přihlášená, i když celou dobu pracovala. *(zdroj: Z-1/AK5)*
- **AK4:** Když od přihlášení uplyne 12 hodin, pak přihlášení vyprší, i kdyby majitelka mezitím stále pracovala (doba se neprodlužuje), a další akce ve správě ji vyzve k novému přihlášení. *(zdroj: Z-1/AK5)*
- **AK5:** Když se majitelka odhlásí, pak přihlášení přestane platit okamžitě: návrat na stránku správy ji pošle zpět na přihlášení a staré přihlášení nejde znovu použít. *(zdroj: Z-1/AK5)*
- **AK6:** Když správce změní majitelce heslo, pak přestanou platit všechna její dosavadní přihlášení (např. i ve druhém prohlížeči) a musí se přihlásit novým heslem. *(zdroj: Z-1/AK6)*

## Mimo rozsah

- ukládání hesla jako otisku, parametry otisku a délka hesla (12 až 256 znaků): TK-01
- omezení počtu pokusů po 5 neúspěšných z jedné IP adresy a 20 na účet, vlastnosti cookie přihlášení: TK-01
- ověření přihlášení u každé operace správy a ochrana formulářů před cizími weby: TK-02

## Otázky pro zadavatele

Žádné.
