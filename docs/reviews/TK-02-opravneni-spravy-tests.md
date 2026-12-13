# Review testů: TK-02 oprávnění správy — BLOKOVÁNO

Nezávislé review podle pipeline: Gemini, `docs/agents/out/TK-02-opravneni-spravy-review.md`. Běhy, kontrolu kódu a vyhodnocení blokací doplnil Codex (builder), 2026-12-13. Statické review nemělo nálezy; skutečné běhy odhalily níže uvedené chyby pomocníků. Kód této dávky nebyl změněn.

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| G | Nezávislé statické review bez nálezů | — | bez opravy podle tohoto review; runtime výhrady níže |
| B1 | Vložení cookie v `support/tk02-perm-env.ts:112` končí `Storage.setCookies: Invalid cookie fields` | vysoká (blokace běhu) | vědomě neřešeno: sdílený pomocník obou dávek TK-02; pipeline zakazuje jeho změnu; BLOKOVÁNO |
| B2 | Příprava `AuditSeed.write` v `support/us18-audit.ts` posílá JSON null do auditních sloupců místo SQL NULL, porušuje CHECK | střední (příprava) | vědomě neřešeno: sdílený pomocník dalších dávek; BLOKOVÁNO. Oprava US-18 je záměrně v nové místní fixtuře, která neovlivní TK-02 |
| B3 | `support/tk02-http.ts:212` nepřijme odpověď RSC bez očekávaného content-type | střední (neověřená příčina) | vědomě neřešeno: společný HTTP pomocník; BLOKOVÁNO. Bez dalšího důkazu neoznačuji za chybu aplikace |

`npx tsc --noEmit -p .`: exit 0. Tři po sobě jdoucí běhy stejné aktuální verze celé skupiny TK-02:

- `reports/runs/2026-12-13T10-49-59-297Z-_TK-02/record.json`
- `reports/runs/2026-12-13T10-51-55-761Z-_TK-02/record.json`
- `reports/runs/2026-12-13T10-53-50-200Z-_TK-02/record.json`

Každý **8/134 passed, 126 failed, 0 skipped, 0 missing**. Z této dávky procházejí dvě kontroly klientského soukromí; většina nedojde k vlastnímu odeslání kvůli B1. Před/po review jsou stejné vstupy, žádná oprava této dávky nebyla provedena. Pády přípravy a čtení protokolu nelze omluvit reportem chyby aplikace. `check:done`: NOT DONE, blokace testovacích pomocníků; nejde jen o chybějící schválení BUG.

## Kontrola kódu TC-02-71

Bez Playwright testu. `npm run check:owner-guard`: exit 0, **59 exportů modulů zařazeno, 34 vyžaduje majitelku a volá requireOwner, 25 serverových akcí pokryto katalogem nebo schválenou výjimkou**. `npm run test:scripts`: exit 0, **104/104**.

| Krok | Soubor:řádek a zjištění | Výsledek |
|---|---|---|
| 1 | `scripts/gate.mjs:74–77` volá kontrolu a předává chyby do brány; `scripts/lib/owner-guard.mjs:359–377` prochází všechny moduly s api.ts včetně požadovaných rezervací, klientů, služeb, nastavení a auditu. | splněno |
| 2 | `scripts/lib/owner-guard.mjs:280–304` sestaví seznam exportů, zařazení a řádků guardu; příkaz kontroly skutečně vypsal seznam funkcí všech modulů. | splněno |
| 3 | `scripts/lib/owner-guard.mjs:284–304` vyžaduje právě jeden seznam, nezařazenou nebo odstraněnou funkci vrátí jako problém. | splněno |
| 4 | `scripts/lib/owner-guard.mjs:289–292` používá guardOfExport s vazbou importu requireOwner; výstup kontroly doložil 34 hlídaných operací bez porušení. | splněno |
| 5 | `scripts/lib/owner-guard.test.mjs:24–34` shazuje nezařazený export i operaci bez guardu; další testy řeší stínění a přejmenování importů. Celá sada skriptů prošla 104/104. | splněno |

Žádný nový BUG aplikace. Pro odblokování je potřeba samostatně povolená údržba uvedených sdílených pomocníků a nové tři běhy. Kontrola kódu neprokazuje funkčnost blokovaných E2E/API testů.

Otisk vstupů: 16beb2242dcd293e45c7b9d3ffabf629ade647a2bfd52aca186f7677ff3dca99
