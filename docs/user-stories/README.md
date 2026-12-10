# User stories: formát

Sada popisuje celou aplikaci massage-booking z pohledu klienta a majitelky. Zdroj pravdy je specifikace `app_src/docs/spec.md` (identifikátory `F-3/AK1`, `R-05`, …). Kontrolu formátu a pokrytí dělá `npm run check:stories`.

## Soubory

- `inventory.md`: soupis položek a přiřazení každého identifikátoru specifikace právě jedné položce.
- `US-nn-<nazev>.md`: user story (persona klient nebo majitelka).
- `TK-nn-<nazev>.md`: technické kritérium (bezpečnost, ochrana dat, odolnost, logy, nefunkční požadavky), navázané na story.

## inventory.md

```markdown
# Soupis činností

## Položky

| ID | Typ | Název | Skupina |
|---|---|---|---|
| US-01 | klient | Rezervace termínu | A |
| TK-01 | technické | Ochrana přihlášení majitelky | C |

## Přiřazení

| Spec ID | Položka | Poznámka |
|---|---|---|
| F-1 | US-01 | |
| N-3 | MIMO | důvod, proč to sada testů neověřuje |
```

- Typ: `klient`, `majitelka` (US) nebo `technické` (TK).
- Každý identifikátor ze specifikace (požadavek i jeho AK) je v Přiřazení právě jednou. `MIMO` jen s důvodem.

## US-nn a TK-nn

```markdown
# US-01: Rezervace termínu

Jako klient chci … abych …

## Kontext

Kdo, kdy a proč to dělá; dvě až čtyři věty bez technických detailů.

## Navázáno na

(jen TK) US-01, US-02

## Akceptační kritéria

- **AK1:** Když …, pak … *(zdroj: F-3/AK1, R-05/AK2)*
- **AK2:** Když …, pak … *(zdroj: R-05/AK2)* *(vrstva: E2E)*

## Mimo rozsah

- co story nepokrývá a kde to je (např. „ruční zápis majitelkou: US-07“)

## Otázky pro zadavatele

- **Q1:** Kód dělá X (`app_src/src/…:řádek`), specifikace o tom mlčí. Je to záměr? Návrh: …
```

- Každé AK je jeden ověřitelný případ ve tvaru „Když …, pak …“ a má `(zdroj: …)` s aspoň jedním identifikátorem specifikace. Každý identifikátor přiřazený položce musí citovat aspoň jedno její AK.
- TK má u každého AK `(vrstva: …)`: `E2E`, `API`, `databáze`, `kód` nebo `ruční` (víc hodnot oddělit čárkou).
- Očekávaný výsledek musí mít oporu ve specifikaci. Kde specifikace mlčí, rozhoduje kód (rozhodnutí Tomáše 2026-12-10, `docs/decisions.md`): takové AK cituje nejbližší související identifikátor a navíc má štítek `*(kód: app_src/src/…:řádek)*`. Když kód specifikaci odporuje, AK zůstává podle specifikace. Zjevná vada se jako AK nezapisuje, patří do `docs/decisions.md`, oddíl Nálezy z kódu.
- Prázdný oddíl obsahuje `Žádné.`
