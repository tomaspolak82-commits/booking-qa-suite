# Review testů: US-16 přiřazení rezervace ke klientovi

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-16-prirazeni-rezervace-ke-klientovi-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-16-09 neuklízel vlastní booking_submissions a altcha_used_challenges | střední | opraveno: nová místní fixtura `support/us16-client-fixtures.ts` registruje adresu i řešení před odesláním a uklízí je ve finally i při pádu |
| 2 | TC-16-09 nepřipravoval pravidla, prázdný den, otevírací dobu a hodiny | nízká | opraveno: explicitní nastavení pravidel, kontrola dne a hodin, serverové poledne před nabídkou |

Navíc TC-16-08 nyní obsahuje přímou aserci pro lint (`expect(...).resolves.toBeUndefined()`), podrobné aserce závodu zůstaly v pomocníku. Sdílené fixtury se neměnily. `npx tsc --noEmit -p .`: exit 0; lint čistý.

Před opravou: `reports/runs/2026-12-13T10-24-58-151Z-_US-16/record.json`, `reports/runs/2026-12-13T10-25-50-011Z-_US-16/record.json`, `reports/runs/2026-12-13T10-26-44-334Z-_US-16/record.json` — vždy 20/21.

Po všech opravách konečné tři po sobě jdoucí běhy, vždy **20/21 passed, 1 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T11-00-28-088Z-_US-16/record.json`
- `reports/runs/2026-12-13T11-01-21-195Z-_US-16/record.json`
- `reports/runs/2026-12-13T11-02-15-636Z-_US-16/record.json`

Mezilehlé běhy `2026-12-13T10-40-49-845Z-_US-16`, `2026-12-13T10-41-44-615Z-_US-16`, `2026-12-13T10-42-37-932Z-_US-16` předcházely opravě lintové aserce a nejsou konečným důkazem současného otisku.

Jediný pád: TC-16-07, vždy `failed` na řádku 57; server odmítne opakované potvrzení, ale UI neukáže požadovanou hlášku (BUG-009). `check:done` čeká pouze na schválení tohoto reportu. Samostatnou vrstvu „kód“ review neuvádí. Nezávislé review bylo statické, opravy a běhy provedl builder.

Otisk vstupů: 58dc40b776823971fa9830fa1a9bf2b2b9c25d940289793c150586372469632c
