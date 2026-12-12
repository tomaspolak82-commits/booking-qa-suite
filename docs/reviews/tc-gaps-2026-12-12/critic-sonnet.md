# Druhý názor: doplnění mezer v test casech US-03 až 09 (2026-12-12)

Kritik (subagent `critic`, Sonnet, čistý kontext) posoudil rozdíl šesti souborů v `docs/test-cases/` proti kódu v `app_src`, user stories a testům. Nic neměnil ani nespouštěl (jen čtení). Text níže je jeho zpráva, zkrácená o formální úvod; jak se s nálezy naložilo, je v posouzení každé dávky (`docs/reviews/<dávka>-tc.md`).

STAV: JEN DROBNOSTI

## Nálezy

1. [nízká] US-08 TC-08-08, Předpoklady: věta „Správu v odpovědi test pozná podle značek: prvek `nav` „Správa“ a tlačítko `button` „Odhlásit““ platí jen pro `/sprava`; upravený krok 2 už říká, že na `/sprava/klienti` tlačítko není. Builder by mohl u `/sprava/klienti` hledat tlačítko a test by falešně padal. Důkaz: `tests/us-08/logout.spec.ts:21-22` u klientů kontroluje jen `showsNavigation`; `admin-section.tsx:59-61`. Oprava: doplnit „na `/sprava/klienti` jen `nav`“.
2. [nízká] US-06 TC-06-10 krok 3: citace `booking-section.tsx:11` je jen typ `BookingQuery`, čtení `misto` je na ř. 27-28; `page.tsx:7` je komentář. Text je pravdivý (`pages/booking-offer.ts:77`). Oprava: citovat `booking-section.tsx:27-29`.
3. [nízká] US-06 TC-06-10: test otevírá nabídku odkazem i v kontrolním odeslání (krok 5, `tests/us-06/phone-spellings.spec.ts:137`); text kroku 5 „otevře novou nabídku“ tomu neodporuje, jen to neříká.
4. [nízká] US-05 TC-05-37: odkaz na booking-qa-evaluator bez místa, kde ho čtenář dohledá. Oprava: odkaz na rozhodnutí v `docs/decisions.md`.
5. [nízká, mimo test casy] `docs/decisions.md` ř. 317-323: zapsat, že mezery jsou doplněné a soubory se musí znovu schválit.

## Kontrola podle úprav

1. US-03 „Dny“: v pořádku; odpovídá `support/clock-days.ts:4, 30, 46, 62`; odkaz na US-04-mrizka-zacatku „Den přechodu a kontrolní den“ existuje.
2. US-04 TC-04-40: seznamy ručně přepočítané proti `availability.ts:69-70, 113, 117-123`. Den D (blokace 12-13, kolem blokace pauza 0): vypadnou jen 11:30, 12:00, 12:30, zůstane 12 časů jako v textu. Den D2 (rezervace u nás 12-13, pauza u nás 15): vypadnou 11:00 až 13:00, zůstane 10 časů jako v textu; odmítnutí `SLOT_TAKEN` (PAUSE se mapuje na `SLOT_TAKEN`, ř. 133). Citace ř. 112-113 správně. Kroky 3 a 4 se neovlivňují. ID TC-04-40 je volné. Test zatím chybí (úkol pro buildera).
3. US-05 TC-05-37 a TC-05-44: citace správné (`schema.ts:30` unique, `api.ts:167` zámek, `api.ts:175-176` `findByFormToken`); věta o odmítnutí druhého zápisu databází odpovídá kódu a test to zachytí (`booking-repeated-submission.spec.ts:189-200`). Zmínka o mutantech v souboru nezůstala.
4. US-06 TC-06-18: v pořádku (`api.ts:462-466`, `admin-actions.ts:223-226`, `owner-bookings.spec.ts:177-190`). TC-06-10: nálezy 2 a 3.
5. US-08: citace správné, text pravdivý, odpovídá `pages/owner-admin-page.ts:50-52` a `logout.spec.ts:20-22`; jediný rozpor je nález 1.
6. US-09 TC-09-04: v pořádku (`repository.ts:165-171`, `pending-bar-confirm.spec.ts:23-34, 41-48`).

Ze seznamu mezer nic nechybí; US-05/AK11 s prázdným polem `address` už pokrývá TC-05-28 (`booking-submission-resilience.spec.ts:14`).

Neposouzeno: kritik nespouštěl `check:tc` ani testy; TC-08-13 neporovnával s testem.
