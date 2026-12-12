# Druhý názor: test casy po doplňku soudců běhu (2026-12-12)

Kritik (subagent `critic`, Sonnet, čistý kontext) posoudil úpravy TK-05, TK-06, TK-07, US-15 a US-17 po doplňku soudců běhu proti AK, kódu soudců a aplikace. Nic neměnil ani nespouštěl. Zpráva zkrácená o formální úvod; jak se s nálezy naložilo, je v posouzení každé dávky (`docs/reviews/<dávka>-tc.md`).

STAV: JEN DROBNOSTI

## Nálezy

1. [střední] US-15 TC-15-01: krok 1 říká „kopie před spuštěním aplikace“, očekávaný výsledek a důkaz „kopie po spuštění“. Důkaz: `scripts/lib/test-db.mjs:136` (kopie vzniká v přípravě databáze před startem serveru), `:243-249`. Oprava: „kopie čerstvé databáze“ a poznámka, že aplikace při startu do nastavení nic nezapisuje.
2. [střední, domněnka] TK-06 TC-06-82: `reset` (14 migrací) a `migrate` (`spawnSync`) jdou přes službu, která vyřizuje požadavky po jednom; test se nemusí vejít do výchozího limitu 30 s (`playwright.config.ts:68`). Oprava: builder změří dobu a nastaví delší limit testu.
3. [nízká] TK-05 poznámky u TC-05-70: zastaralé citace `playwright.config.ts:31` (dnes `:75`) a `:56` (hodnota `'UTC'` je dnes na `:93`).
4. [nízká] TK-06 TC-06-87: „řádky mezi krokem 1 a 4 patří tomuto testu“ je silnější, než kód zaručuje; `/log` vrací celý chybový výstup procesu včetně výpisů Next.js (`preload.mjs:51-65`). Text ostatní řádky podle polí neposuzuje, riziko malé.
5. [nízká] TK-06 TC-06-86: poznámka „co zapíše Next.js sám, z kódu zjistit nejde“ nepřevzala nález z údržby (`docs/decisions.md`, Next.js při chybě vykreslení vypíše dotaz s `params`, jde zachytit přes `/log`).

## V pořádku

- TK-07 TC-07-61 až 65: štítky `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` jsou pro A a AA úplné (dokumentace axe-core přes Context7: `wcag22a` neexistuje, `wcag22aa` pokrývá pravidlo target-size). Stránky v TC-07-63 odpovídají všem `page.tsx` aplikace. Žádný zbytek „čeká na knihovnu“.
- TK-05 TC-05-71: citace `playwright.config.ts:81, 82, 94` sedí, `timeZone` v `GET /clock` existuje (`preload.mjs:84`); kontrola původu porovnává hostitele i s portem (`request-guard.ts:10-14`), druhý server projde.
- TK-06 TC-06-82: adresy a tělo služby sedí (`side-db.mjs:8-10`), úklid odpovídá `test-db.mjs:176-183`, počty migrací souhlasí.
- TK-06 TC-06-87: tvar `/log` sedí (`preload.mjs:74-81`), jeden worker (`playwright.config.ts:66`).
- US-17 TC-17-63: kontrola přepnutí role běží v každém běhu (`test-db.mjs:137`, `:146-160`).

## Drobnosti a otázky

- citace `test-db.mjs:245-249` začíná o řádek dřív; TC-17-63 míchá `set role` a `set local role`; TK-07 opakuje větu o „incomplete“ ve dvou odstavcích.
- Story TK-05/AK8 má štítek vrstvy „E2E, ruční“ a TK-06/AK23 „API, kód“; test casy jsou teď „E2E, databáze“ a „API“. Story mění jen Tomáš.
- Tři servery startují v každém běhu, i když je používá málo testů (cena neměřená; údržba měřila asi 1 s na běh u druhého serveru).

Neposouzeno: chování sdílené databáze mezi hlavním serverem a serverem New York při posunutých hodinách (`login_attempts`); skutečný běh `/log`, `/reset`, `/migrate`.
