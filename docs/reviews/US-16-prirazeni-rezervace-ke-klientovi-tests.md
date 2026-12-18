# Review testů: US-16 přiřazení rezervace ke klientovi

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-16-prirazeni-rezervace-ke-klientovi-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | TC-16-09 neuklízel vlastní booking_submissions a altcha_used_challenges | střední | opraveno: nová místní fixtura `support/us16-client-fixtures.ts` registruje adresu i řešení před odesláním a uklízí je ve finally i při pádu |
| 2 | TC-16-09 nepřipravoval pravidla, prázdný den, otevírací dobu a hodiny | nízká | opraveno: explicitní nastavení pravidel, kontrola dne a hodin, serverové poledne před nabídkou |
| K2-11 | `TC-16-11` (`tests/us-16/manual-booking-client.spec.ts:50`) hledal `client.created` pod ID rezervace (`bookingId`), takže ověření procházelo vždy | nízká | opraveno (Gemini, opravy z kritiky 2): nahrazeno počtem `assignData.auditCount('client.created')` před a po uložení a ověřením, že k `clientE.id` nepřibyl žádný záznam (`assignData.audit(clientE.id)`) |

Navíc TC-16-08 nyní obsahuje přímou aserci pro lint (`expect(...).resolves.toBeUndefined()`), podrobné aserce závodu zůstaly v pomocníku. Sdílené fixtury se neměnily. `npx tsc --noEmit -p .`: exit 0; lint čistý.

Před opravou: `reports/runs/2026-12-13T10-24-58-151Z-_US-16/record.json`, `reports/runs/2026-12-13T10-25-50-011Z-_US-16/record.json`, `reports/runs/2026-12-13T10-26-44-334Z-_US-16/record.json` — vždy 20/21.

Po všech opravách konečné tři po sobě jdoucí běhy, vždy **20/21 passed, 1 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T11-00-28-088Z-_US-16/record.json`
- `reports/runs/2026-12-13T11-01-21-195Z-_US-16/record.json`
- `reports/runs/2026-12-13T11-02-15-636Z-_US-16/record.json`

Mezilehlé běhy `2026-12-13T10-40-49-845Z-_US-16`, `2026-12-13T10-41-44-615Z-_US-16`, `2026-12-13T10-42-37-932Z-_US-16` předcházely opravě lintové aserce a nejsou konečným důkazem současného otisku.

Jediný pád: TC-16-07, vždy `failed` na řádku 57; server odmítne opakované potvrzení, ale UI neukáže požadovanou hlášku (BUG-009). `check:done` čeká pouze na schválení tohoto reportu. Samostatnou vrstvu „kód“ review neuvádí. Nezávislé review bylo statické, opravy a běhy provedl builder.

Otisk vstupů: 58dc40b776823971fa9830fa1a9bf2b2b9c25d940289793c150586372469632c

Po opravě z kritiky 2 (#11) tři po sobě jdoucí běhy celé US-16, pokaždé **20/21 passed, 1 failed** (schválený `BUG-009` v `TC-16-07`), 0 skipped, 0 missing:

- `reports/runs/2026-12-14T06-53-56-957Z-_US-16/record.json`
- `reports/runs/2026-12-14T06-55-10-701Z-_US-16/record.json`
- `reports/runs/2026-12-14T06-56-30-840Z-_US-16/record.json`

Otisk vstupů: 8fbfb5fd3b0b4e11893db16925c0592a73fe41046bf48e4ee73a32c69a719325

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: da45b36ee2ef2bb2a4f7742cc0b71d22484e64167e325c190427547d5510444a

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: Testy dávky se od posledního zápisu nezměnily; změnili se jen soudci běhu (362a08a) a sdílené page objecty (5234223, baded74), jejichž review je bez výhrad k této dávce.

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: 7693d043f8a6e8de7cc2b6e6597a9be781705750278728dd3b53030ce34b952b
