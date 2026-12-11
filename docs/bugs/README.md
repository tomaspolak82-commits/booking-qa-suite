# Reporty chyb aplikace: formát

Když test padá, protože se aplikace chová jinak, než říká akceptační kritérium, test se nemění a chyba se zapíše sem (`docs/strategy.md`, oddíl 10). Kategorii „chyba aplikace“ potvrdí Tomáš schválením reportu: `npm run approve -- docs/bugs/<soubor>`. Teprve schválený report dovolí uzavřít dávku s padajícím testem (`npm run check:done`).

Soubor `BUG-nnn-<kratky-nazev>.md`:

```markdown
# BUG-001: <co je špatně, jednou větou>

- **AK:** US-05/AK2
- **Test:** us-05/booking-u-nas.spec.ts › <přesný název testu>
  - **Pád:** řádek 101
- **Závažnost:** vysoká | střední | nízká
- **Kroky:**
  1. …
- **Očekávání podle AK:** …
- **Skutečnost:** …
- **Důkaz:** `reports/runs/<běh>/record.json`, trace `test-results/<běh>/…/trace.zip`
```

- **Test:** cesta k souboru relativně k `tests/`, znak `›` a název testu přesně jako v kódu. Jeden řádek `Test:` na každý test, který na chybě padá.
- **Pád:** hned pod každým řádkem `Test:` (odsazený o dvě mezery) číslo řádku v souboru testu, na kterém test padá. Výjimka ze známé chyby platí, jen když test ve všech třech posledních platných bězích skončil stavem `failed` (ne `timedOut`) a pokaždé právě na tomto řádku (`error.location` v `record.json`). Číslo vezmi z `record.json`, ne odhadem. Změna souboru testu vyžaduje nové schválení reportu (`docs/decisions.md`, „Zadání údržby soudců pro známé chyby“).
- Report popisuje aplikaci, ne test. Návrh opravy aplikace je nepovinný; aplikace se v této sadě nemění.
