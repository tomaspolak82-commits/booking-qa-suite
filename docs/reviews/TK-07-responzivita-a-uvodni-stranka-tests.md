# Review testů: TK-07 responzivita a úvodní stránka

Kontroloval Codex 2026-12-13 podle `docs/agents/reviewer.md` (čistý kontext, jen čtení) nad HEAD cbcf77d, společně s dávkou `TK-07-pristupnost`; výstup `docs/agents/out/TK-07-review.md`. Testy před review ještě neběžely. Pozor: review i opravy dělá Codex, nezávislost je proto menší než u reviewera od jiného výrobce.

Žádný nález není vysoký. Podle `critic.md` se z obou dávek opravují nálezy 1, 8 (v dávce přístupnosti) a 9 (zde); ostatní vědomě neřešeny.

BĚHY_PO_OPRAVĚ (doplní Claude)

Otisk vstupů: (doplní Claude po opravě)

## Nálezy a jak se s nimi naložilo

| # | Nález | Závažnost | Řešení |
|---|---|---|---|
| 4 | TC-07-93 (`pages/tk07-hero.ts:75`) čte jen barvu `::before`, neověřuje, že ztmavení fotky opravdu vzniká a je vidět (`content: none`, `opacity: 0`). | střední | vědomě neřešeno |
| 9 | TC-07-93 (`tests/tk-07/gap-hero-band.spec.ts:34`) zaokrouhlí poměr kontrastu před porovnáním s minimem: `round2(4.499)` = 4,5 projde. | nízká | opravit: porovnávat nezaokrouhlený poměr, zaokrouhlovat jen text do výsledku |

Kontroly kódu: TC-07-93 (vrstva `E2E, kód`) zdrojová část viz `docs/agents/out/TK-07-review.md`. TC-07-97 je ruční (bez testu).
