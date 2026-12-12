# Schválení test casů: US-12-rucni-zapis-nove-rezervace

Schvaluje Claude jako seniorní tester (Tomáš 2026-12-12), 2026-12-12.

## Posouzení

- **Zjednodušení:** koncept přepsán do jednoduchého stylu (vzor US-14, technika v `## Pro automatizaci`); analytik ověřil a zapracoval platné nálezy druhého názoru Codexu, neplatné s důvodem zamítl. `check:tc --draft` bez výhrad.
- **Posouzení před schválením** (subagent Sonnet podle jednotného seznamu z `docs/decisions.md`, oddíl „Posouzení 17 dávek v jednoduchém stylu před schválením“): schválit po opravách; opraveno: (střední) doslovné texty UNEXPECTED, INVALID_PHONE, INVALID_ADDRESS (`cs.ts:387, 399, 400`); (střední) TC-12-18 výklad „znak“ u emoji výslovně označen a odvozen z R-09/AK1 a `char_length` v databázi, ne z chování aplikace (aplikace počítá v UTF-16, test pravděpodobně spadne).
- **Verdikt:** každé AK v Rozsahu má test case, který ho ověřuje; žádní mutanti; otázky pro zadavatele žádné nové.

Druhý názor: docs/reviews/codex-drafts-2026-12-12/answer-codex-us12.md
Schváleno: 8e1123c405cf1a7a5253c70d6af8fadac348599dcf3d6e6cf514e43f7faf383e
