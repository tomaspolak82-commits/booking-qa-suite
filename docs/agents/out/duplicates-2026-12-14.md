# Duplicitní testy, 14. 12. 2026

Prošlo 5 subagentů Sonnet (každý jednu oblast, jen čtení), asi 775 testů ve 233 souborech. Claude ověřil čtením kódu kandidáty ve skupině A a TC-06-71. Čistá duplicita (dva celé testy, které ověřují totéž) se nenašla; jsou jen podmnožiny. Duplicity napříč oblastmi tento průchod nehledal.

## A. Návrh smazat (podmnožina, stejná vrstva, ověřeno v kódu)

| Smazat | Zůstane | Proč | Co upravit |
|---|---|---|---|
| TC-01-71 `tests/tk-01/login-cookie.spec.ts:77` | TC-01-72 (stejný soubor) | TC-01-72 dělá totéž dvakrát a ověří navíc dvě různé hodnoty | nic, stejné AK (TK-01/AK14) |
| TC-10-10 `tests/us-10/us10-confirm-cancel-saved.spec.ts:62` | TC-10-20 `tests/us-10/us10-confirm-cancel-twice.spec.ts:10`, krok 2 | krok 2 má stejnou přípravu a stejná ověření, řádek po řádku | značka `@US-10/AK5` k TC-10-20 |
| TC-07-80 část 1 ze 4 `tests/tk-07/labels-and-messages.spec.ts:101` | TC-07-76 `tests/tk-07/state-without-colour.spec.ts:42`, část 1 | stejný telefon „123“ a stejný text hlášky; kontroly diakritiky a slova „telefon“ ten text splní vždy | značka `@TK-07/AK15` k TC-07-76; test case TC-07-80 bude mít 3 části |
| TC-02-11 `tests/us-02/adjacent-bookings.spec.ts:16` | TC-04-01 `tests/us-04/no-gap-at-studio.spec.ts:14` | stejný den, pauza 0, soused 9–10 u nás, stejných 13 časů, stejné uložení 10–11 a soused beze změny; TC-04-01 souseda navíc vytváří formulářem | značky `@US-02/AK7` a `@R-01/AK5` k TC-04-01. **Nesmazáno** (review 14. 12.): test case TC-02-11 chce souseda zapsaného přímo do tabulky, TC-04-01 ho vytváří formulářem |
| prázdný soubor `tests/us-18/audit-list-and-content.spec.ts` | – | jen `export {}` a komentář „smaž mě“ od test-buildera (13. 12.) | nic |

## B. Doporučeno nechat (podmnožina, ale ztratila by se vrstva nebo hodnota z AK)

- TC-05-06 ⊂ TC-05-42: TC-05-06 hledá odkaz právě ve větě o zrušení (jádro US-07/AK4), TC-05-42 jen „jediný odkaz v potvrzení“.
- TC-06-71 vs TC-15-78: TK-06/AK9 výslovně chce změnu limitu 2 → 3, TC-15-78 mění 2 → 5.
- TC-01-81 ⊂ TC-01-82, TC-01-70 ⊂ TC-08-03: kopie požadavku (server) proti prohlížeči; dvě vrstvy ověření podle strategie.
- TC-08-67 ⊂ TC-08-68: surové HTML proti DOM; TC-08-68 porovnává celé texty a je křehčí, TC-08-67 je levná pojistka (rozhodnutí 2026-12-12 platí dál).
- TC-05-29 ⊂ TC-03-73: TC-03-73 zdržuje výzvu ALTCHA, TC-05-29 je jediný průchod rychlou cestou bez zásahu do sítě.
- TC-12-66 / TC-12-21 a TC-12-61 / TC-12-41: každý má jedno ověření navíc; šly by sloučit, smazat beze ztráty ne.
- Kroky uvnitř delších testů (TC-12-46 krok 3, TC-18-62 krok 4, DB blok TC-18-05, TC-02-53 1. polovina): test zůstane, zkracovat nemá smysl.

## C. Neověřeno

- TK-02: starší jednotlivé testy cizího Origin (TC-02-81, 82, 84, 86, 88, 90, 91, 96, 97) proti pozdějším maticím `tests/tk-02/tk02-origin-*-matrix.spec.ts`. Subagent píše, že TC-02-81, 82 a 91 jsou v maticích celé; ostatní mají kroky navíc. Claude neověřil, matice jsou parametrizované a ověření je delší práce.

## Zamítnuté dvojice

V hlášeních subagentů (asi 50 dvojic); rozhodující rozdíl byl vždy jiná hodnota, hranice, stav, místo, roční období nebo vrstva.
