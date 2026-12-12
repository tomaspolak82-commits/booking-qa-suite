# booking-qa-suite

Automatizované E2E testy (Playwright, TypeScript) pro rezervační systém massage-booking. Agenti navrhují, píšou, kontrolují a vyhodnocují testy; Tomáš rozhoduje o požadavcích, o tom, co je chyba, a o tom, co je hotovo.

## Aplikace pod testem

Rezervační systém pro jednu masérku. Klient bez registrace vybere službu, místo (u masérky, nebo u sebe doma), den a volný čas a odešle rezervaci s kontaktem; před odesláním ho prověří ochrana proti robotům (ALTCHA). Majitelka po přihlášení potvrzuje, ruší a zapisuje rezervace, blokuje časy, spravuje služby, rozvrh a kartotéku klientů a čte auditní log.

Kód je v `app_src/` (klon zafixovaný na commitu podle `docs/decisions.md`), jen pro čtení. Specifikace: `app_src/docs/spec.md`.

## Kde co je

- `docs/user-stories/`: schválené user stories a technická kritéria, zdroj očekávaných výsledků
- `docs/strategy.md`: rozsah, rizika, vrstvy ověření, lokátory, data
- `docs/plan.md` (fáze a postupy), `docs/decisions.md` (rozhodnutí a nálezy)
- `tests/`: testy (kroky a ověření), `pages/`: page objecty, jediné místo s lokátory
- `support/`: fixtures (databáze, hodiny serveru) a příprava dat, `data/`: testovací hodnoty
- `scripts/`: spouštění, brána, schvalování; `reports/`: záznamy běhů a výsledky

## Příkazy

- Testy: `npm test` (celá sada) nebo `npm test -- --tag @US-05/AK3` (story, kritérium, test case `@TC-05-01`, `@smoke`). Jiná cesta není, `npx playwright test` konfigurace odmítne. Exit 3 = `BLOKOVÁNO` (prostředí).
- Kontrola user stories: `npm run check:stories`; testy pomocných skriptů: `npm run test:scripts`
- `npm run gate` a `npm run approve` pouští jen Tomáš ve svém terminálu.

## Vždy platí

- Očekávaný výsledek ber z akceptačního kritéria a specifikace. Když aplikace ukazuje něco jiného, je to nález, ne nová hodnota do testu.
- Když test odhalí chybu aplikace, test zůstane, jak je. Napiš krok, očekávání podle AK, skutečnost a důkaz (trace, snímek) a zastav se.
- Čekej na stav aplikace (`await expect(locator).toBeVisible()`), ne na čas. Že test něco ověřuje, dokládá nezávislé review `test-reviewer` proti test casu a AK; stabilitu tři běhy po sobě bez opakování.
- Lokátor patří do page objectu v `pages/`, test volá jeho metody.
- Každý test si připraví vlastní data a po sobě je uklidí; ověřuje jen to, co sám připravil.
- Když něco chybí (databáze neběží, prvek nemá lokátor, kritérium je nejasné), napiš `BLOKOVÁNO: důvod` a skonči. Náhradní data ani náhradní test nevymýšlej.
- Měň jen `tests/`, `pages/`, `support/`, `data/` a `docs/` podle úkolu. `app_src/`, `scripts/`, `.claude/`, `CLAUDE.md`, `package.json` a `playwright.config.ts` jsou soudci: změnu navrhni Tomášovi.
- Testy běží jen lokálně proti `app_src/` a databázi `booking_qa_test`, nikdy proti nasazené ukázce.
- Soubory `.env` a jejich varianty neotvírej žádným nástrojem.
- Po dokončeném kroku lokální commit s výstižnou zprávou v angličtině. Push dělá jen Tomáš.
- Jedna user story = jedna dávka: dokončit, zkontrolovat, commitnout, pak `/clear`.

## Jazyk

Dokumenty, test casy a reporty česky, jednoduše. Kód, názvy souborů, komentáře v kódu a commit zprávy anglicky.
