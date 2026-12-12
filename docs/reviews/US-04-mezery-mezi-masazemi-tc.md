# Schválení test casů: US-04-mezery-mezi-masazemi

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12. Soubor dřív schválil Tomáš; toto schválení platí pro verzi po doplnění mezer.

## Posouzení

- **Změna:** nový TC-04-40 (US-04/AK7): masáž u nás končící ve 12:00 před blokací od 12:00 projde i s pauzou u nás 15; protějšek v D2 s rezervací u nás místo blokace ukazuje, že pauza u nás je zapnutá. Doplňuje mezeru z review `docs/reviews/US-04-mezery-mezi-masazemi-tests.md` (2026-12-12, nález 1, střední): TC-04-13 a 14 zkoušejí blokaci jen s pauzou u nás 0 a novou masáží u klienta, takže chyba „kolem blokace se počítá pauza u nás“ by prošla. Opírá se o obecné pravidlo specifikace R-02/AK7 („Mezi masáží a blokací se pauza nevyžaduje“), US-04/AK7 je jeho příklad.
- **Druhý názor (kritik Sonnet):** oba očekávané seznamy časů přepočítal ručně proti `availability.ts` a sedí; citace a ID v pořádku.
- **Poznámky:** TC-04-40 zatím nemá test; napíše ho `test-builder` po doběhnutí brány (během ní se do `tests/` nepíše). Číslo 40 navazuje na dávku 2 (TC-04-21 až 39).
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; `check:tc` formát bez výhrad.

Druhý názor: docs/reviews/tc-gaps-2026-12-12/critic-sonnet.md
Schváleno: ee3eeddecf665365549f65e6e2ab008bec9d1bdadcb616ce22157aacfc8f2d98
