# Review testů: TK-02 ochrana formulářů — BLOKOVÁNO

Nezávislé review podle pipeline: Gemini, `docs/agents/out/TK-02-ochrana-formularu-review.md`, nad původními testy. Doplnění testů, běhy a následující kontrolu nové implementace provedl Codex (builder), 2026-12-13; nová implementace nemá opakované nezávislé review a její nezávislost je nižší.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Chybějící TC-02-94 a 95 | vysoká | opraveno v kódu: matice bez Origin pro 25 akcí a osm zapisujících větví; běhové ověření celé matice BLOKOVÁNO společnými pomocníky, nález není uzavřen jako ověřený |
| 2 | Chybějící TC-02-92 a 93 | vysoká | opraveno v kódu: matice Origin null v prvních i skutečně zapisujících fázích; ověření BLOKOVÁNO, nález není uzavřen jako ověřený |
| 3 | Chybějící TC-02-98 a 99 | střední | opraveno v kódu: vlastní a cizí Origin, stejný cíl a payload v kontrole; ověření většiny větví BLOKOVÁNO |

Nové soubory: `tests/tk-02/tk02-origin-admin-matrix.spec.ts`, `tk02-origin-public-matrix.spec.ts`, `tk02-origin-writing-matrix.spec.ts`; `pages/tk02-origin-phases.ts`; `support/tk02-origin-{fixtures,matrix,phases,effects}.ts`. Sdílené původní pomocníky jsem neměnil. Matice má sedm skupin správy a tři zbývající veřejné akce; potvrzení z přehledu je ve skupině správy. Navíc pokrývá osm zapisujících cest a varovné první fáze včetně druhého a třetího kroku ruční rezervace s clientChecked.

Kontroly nové implementace builderem: před/po odmítnutí celý cílový řádek, celkový audit, relace a vlastní pokusy/odeslání; pozitivní kopie mění jen Origin a zachovává cookie, pole a cíl; cílové otisky vznikají legitimním dotazem bez změny cíle/auditu. Ověření pozitivních účinků porovnává řádky s odeslanými hodnotami. Vzory vznikají z prohlížeče, lokátory jsou v pages a úklid vlastních ochran je registrován před odesláním. Toto je kontrola zdrojů, nikoli náhrada běhu.

`npx tsc --noEmit -p .`: exit 0, lint čistý. Před doplněním šest test casů nemělo test, plná trojice před opravou proto není k dispozici. Po doplnění tři po sobě jdoucí běhy celé TK-02:

- `reports/runs/2026-12-13T10-49-59-297Z-_TK-02/record.json`
- `reports/runs/2026-12-13T10-51-55-761Z-_TK-02/record.json`
- `reports/runs/2026-12-13T10-53-50-200Z-_TK-02/record.json`

Každý **8/134 passed, 126 failed, 0 skipped, 0 missing**. Z nových větví prošly třikrát veřejná rezervace a přihlášení bez Origin i s vlastním Origin. Dále prošly původní TC-02-96 a 97 a dvě kontroly klientského soukromí druhé dávky. Funkčnost ostatních nových větví netvrdím.

## Blokace sdílených pomocníků

- `support/tk02-perm-env.ts:112`: 105 testů celé skupiny končí na `browserContext.addCookies: Invalid cookie fields`; samotná ochrana se v nich neověří.
- `support/tk02-http.ts:58`: 15 testů končí na JSON parsování rámce `E{digest...}` při odpovědi frameworku. Refusal se nedočte. Oprava společného dekodéru zasahuje obě dávky.
- Společné `support/us18-audit.ts` a RSC čtení `support/tk02-http.ts:212` blokují další původní testy, viz review oprávnění správy.

Podle pipeline je změna těchto společných souborů zakázaná. Stav **BLOKOVÁNO**, `check:done` NOT DONE; nové BUG aplikace nevytvářím, protože prokázané pády jsou v testovacích pomocnících. K uzavření je nutná jejich samostatně povolená oprava, nové běhy a kontrola nové matice. Samostatný test case ve vrstvě „kód“ tato dávka nemá; TC-02-71 patří oprávnění správy.

Otisk vstupů: d1aa5dac1dc241d3ae29faef8e134ceef0cae024d01ef0d500dad691696b38a8
