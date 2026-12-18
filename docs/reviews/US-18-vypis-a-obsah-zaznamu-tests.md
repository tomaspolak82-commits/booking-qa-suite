# Review testů: US-18 výpis a obsah záznamů

Nezávislé review podle pipeline: Gemini, `docs/agents/out/US-18-vypis-a-obsah-zaznamu-review.md`. Vypořádání a běhy: Codex builder, 2026-12-13.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 1 | Opuštěný soubor audit-list-and-content.spec.ts obsahuje jen export a komentář | nízká | vědomě neřešeno: uživatelské instrukce zakazují mazat existující soubory bez výslovného pokynu; soubor nemá test ani vliv na pokrytí |
| 2 | CSS lokátor hodnoty v AuditBookingEdit | nízká | vědomě neřešeno: je zapouzdřený v pages a odpovídá stabilní vazbě dt/dd; samotné review připouští ponechání, změna aplikace pro test-id je mimo rozsah |
| K10 | `row.before ?? {}` v `tests/us-18/audit-entry-contents.spec.ts:233` nerozliší `null` a `{}` | nízká | opraveno (Gemini, opravy z kritiky): ověřeno v `app_src/src/modules/bookings/api.ts:390,403` (`before` je `{}`), změněno na přímé `expect(row.before).toEqual({})` |
| G-3 | Pád `TC-18-01` a `TC-18-07` v bráně kvůli `agoMinutes` (odsunutí z první stránky při >50 záznamech předchozích testů) | vysoká | opraveno (Gemini, opravy z kritiky): přidán nepovinný `agoMs` do `AuditSeed.write` (`now() - agoMs` ms, nikdy v budoucnosti, `agoMinutes` beze změny) a použit v `TC-18-01` a `TC-18-07` |
| K2-13 | `ObjectAuditSeed.write` v `support/us18-pipeline-fixtures.ts` přepisoval `write` bez větve `agoMs`, takže `TC-18-01` a `TC-18-07` zapisovaly všechny řádky se stejným časem `date_trunc('minute', now())` | vysoká | opraveno (Gemini, opravy z kritiky 2): doplněna větev `agoMs` (včetně chyby pro záporné `agoMs`) do `ObjectAuditSeed.write`; v `TC-18-01` a `TC-18-07` se nejnovější řádek zapisuje dříve než starší (`id` v opačném směru než `occurred_at`, `agoMs >= 0`) a ověřují se vrácená `id` i `occurredAt` |

Opravy zjištěné během: nová `support/us18-pipeline-fixtures.ts` posílá chybějící hodnoty auditu jako skutečné SQL NULL (JSON null porušoval CHECK). Původní sdílený AuditSeed zůstal nezměněn. TC-18-06 registruje nové jméno rezervace před přejmenováním pro úklid a při kontrole viditelné stránky používá innerText, aby nečetl skrytou stránku detailu z mezipaměti Next.js. Žádné očekávání auditu ani AK nebylo oslabeno.

`npx tsc --noEmit -p .`: exit 0. Před opravou: `reports/runs/2026-12-13T10-31-21-849Z-_US-18/record.json`, `reports/runs/2026-12-13T10-32-11-286Z-_US-18/record.json`, `reports/runs/2026-12-13T10-32-58-961Z-_US-18/record.json` — chyby přípravy a čtení skryté stránky, 11/21 celé US-18.

Po všech opravách tři po sobě jdoucí běhy celé US-18, pokaždé **21/21 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T11-03-08-619Z-_US-18/record.json`
- `reports/runs/2026-12-13T11-03-57-981Z-_US-18/record.json`
- `reports/runs/2026-12-13T11-04-49-826Z-_US-18/record.json`

Mezilehlá trojice `2026-12-13T10-47-10-685Z-_US-18`, `2026-12-13T10-48-04-397Z-_US-18`, `2026-12-13T10-49-01-928Z-_US-18` (20/21) odhalila rozdíl SQL NULL proti prázdnému objektu při zobrazení nové hodnoty; není důkazem konečné verze. Samostatnou vrstvu „kód“ review neuvádí. Žádný nový BUG aplikace; původní selhání byla chybami testů. Nezávislé review nové runtime opravy znovu nekontrolovalo. Konečný stav ověřuje `check:done`.

Po opravách z kritiky a brány tři po sobě jdoucí běhy celé US-18, pokaždé **21/21 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-13T18-06-52-016Z-_US-18/record.json`
- `reports/runs/2026-12-13T18-07-59-979Z-_US-18/record.json`
- `reports/runs/2026-12-13T18-09-10-548Z-_US-18/record.json`

Otisk vstupů: 9a594bc1360e86c2c29d434c01638a3ce767a555d8853623d023ea7b75fff8ea

Po opravě z kritiky 2 (#13) tři po sobě jdoucí běhy celé US-18, pokaždé **21/21 passed, 0 failed, 0 skipped, 0 missing**:

- `reports/runs/2026-12-14T06-21-12-360Z-_US-18/record.json`
- `reports/runs/2026-12-14T06-22-37-223Z-_US-18/record.json`
- `reports/runs/2026-12-14T06-23-53-411Z-_US-18/record.json`

Otisk vstupů: d34352925eb8840f16ceb0a2a46eaa430377ffdfebf12ce730be3e7a9f25b420

## 2026-12-16: Běhy po značkách `@core`

Od commitu před značkováním jádra se v testech, page objectech, datech a přípravě dávky nezměnilo nic kromě značek `@core` (ověřeno skriptem nad celým kódem testů; jediná další změna je `TC-07-68` v dávce `TK-07-pristupnost`).

Tři běhy celé sady, pokaždé 844 prošlo a 17 spadlo, pokaždé tytéž testy:

- `reports/runs/2026-12-16T12-26-51-071Z-all/record.json`
- `reports/runs/2026-12-16T13-01-28-801Z-all/record.json`
- `reports/runs/2026-12-16T13-27-04-378Z-all/record.json`

Otisk vstupů: f93b1baaf25319f0cfd03360ca0e3b1c187096b2790413a1479cceda481140e8

## 2026-12-18: Review změn ze 17. 12. a tři běhy celé sady

Nezávislé review (`test-reviewer`, 2026-12-18) změn v commitech 5234223 (střední nálezy kritika 2) a baded74 (zachytávání požadavků před načtením stránky) proti test casům a AK: TC-18-02 a TC-18-04 (nálezy kritika 2 #14 a #15) jsou uzavřené. Výhrada (nízká, starší než změny): `tests/us-18/audit-entry-contents.spec.ts:106` bere nejnovější záznam `schedule.updated` celé databáze, ne ten, který test vytvořil; hrozí nestabilní pád, ne falešný průchod. Vědomě neřešeno (Tomáš 2026-12-18, `docs/decisions.md`).

Tři běhy celé sady na commitu baded74, pokaždé 845 prošlo a 16 spadlo, pokaždé tytéž testy na stejném řádku (schválené BUG-001 až BUG-011):

- `reports/runs/2026-12-17T18-23-53-595Z-all/record.json`
- `reports/runs/2026-12-18T06-12-45-953Z-all/record.json`
- `reports/runs/2026-12-18T06-38-44-975Z-all/record.json`

Otisk vstupů: a5c2bee6d4f4297342baa4af1e9268840cec316f75ab249388260a59270027d2
