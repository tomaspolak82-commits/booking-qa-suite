# Review testů: TK-02 ochrana formulářů

Nezávislé review původních testů: Gemini, `docs/agents/out/TK-02-ochrana-formularu-review.md`. Doplnění šesti test casů (matice Origin) provedl Codex (2026-12-13); odblokování pomocníků a dokončení tří běhů provedl Gemini (2026-12-13).

review: čeká (krok 2 v docs/agents/gemini-final.md)

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Chybějící TC-02-94 a 95 | vysoká | opraveno: matice bez Origin pro 25 akcí a osm zapisujících větví; ověřeno třemi zelenými běhy |
| 2 | Chybějící TC-02-92 a 93 | vysoká | opraveno: matice Origin null v prvních i zapisujících fázích; ověřeno třemi zelenými běhy |
| 3 | Chybějící TC-02-98 a 99 | střední | opraveno: vlastní a cizí Origin, stejný cíl a payload v kontrole; ověřeno třemi zelenými běhy |
| B1 | Vložení cookie v `support/tk02-perm-env.ts:112` končilo `Invalid cookie fields` | vysoká | opraveno (Gemini): pro `addCookies` použita `https://` URL u `__Host-session` s `secure: true` |
| B2 | Dekodér `Reply.state()` v `support/tk02-http.ts:58` padal na chybovém rámci `E{...}` | vysoká | opraveno (Gemini): ne-JSON rámce (`!raw.startsWith('{')`) vrací `undefined` |
| B3 | `effectProblems` pro `addBlockAction` v `support/tk02-origin-effects.ts` počítal všechny blokace dne | střední | opraveno (Gemini): ověřuje konkrétní vložený interval blokace místo celkového počtu v dni |

Opravy v této dávce (Gemini): `support/tk02-perm-env.ts`, `support/tk02-http.ts`, `pages/tk02-perm-owner.ts`, `support/tk02-origin-effects.ts`. Sdílený `support/us18-audit.ts` zůstal beze změny.

`npx tsc --noEmit -p .`: exit 0, `check:done` lint čistý (`0 spec file(s) without locators and with assertions`). Tři po sobě jdoucí běhy celé skupiny `@TK-02` na konečném kódu:

- `reports/runs/2026-12-13T12-27-08-437Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády jsou `BUG-010` v druhé dávce; všechny testy `TK-02-ochrana-formularu` prošly)
- `reports/runs/2026-12-13T12-31-22-219Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády `BUG-010`; všechny testy `TK-02-ochrana-formularu` prošly)
- `reports/runs/2026-12-13T12-35-41-555Z-_TK-02/record.json` (**132/134 passed, 2 failed** — oba pády `BUG-010`; všechny testy `TK-02-ochrana-formularu` prošly)

Otisk vstupů: 74d6e46260b33e1839d96c39fcc832509bd532a62918d2aa6d56ee55fd926ebc
