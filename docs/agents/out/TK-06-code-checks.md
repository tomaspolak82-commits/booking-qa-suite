# TK-06 — kontroly kódu TC-06-83, TC-06-85 a TC-06-86

Kontroloval Codex 2026-12-13 podle bodu 6 aktuálního `docs/agents/reviewer.md`. Rozsah určuje `docs/test-cases/TK-06-uloziste-auditu-a-technicky-log.md` a AK18, AK21, AK22 v `docs/user-stories/TK-06-auditni-a-technicky-log.md`. Kontrolovaný commit aplikace: `2566264c22dd7e7ec74fc0ed8bc2db9358b3572d`.

Pouze čtení zdrojů. „Splněno“ níže znamená statický závěr z uvedeného kódu, nikoli výsledek spuštění. Testy, překladač, mutace ani databázové příkazy nebyly spuštěny. Čísla řádků byla ověřena v současných souborech.

## TC-06-83 — české texty všech auditních akcí / AK18

| Krok | Soubor:řádek | Co v kódu je a závěr | Výsledek |
|---|---|---|---|
| 1. Úplný seznam povolených akcí | `app_src/src/modules/audit/contracts.ts:5`, `:30`; `app_src/src/modules/audit/db/schema.ts:6`, `:57`; `app_src/migrations/0019_phase9-client-delete.sql:4` | `AUDIT_ACTIONS` obsahuje 22 kódů; odvozuje se z něj typ `AuditAction` i databázové omezení ve schématu. Poslední migrace omezení uvádí stejných 22 kódů. Stav nasazené databáze nebyl kontrolován. | splněno |
| 2. Najít text každé akce | `app_src/src/texts/cs.ts:304`; `app_src/src/app/sprava/audit/audit-text.ts:8`; `app_src/src/app/sprava/audit/audit-section.tsx:170` | Všech 22 akcí má vlastní český text, viz soupis níže. `ACTION_TEXTS` je přiřazení `t.actions` typu `Record<AuditAction, string>` a výpis používá `ACTION_TEXTS[entry.action]`. | splněno |
| 3. Text není prázdný ani roven kódu | `app_src/src/texts/cs.ts:305` až `:326`; `app_src/tests/integration/shared-audit.test.ts:46`, `:47` | Ruční porovnání všech dvojic: žádný text není prázdný ani shodný s kódem. Existující integrační kontrola porovnává seznamy klíčů a odmítá prázdný text po `trim()`. Sama neodmítá text shodný s kódem; v dnešních datech takový text není. | splněno pro aktuální data |
| 4. Nová akce bez textu shodí kontrolu | `app_src/tests/integration/shared-audit.test.ts:46`; `app_src/src/app/sprava/audit/audit-text.ts:8` | Existující aserce porovnává seřazené klíče textů s celým `AUDIT_ACTIONS`. Při myšlenkovém přidání jedné nové akce pouze do seznamu by porovnávala 22 klíčů proti 23 kódům; rovnost nemůže platit. To je přímý statický důkaz citlivosti kontroly. Navíc je zde typová vazba přes `Record`. Skutečná mutace ani překlad nebyly provedeny. | splněno staticky; selhání za běhu neověřeno |

Soupis z `app_src/src/texts/cs.ts`:

| Akce | Český text | Řádek |
|---|---|---:|
| `booking.created` | Nová rezervace | 305 |
| `booking.confirmed` | Rezervace potvrzena | 306 |
| `booking.cancelled` | Rezervace zrušena | 307 |
| `booking.updated` | Rezervace upravena | 308 |
| `booking.deleted` | Rezervace smazána | 309 |
| `service.created` | Služba přidána | 310 |
| `service.updated` | Služba upravena | 311 |
| `service.deactivated` | Služba vypnuta | 312 |
| `service.activated` | Služba znovu zapnuta | 313 |
| `service.deleted` | Služba smazána | 314 |
| `schedule.updated` | Změněna pracovní doba | 315 |
| `rules.updated` | Změněna pravidla rezervací | 316 |
| `contact.updated` | Změněn kontaktní telefon | 317 |
| `block.created` | Blokace přidána | 318 |
| `block.removed` | Blokace odstraněna | 319 |
| `booking.client_assigned` | Rezervace přiřazena klientovi | 320 |
| `client.created` | Nový klient v kartotéce | 321 |
| `client.updated` | Karta klienta upravena | 322 |
| `note.created` | Poznámka přidána | 323 |
| `note.updated` | Poznámka změněna | 324 |
| `note.deleted` | Poznámka smazána | 325 |
| `client.deleted` | Klient smazán | 326 |

**Výsledek TC-06-83: splněno staticky.** Tvrzení v oddílu Pro automatizaci, že chybějící text hlídá „jen překladač“, není úplné: v současném kódu existuje také výše uvedená integrační aserce. Její výsledek nebyl převzat ani ověřen spuštěním. Tvrzení, že `next build` automaticky provádí typovou kontrolu a skončí chybou, je **neověřeno v kódu**: `app_src/next.config.ts:3` sice neobsahuje `ignoreBuildErrors`, ale chování buildu je vlastnost Next.js, nikoli důkaz z této konfigurace.

## TC-06-85 — nejvýš 51 načtených řádků / AK21

