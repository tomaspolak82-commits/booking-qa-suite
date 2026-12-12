# Schválení test casů: TK-04-integrita-dat-a-soubezna-odeslani

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit beze změn; souběh přes `LOCK TABLE bookings IN SHARE ROW EXCLUSIVE MODE` v TC-04-70, 79, 80 ověřen proti pořadí v `createBooking` (`bookings/api.ts:165-212`: advisory zámek, čtení, až pak `insertPending`) a dokumentaci PostgreSQL; za běhu neověřeno.
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-tk04.md
Schváleno: 5f050439d82a4560e59f7952aa8bfbb86b7992975458086db7d30b177480dc39