| Krok | Soubor:řádek | Co v kódu je a závěr | Výsledek |
|---|---|---|---|
| 1. Velikost zobrazené stránky | `app_src/src/modules/audit/contracts.ts:42`; `app_src/src/modules/audit/api.ts:45`; `app_src/src/app/sprava/audit/audit-section.tsx:93`, `:165` | `AUDIT_PAGE_SIZE = 50`. API vrací `rows.slice(0, AUDIT_PAGE_SIZE)` a výpis iteruje právě vrácené `entries`. Na stránce je nejvýš 50 záznamů, při dostatku dat 50. | splněno |
| 2. Počet řádků požadovaných pro první stránku | `app_src/src/app/sprava/audit/audit-section.tsx:83`; `app_src/src/modules/audit/contracts.ts:53`; `app_src/src/modules/audit/api.ts:42`, `:43` | Výchozí stránka je 1. Offset je `(page - 1) * 50`, tedy 0; limit je `AUDIT_PAGE_SIZE + 1`, tedy 51. Hodnota limitu nevychází z uživatelského vstupu. | splněno |
| 3. Omezení přímo v dotazu | `app_src/src/modules/audit/db/repository.ts:23`, `:28`, `:29`; `app_src/src/db/client.ts:3`, `:17`; `app_src/src/modules/audit/api.ts:45` | Select nad `auditLog` předává `.limit(query.limit)` a `.offset(query.offset)` builderu Drizzle pro PostgreSQL. Teprve po návratu dotazu API ořízne výsledek na 50; `hasNext` je `rows.length > 50`. Omezení tedy není pouze dodatečný `slice` nad všemi řádky. | splněno pro aplikační kód |

Další zdrojový důkaz: `app_src/tests/integration/shared-audit.test.ts:88` obsahuje kontrolu SQL odeslaného přes `pg.Client.query`; na řádku 103 hledá parametrizované `limit` a na řádku 105 očekává hodnotu 51. Tento test nebyl spuštěn. Převod `.limit(51)` knihovnou Drizzle na skutečný SQL limit a skutečný počet vrácených řádků jsou **neověřeno v kódu** v rozsahu tohoto čtení — implementace ORM ani databázový běh nebyly kontrolovány.

**Výsledek TC-06-85: splněno ve zdrojovém kódu aplikace.** Počet řádků skutečně načtených z databáze nebyl měřen.

## TC-06-86 — ochrana technického logu / AK22

| Krok | Soubor:řádek | Co v kódu je a závěr | Výsledek |
|---|---|---|---|
| 1. Zápis chyby s nastraženou zprávou | `app_src/src/shared/log.ts:14`, `:16`, `:21` | `logError` přijímá `error?: unknown` a předává jej pouze `databaseErrorCode`. Ten čte `code` a případně `cause`, nikdy `message` ani `stack`. Obsah jména, telefonu, hesla, tokenu a adresy databáze vložený pouze do zprávy chyby nemá v prohlédnuté funkci cestu do výstupu. Žádné skutečné ani nastražené tajné hodnoty nebyly vytvořeny nebo vypsány. | splněno staticky pro nepropagování zprávy |
| 2. Určit řádek, který by šel do logu | `app_src/src/shared/log.ts:15`, `:16`, `:24`, `:27` | Jediný výstup funkce je `console.error(JSON.stringify({ level: "error", event, operation, dbCode: databaseErrorCode(error), id }))`. `id` pochází z `randomUUID`; `dbCode` je první řetězec odpovídající `^[0-9A-Z]{5}$` v nejvýš pěti procházených objektech, jinak `none`. Jde o rekonstrukci z kódu, ne zachycený řádek za běhu. | splněno staticky pro tvar výstupu; skutečné zachycení neprovedeno |
| 3. Porovnat pole a přítomnost nastražených hodnot | `app_src/src/shared/log.ts:16`, `:22` až `:27` | Výstup má pět polí: `level`, `event`, `operation`, `dbCode`, `id`. AK22 dovoluje pouze `event`, `operation`, `id`; navíc jsou `level` a `dbCode`. Zpráva chyby se neserializuje, takže uvedená ochrana zprávy je v kódu zachovaná, ale požadavek přesného seznamu polí porušen. | nesplněno |

**Výsledek TC-06-86: nesplněno — dvě nepovolená pole.** Závěr vznikl přímo čtením `log.ts`, nikoli převzetím dřívějšího review nebo výsledků TC-06-87. Není tím prokázána odolnost vůči libovolným objektům s gettery či `toJSON`, ani ochrana jiných logovacích cest; TC zde sleduje hodnoty vložené do zprávy chyby. Skutečné zachycení výstupu, konkrétní porovnání s nastraženými hodnotami a vlastnosti `randomUUID` jsou bez spuštění či čtení implementace runtime **neověřeno v kódu**.

## Rozsah ověření a změny

Přečteny uvedené kontrakty, slovník českých textů, mapování a vykreslování auditu, API a repository, relevantní schéma a migrace, technický logger, zapojení databázového klienta, konfigurace Next.js a relevantní existující integrační aserce. Knihovní implementace, provozní logy, databáze ani ostatní test casy nebyly kontrolovány. `CLAUDE.md`, `.claude` ani `.env` nebyly čteny.

Vytvořen pouze `docs/agents/out/TK-06-code-checks.md` podle výslovně zadané cesty. Aplikační a testový kód zůstal beze změny; žádné testy ani databázové operace nebyly spuštěny.
