# Kritik 2: slabá ověření ve zbytku sady

## Souhrn

- **Přečtené soubory:** 201 spec souborů ve 24 složkách (29 s nálezy, 172 bez výhrad, z toho 1 prázdný soubor bez testů: `tests/us-18/audit-list-and-content.spec.ts`).
- **Nálezy celkem:** 30 (**vysoká:** 4, **střední:** 9, **nízká:** 17).

### Pět nejzávažnějších nálezů

1. **#13 (vysoká)** — `support/us18-pipeline-fixtures.ts`, `tests/us-18/audit-list.spec.ts` (`TC-18-01`, `TC-18-07`, `US-18/AK1`, `AK7`): `ObjectAuditSeed.write` ignoruje `agoMs` a zapisuje všechny řádky se stejným `occurred_at`, takže testy projdou i při obráceném nebo chybějícím řazení auditu podle času.
2. **#26 (vysoká)** — `support/tk07-checks.ts`, `tests/tk-07/contrast.spec.ts` (`TC-07-67`, `TK-07/AK10`): `expectOutlineContrast` kontroluje jen `outline-color` bez ověření `outline-style`/`outline-width` a přeskočených prvků, takže na `/sprava/sluzby` (a v samotném `TC-07-67`) projde úplně vypnutý obrys fokusu `outline: none`.
3. **#25 (vysoká)** — `pages/tk07-tab-walk.ts`, `tests/tk-07/keyboard.spec.ts` (`TC-07-69`, `TK-07/AK11`): `TabWalk.markControls()` vyřazuje z očekávaných prvků každý element s `tabindex="-1"` včetně interaktivních ovládacích prvků, takže projde prvek přeskočený klávesou `Tab`.
4. **#1 (vysoká)** — `tests/us-17/delete-client.spec.ts` (`TC-17-60`, `TC-17-71`, `US-17/AK18`): `expectDeletionEntry` filtruje audit klienta jen na `action === 'client.deleted'`, takže projde zapsání vedlejších záznamů (např. `note.deleted` i s textem poznámek) při mazání klienta.
5. **#17 (střední)** — `support/tk01-scrypt.ts`, `tests/tk-01/password-storage.spec.ts`, `tests/tk-01/password-length.spec.ts` (`TC-01-61`, `TC-01-62`, `TC-01-65`–`TC-01-67`, `TC-01-74`, `TK-01/AK1`, `AK3`, `AK4`): `checkStored` přebírá délku scrypt otisku z uložené hodnoty bez kontroly `hashBytes > 0`, takže prázdný nebo 0bajtový otisk vyhodnotí jako shodný pro libovolné heslo a projde všemi testy uložení hesla.

### Co jsem nečetl

- **Složky vynechané podle zadání (prošly hlubokou revizí):** `tests/tk-02`, `tests/tk-04`, `tests/smoke`.
- **8 spec souborů ověřených prvním kritikem (`docs/agents/out/critic-gemini.md`):**
  - `tests/us-17/delete-client-race.spec.ts`
  - `tests/us-10/us10-confirm-operations-at-once.spec.ts`
  - `tests/us-11/us11-delete-atomic.spec.ts`
  - `tests/tk-06/booking-audit-personal-data.spec.ts`
  - `tests/tk-01/limit-window.spec.ts`
  - `tests/tk-03/address-limit-at-once.spec.ts`
  - `tests/us-06/simultaneous-submissions.spec.ts`
  - `tests/tk-05/clock-change-and-season-crossing.spec.ts`
- **Ostatní:** soubory `.env` a jejich varianty; revize probíhala jen čtením bez spouštění testů a bez sahání na databázi.

---

## tests/us-17

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 1 | `expectDeletionEntry` filtruje z auditních záznamů klienta jen `action === 'client.deleted'` a ostatní záznamy zapsané během smazání ignoruje. | vysoká | `tests/us-17/delete-client.spec.ts:14-20,57,90` | `TC-17-60`, `TC-17-71`, `US-17/AK18` (`M-6/AK8`) | `deleteClient` při mazání klienta se 2 poznámkami zapíše kromě `client.deleted` také záznamy `note.deleted` pro jednotlivé poznámky (případně v nich i text poznámek nebo kontakty) nebo zapíše vedlejší záznam už při prvním kliknutí „Smazat klienta“; test přesto projde, ačkoli AK18 požaduje právě jeden záznam `client.deleted` bez osobních údajů a bez textu poznámek. | V `expectDeletionEntry` ověřit přesně `expect(entries.map((entry) => entry.action)).toEqual(['client.deleted'])` místo filtrování `entries.filter(...)`. |
| 2 | Po kliknutí na „Smazat poznámku“ v kroku 2 test před znovuotevřením karty (`card.open`) provede jen negativní kontrolu `expect(card.note(firstId)).toHaveCount(0)`. | střední | `tests/us-17/notes.spec.ts:215-221` | `TC-17-57`, `US-17/AK16` (`M-6/AK5`) | `deleteNoteAction` poznámku v databázi smaže, ale pak přesměruje z karty pryč (např. na `/sprava/klienti`), spadne do chybové stránky nebo do reloadu skryje všechny poznámky na kartě; `toHaveCount(0)` na rozbité/přesměrované stránce projde a následující `card.open(client.id)` kartu znovu načte čistě. | Hned po `card.deleteNote(firstId)` (před `card.open(client.id)`) ověřit pozitivně stav karty: `expect(card.heading).toBeVisible()`, `expect(card.notes).toHaveCount(1)` a `expect(card.noteTextField(secondId)).toHaveValue(secondText)`. |
| 3 | Po zamítnutí zastaralého potvrzení smazání test kontroluje jen `not.toHaveAttribute('value', oldFingerprint)`, ne že je tlačítko „Smazat natrvalo“ viditelné a má neprázdný nový otisk. | střední | `tests/us-17/delete-client.spec.ts:125-129,168-172` | `TC-17-61`, `TC-17-62`, `US-17/AK19` (`M-6/AK8`) | Server po zjištění změny vrátí `{ status: "confirm", noteCount: 1 }` s prázdným nebo chybějícím `fingerprint` (tlačítko má `value=""` nebo žádný `value`), případně tlačítko skryje; `not.toHaveAttribute('value', oldFingerprint)` projde, přestože novou otázku nelze potvrdit. | Ověřit `expect(first.deleteForGoodButton).toBeVisible()`, načíst nový otisk přes `first.fingerprintOfConfirmation()` a ověřit, že není prázdný, obsahuje `client.id` a liší se od `oldFingerprint`. |
| 4 | V historii rezervací test ověřuje jen celkový počet odkazů na detail napříč všemi položkami (`toHaveCount(3)`) a cílovou adresu (`href`) pouze u jedné (zrušené) rezervace. | nízká | `tests/us-17/card-history.spec.ts:25-27,43,46-49` | `TC-17-14`, `US-17/AK11` (`M-6/AK4`) | Odkaz u čekající nebo potvrzené rezervace v historii vede na špatnou adresu (např. `/sprava` místo `/sprava/rezervace/<id>` nebo na ID jiné rezervace), případně jedna položka má více odkazů a jiná žádný; test přesto projde, ačkoli AK11 požaduje u každé rezervace odkaz na její detail. | Uložit ID všech tří rezervací a u každé položky historie ověřit vlastní odkaz s `toHaveAttribute('href', '/sprava/rezervace/' + id)`. |

Soubory bez výhrad: `tests/us-17/card-contacts.spec.ts`, `tests/us-17/client-list.spec.ts`, `tests/us-17/delete-client-with-booking.spec.ts`, `tests/us-17/note-audit.spec.ts` (vynechán `tests/us-17/delete-client-race.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).


## tests/us-10

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 5 | Kontrola nabídky klienta provádí jen negativní ověření `not.toContain('10:00')` bez pozitivního ověření, že `offeredTimes()` vrátilo skutečné volné časy dne. | nízká | `tests/us-10/us10-confirm-cancel-audit-failure.spec.ts:38`, `tests/us-10/us10-delete-audit-failure.spec.ts:57`, `tests/us-10/us10-delete-confirm-and-audit.spec.ts:202` | `TC-10-13`, `TC-10-25`, `TC-10-23`, `US-10/AK7`, `US-10/AK11`, `US-10/AK12` | Kdyby aplikace po neúspěšném zrušení/smazání nebo při prvním kliku vykreslila prázdnou skupinu `Čas` (0 přepínačů, např. bez ochrany `times.length === 0`) nebo rozbila napojení `<label>` na radio (takže `offeredTimes()` vrátí `[]` nebo `'<bez popisku: 10:00>'`), `not.toContain('10:00')` projde, i když čas `10:00` v nabídce ve skutečnosti je nebo se nenabízí žádný čas (stav databáze však stále hlídá snapshot řádku). | Uložit výsledek `client.timesFor(...)` do proměnné `times`, pozitivně ověřit alespoň přítomnost okolních volných časů prázdného dne (např. `expect(times).toEqual(expect.arrayContaining(['09:00', '11:00']))`) a pak `expect(times).not.toContain('10:00')`. |

Soubory bez výhrad: `tests/us-10/us10-confirm-cancel-frees-time.spec.ts`, `tests/us-10/us10-confirm-cancel-reason.spec.ts`, `tests/us-10/us10-confirm-cancel-saved.spec.ts`, `tests/us-10/us10-confirm-cancel-twice.spec.ts`, `tests/us-10/us10-confirm-cancelled-stays.spec.ts`, `tests/us-10/us10-confirm-confirm-twice.spec.ts`, `tests/us-10/us10-confirm-confirm.spec.ts`, `tests/us-10/us10-delete-audit-log.spec.ts`, `tests/us-10/us10-delete-forged-requests.spec.ts`, `tests/us-10/us10-delete-resubmit.spec.ts`, `tests/us-10/us10-delete-stale-confirmation.spec.ts` (vynechán `tests/us-10/us10-confirm-operations-at-once.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).



## tests/us-11

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 6 | Ve 3. kole `TC-11-38` test zapíše čekající rezervaci `P` až v kroku 2 po zobrazení seznamu v záložce A (místo před krokem 1, kdy má být ve varování nezrušených) a po zastaralém potvrzení neověřuje zmizení varování (`kept` / `keptWarnings`). | střední | `tests/us-11/us11-delete-stale.spec.ts:76-113,120-128` | `TC-11-38`, `US-11/AK13`, `US-11/AK7` (`M-12/AK4`) | Kdyby aplikace při zastaralém potvrzení smazání (`status: "confirm"`) nevyčistila předchozí varování o nezrušených (např. `DeleteRangeForm` ponechal dřívější seznam `kept` nebo server vrátil neaktualizované `kept`), takže by se v záložce B mezitím zrušená `P` ukázala současně v novém seznamu mazaných i ve varování „Zůstane: P“, test projde, protože `P` v kroku 1 ve varování nikdy nebyla a v kroku 3 se `kept` ani `keptWarnings` nekontrolují. | Ve 3. kole vložit `P` už před `deletePage.show()` v kroku 1, v kroku 1 ověřit `expect(requiredIds(shown.kept, 'kept')).toEqual(idsOf([p]))` a `await expect(deletePage.keptList(1)).toBeVisible()`, a po zastaralém potvrzení v kroku 3 ověřit `expect(stale.kept).toEqual([])` a `await expect(deletePage.keptWarnings).toHaveCount(0)`. |
| 7 | V kroku 4 `TC-11-38` (po potvrzení nového seznamu) test kontroluje auditní záznamy `booking.deleted` jen u `Z1` (ve 2. kole i `Z2`, ve 3. kole i `P`), ale v 1. kole nekontroluje `states.Z2.audit` ani `states.Z3.audit` a ve 3. kole nekontroluje `states.Z2.audit`. | nízká | `tests/us-11/us11-delete-stale.spec.ts:136-140` | `TC-11-38`, `US-11/AK13`, `US-11/AK9` (`M-12/AK4`) | Kdyby `deleteRange` po potvrzení obnoveného seznamu smazal všechny rezervace (`exists: false`), ale pro `Z2` nebo `Z3` v 1. kole (případně `Z2` ve 3. kole) nezapsal záznam `booking.deleted` nebo jich zapsal více, test `TC-11-38` projde, přestože důkaz test casu i `AK9` požadují u každé smazané rezervace právě jeden záznam `booking.deleted`. | V kroku 4 ověřit pole `audit` u každé položky v `listedAfter`: pro `P` ve 3. kole `['booking.cancelled', 'booking.deleted']`, pro všechny ostatní (včetně `Z2` a `Z3`) přesně `['booking.deleted']`. |

Soubory bez výhrad: `tests/us-11/us11-cancel-confirm.spec.ts`, `tests/us-11/us11-cancel-list.spec.ts`, `tests/us-11/us11-cancel-requests.spec.ts`, `tests/us-11/us11-cancel-rollback.spec.ts`, `tests/us-11/us11-cancel-stale.spec.ts`, `tests/us-11/us11-delete-boundaries.spec.ts`, `tests/us-11/us11-delete-choice.spec.ts`, `tests/us-11/us11-delete-confirm.spec.ts`, `tests/us-11/us11-delete-repeat.spec.ts`, `tests/us-11/us11-delete-warning.spec.ts` (vynechán `tests/us-11/us11-delete-atomic.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).



## tests/us-12

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 8 | V `TC-12-60` a v částech A a B `TC-12-56` testy ověřují seznam porušených pravidel v UI jen počtem položek (`warningItems` přes `toHaveCount`), případně v kroku 1 `TC-12-60` a v části B kroku 7 `TC-12-56` zobrazené upozornění v UI neověřují vůbec. | střední | `tests/us-12/us12-warn-changed-values-edit.spec.ts:34-36,59-60`, `tests/us-12/us12-warn-changed-values.spec.ts:118,145-148` | `TC-12-60`, `TC-12-56`, `US-12/AK26` (`R-07/AK3`) | Server vrátí správné pole `violations`, ale formulář `EditForm` nebo `ViolationsWarning` při přechodu ze dvou porušení na jiná dvě v kroku 7 `TC-12-60` (`[NOT_ON_GRID, PAUSE]` → `[NOT_ON_GRID, OUTSIDE_HOURS]`, počet zůstává 2) ponechá v UI starý text pauzy, v kroku 3 části A `TC-12-56` vykreslí zdvojenou/chybnou položku `<li>`, nebo v části B kroku 7 `TC-12-56` po přejmenování služby skryje box `violations` a nechá viditelné jen tlačítko „Přesto uložit“; test přesto projde, ačkoli `AK26` požaduje znovu ukázat aktuální upozornění. | V `TC-12-60` (v kroku 1 i ve smyčce kroků 2–7) a v `TC-12-56` (část A krok 3 i část B krok 7) ověřit kromě počtu položek také přesné texty zobrazených porušení v `form.warning` podle `VIOLATION_TEXT` (stejným vzorem jako v `tests/us-12/us12-warn-rules-hours-pause.spec.ts:203-207`). |
| 9 | V `TC-12-19` po vynuceném selhání zápisu auditu `booking.created` test neověřuje, že v `audit_log` nevznikl osamocený záznam `client.created`, ačkoliv důkaz kroku 3 test casu to výslovně vyžaduje. | nízká | `tests/us-12/manual-write-limits.spec.ts:122,137-139` | `TC-12-19`, `US-12/AK1` (`M-4/AK1`) | `createManualBooking` založí kartu klienta včetně záznamu `client.created` mimo transakci zápisu rezervace a při pádu zápisu `booking.created` jen kompenzačně smaže řádek v `clients`, takže v append-only tabulce `audit_log` zůstane osamocený záznam `client.created` pro neuloženou rezervaci; test kontroluje jen `cardsNamed`, `cardsWithPhone` a `auditCount('booking.created')`, takže projde. | Před odesláním načíst `clientCreatedBefore = await us12.auditCount('client.created')` a po kroku 3 ověřit `expect(await us12.auditCount('client.created')).toBe(clientCreatedBefore)`. |
| 10 | V `TC-12-02` (jediný test v `manual-write-saved.spec.ts` čtoucí audit ručního zápisu „u nás“) test filtruje `audit` na `action === 'booking.created'` a ověřuje jen délku 1, nikoli že jde o jediný záznam s `actor: 'owner'`, `before: null` a `after.location: 'studio'`. | nízká | `tests/us-12/manual-write-saved.spec.ts:131-132` | `TC-12-02`, `US-12/AK1` (`M-4/AK1`) | `createManualBooking` při zápisu „u nás“ zapíše do `audit_log` chybnou hodnotu `after.location` (např. napevno `'client_home'`), špatného aktéra nebo vedlejší záznam navíc; `TC-12-01` ověřuje přesný tvar `audit[0]` jen pro `'client_home'`, takže chyba u místa `'studio'` projde. | Ověřit `expect(audit).toHaveLength(1)` a přesný tvar `audit[0]` (`action: 'booking.created'`, `actor: 'owner'`, `entityId: row.id`, `before: null`, `after` s `location: PLACE.studio` a `serviceId: serviceB.id`) obdobně jako v `TC-12-01`. |

Soubory bez výhrad: `tests/us-12/manual-write-duplicates.spec.ts`, `tests/us-12/manual-write-validation.spec.ts`, `tests/us-12/us12-edit-audit.spec.ts`, `tests/us-12/us12-edit-phone.spec.ts`, `tests/us-12/us12-edit-service-change-overview.spec.ts`, `tests/us-12/us12-edit-service-snapshot.spec.ts`, `tests/us-12/us12-edit-version-and-no-change.spec.ts`, `tests/us-12/us12-edit-warnings-place-and-hours.spec.ts`, `tests/us-12/us12-edit-warnings-time.spec.ts`, `tests/us-12/us12-warn-clock-change.spec.ts`, `tests/us-12/us12-warn-overlap-edit.spec.ts`, `tests/us-12/us12-warn-overlap-write.spec.ts`, `tests/us-12/us12-warn-rules-hours-pause.spec.ts`, `tests/us-12/us12-warn-rules.spec.ts`.



## tests/us-16

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 11 | Negativní kontrola `auditActions(bookingId, 'client.created')` v `TC-16-11` hledá záznam `client.created` podle ID rezervace (`bookingId`), ačkoli `createClient` zapisuje do `entity_id` vždy ID karty klienta (`clients.id`), takže ověření projde vždy bez ohledu na skutečný obsah `audit_log`. | nízká | `tests/us-16/manual-booking-client.spec.ts:50` | `TC-16-11`, `US-16/AK8` (`M-6/AK6`) | `createManualBooking` (`app_src/src/modules/bookings/api.ts:470-474`) při výběru existujícího klienta `E` chybně zapíše navíc záznam `client.created` pod `entity_id = clientE.id` (případně založí duplicitní kartu z údajů `clientE` či s jinými kontakty pod novým UUID a rezervaci dál přiřadí `clientE.id`); `cardsByPhone(phone)` a `cardsByName(name)` zůstanou prázdné, karta `clientE` beze změny a `auditActions(bookingId, 'client.created')` vrátí vždy `[]`, takže test projde, ačkoli `TC-16-11` vyžaduje žádný záznam `client.created` a `AK8` žádnou novou kartu. | Před `manual.submit()` načíst `const clientCreatedBefore = await assignData.auditCount('client.created')` (stejně jako v `tests/us-16/confirm-all-or-nothing.spec.ts:27,39`) a po uložení ověřit `expect(await assignData.auditCount('client.created')).toBe(clientCreatedBefore)` a `expect(await assignData.audit(clientE.id)).toEqual([])`. |

Soubory bez výhrad: `tests/us-16/assign-client.spec.ts`, `tests/us-16/assign-refused.spec.ts`, `tests/us-16/assign-stale-and-race.spec.ts`, `tests/us-16/booking-keeps-own-data.spec.ts`, `tests/us-16/confirm-all-or-nothing.spec.ts`, `tests/us-16/confirm-repeated.spec.ts`, `tests/us-16/confirm-with-client.spec.ts`, `tests/us-16/manual-booking-forged.spec.ts`, `tests/us-16/offer-groups.spec.ts`.



## tests/tk-06

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 12 | V `TC-06-61` test zahodí čas vrácený z `chooseFirstTime()`, u uložené rezervace nekontroluje den ani čas a očekávanou hodnotu `entry.after.startsAt` převezme z řádku `bookings` zapsaného aplikací (`instantsOf`) místo výpočtu ze zvoleného dne a času. | nízká | `tests/tk-06/client-booking-audit.spec.ts:33,42,48-50` | `TC-06-61`, `TK-06/AK1` (`L-1/AK1`) | `createBooking` chybně převede zvolený den a pražský čas na okamžik (např. posune čas o hodinu nebo uloží špatný den) a tentýž chybný okamžik zapíše do `bookings.starts_at` i do `audit_log.after.startsAt`; test projde, protože `entry.after.startsAt` porovnává jen proti hodnotě přečtené zpět z `bookings` a u `stored[0]` den ani čas neověřuje, ačkoli `TC-06-61` vyžaduje zachycení rezervace ve zvoleném čase. | Uložit `const time = await booking.chooseFirstTime()`, u `stored[0]` ověřit `startsOnDay: day.iso` a `startsAtTime: time` a v `entry.after` porovnat `startsAt` s `pragueInstant(day.iso, time).toISOString()` ze `support/dates.ts`. |

Soubory bez výhrad: `tests/tk-06/audit-storage.spec.ts`, `tests/tk-06/service-audit.spec.ts`, `tests/tk-06/settings-audit.spec.ts`, `tests/tk-06/technical-log.spec.ts` (vynechán `tests/tk-06/booking-audit-personal-data.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).



## tests/us-18

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 13 | Přepsaná metoda `ObjectAuditSeed.write` ignoruje parametr `agoMs` a zapisuje všechny řádky `TC-18-01` i `TC-18-07` se stejným časem `date_trunc('minute', now())`; testy ani neověřují, že se `occurredAt` liší. | vysoká | `support/us18-pipeline-fixtures.ts:12-27`, `tests/us-18/audit-list.spec.ts:51-73,90-100,179-180,192-195` | `TC-18-01`, `TC-18-07`, `US-18/AK1` (`M-9/AK1`), `US-18/AK7` (`L-1`) | `listEntries` (`app_src/src/modules/audit/db/repository.ts:27`) řadí vzestupně podle času `ORDER BY occurred_at ASC, id DESC` (nejstarší nahoře) nebo sloupec `occurred_at` z řazení vynechá a řadí jen podle `id DESC`; protože `created`, `confirmed` a `rules` (v `TC-18-07` pak `one` a `two`) mají shodný `occurred_at` a rostoucí `id`, vrátí se přesto v pořadí `rules`, `confirmed`, `created` a jediný test pro `US-18/AK1` projde. Navíc všechny 3 řádky v `TC-18-01` padnou do stejné minuty, takže by prošla i chyba zobrazení téhož času u všech řádků. | Do `ObjectAuditSeed.write` doplnit větev `else if (input.agoMs !== undefined)` (stejně jako v `support/us18-audit.ts:79-82`), v `TC-18-01` a `TC-18-07` zapisovat odlišné časy (případně nejnovější řádek vložit dříve než starší, aby pořadí `id` nešlo stejným směrem jako čas) a ověřit v DB, že časy `occurredAt` jsou skutečně různé a správně seřazené. |
| 14 | V `TC-18-04` test hledá řádek přes `audit.rowWith(WEEKDAY_NAMES[2])` (bez ohledu na velikost písmen v celém řádku `<tr>`), ale v buňce `Co` (ani `Změna`) název dne `Středa` neověřuje. | střední | `tests/us-18/audit-entry-contents.spec.ts:103-108`, `pages/audit-log-page.ts:144-146` | `TC-18-04`, `US-18/AK4` (`L-1`, `M-9/AK1`) | `Subject` (`app_src/src/app/sprava/audit/audit-section.tsx:58`) u `schedule.updated` vynechá název dne nebo vykreslí surové číslo `(3)` místo `(Středa)`; při běhu testu ve středu obsahuje buňka `Kdy` datum s malým `"středa …"` (`formatDateTime`), takže `rows.filter({ hasText: 'Středa' })` (case-insensitive) řádek stejně najde a `cell(row, 'Co')` kontroluje jen `"Změněna pracovní doba"`, takže test projde, ačkoli záznam porušuje `AK4`. | Počkat na načtení filtrovaného výpisu (`typ=schedule.updated`), ověřit `WEEKDAY_NAMES[2]` přímo v buňce `Co` (např. `expect(audit.cell(row, 'Co')).toContainText(WEEKDAY_NAMES[2])`) a kontrolu nepřítomnosti ostatních dnů provádět nad buňkami `Co` a `Změna` (bez buňky `Kdy`). |
| 15 | V `TC-18-02` test neověřuje, že text typu bez závorky subjektu je neprázdný, a u nabídky „Typ záznamu“ (`options`) neověřuje neprázdnost ani jedinečnost 22 názvů typů. | střední | `tests/us-18/audit-list.spec.ts:143-155` | `TC-18-02`, `US-18/AK2` (`M-9/AK1`, `L-1`) | V `ACTION_TEXTS` chybí nebo je prázdný text `""` pro některé typy napříč kategoriemi (např. `rules.updated`, `booking.deleted`, `client.deleted`, `service.deleted`, `schedule.updated`) nebo sdílejí stejný název (např. `"Smazáno"`); v tabulce je odliší přípona subjektu (`(smazaná rezervace)`, `(smazaný klient)`, název služby), takže `new Set(texts).size === 22` projde, a v `<select>` (`options`) projde i 22 prázdných nebo shodných voleb, přestože `AK2` vyžaduje srozumitelný český text pro každý typ. | Z `texts` před kontrolou odstranit závorku subjektu, u každého výsledného názvu i každé volby v `options` ověřit neprázdnost (`trim().length > 0`), u `options` ověřit `new Set(options).size === 23` a shodu množiny 22 voleb s 22 názvy typů z tabulky. |
| 16 | V `TC-18-06` u staršího řádku (změna jen telefonu) test ověřuje obsah buňky `Změna` jen podřetězcem přes `changeLine(older, PERSONAL_CHANGED_PREFIX + PERSONAL_FIELD.phone)` místo přesného znění, takže nehlídá absenci ostatních názvů polí. | nízká | `tests/us-18/audit-entry-contents.spec.ts:214-219` | `TC-18-06`, `US-18/AK6` (`L-1`) | Chyba ve formátování `changeLines` (`app_src/src/app/sprava/audit/audit-text.ts:60-63`) vypíše u změny samotného telefonu také další pole (např. `"Změněno (hodnoty se neukládají): telefon, jméno, adresa, poznámka"`); `filter({ hasText: 'Změněno (hodnoty se neukládají): telefon' })` i `toHaveCount(1)` přesto projdou, ačkoli `TC-18-06` a `AK6` požadují u staršího řádku uvést jen telefon. | Nahradit dvojici ověření na ř. 214–215 přesným `await expect(audit.changeLines(older)).toHaveText([PERSONAL_CHANGED_PREFIX + PERSONAL_FIELD.phone])` a u `newer` doplnit `await expect(audit.changeLines(newer)).toHaveCount(1)`. |

Soubory bez výhrad: `tests/us-18/audit-client-history.spec.ts`, `tests/us-18/audit-filters.spec.ts`, `tests/us-18/audit-paging.spec.ts`, `tests/us-18/audit-list-and-content.spec.ts` (prázdný soubor bez testů).



## tests/tk-01

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 17 | `checkStored` přebírá délku výstupu scrypt z uložené hodnoty (`hashBytes.length`) bez kontroly, že je větší než 0, a žádný z testů `TC-01-61`, `TC-01-62`, `TC-01-65`, `TC-01-66`, `TC-01-67`, `TC-01-74` neověřuje `check.hashBytes > 0` (v `TC-01-61` se délka otisku jen připojí do přílohy; v `TC-01-62`, `TC-01-65` a `TC-01-67` navíc chybí kontrola `algorithm` a `saltBytes > 0`, v `TC-01-65` a `TC-01-67` i parametrů OWASP). | střední | `support/tk01-scrypt.ts:40-51`, `tests/tk-01/password-storage.spec.ts:24-30,57-61`, `tests/tk-01/password-length.spec.ts:44-46,69,88-90,123` | `TC-01-61`, `TC-01-62`, `TC-01-65`, `TC-01-66`, `TC-01-67`, `TC-01-74`, `TK-01/AK1`, `TK-01/AK3`, `TK-01/AK4` (`Z-1/AK1`) | `hashPassword` v `app_src/scripts/owner-set-password.mjs:24-32` uloží prázdný otisk (`scrypt$131072$8$1$<sůl>$`, např. `keylen = 0` nebo chybějící 6. část) či neplatný base64 řetězec dekódovaný na 0 bajtů (např. `"===="`, u kterého i `verifyPassword` v `api.ts:28-32` pustí libovolné heslo); `Buffer.from(hash, 'base64')` má délku `0`, `crypto.scrypt(..., 0, ...)` vrátí prázdný `Buffer` a `worked.equals(hashBytes)` vrátí `true` pro **jakékoli** heslo (včetně zkráceného či prázdného), takže projdou oba testy pro `TK-01/AK1` (`TC-01-61` i `TC-01-62`) i kontroly uložení celého hesla v `TC-01-65`, `TC-01-66`, `TC-01-67` a `TC-01-74`. | V `checkStored` (`support/tk01-scrypt.ts`) vrátit `matches: false` (nebo nespouštět `scryptOf`), pokud `hashBytes.length === 0` nebo `saltBytes.length === 0` nebo `algorithm !== 'scrypt'`, v `TC-01-61` a `TC-01-62` ověřit `expect(check.hashBytes).toBeGreaterThan(0)` (v `TC-01-62` i `algorithm === 'scrypt'` a `saltBytes > 0`) a v `TC-01-65` a `TC-01-67` ověřit plný tvar z `TC-01-61` (včetně `algorithm`, `saltBytes > 0`, `hashBytes > 0` a minima OWASP). |

Soubory bez výhrad: `tests/tk-01/gap-limit-account.spec.ts`, `tests/tk-01/limit-address.spec.ts`, `tests/tk-01/login-cookie.spec.ts` (vynechán `tests/tk-01/limit-window.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).




## tests/tk-03

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/tk-03/address-limit-window.spec.ts`, `tests/tk-03/address-limit.spec.ts`, `tests/tk-03/expired-check.spec.ts`, `tests/tk-03/missing-and-altered-check.spec.ts`, `tests/tk-03/no-puzzle.spec.ts`, `tests/tk-03/same-check-at-once.spec.ts`, `tests/tk-03/used-check.spec.ts` (vynechán `tests/tk-03/address-limit-at-once.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).



## tests/us-06

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/us-06/cancelled-bookings.spec.ts`, `tests/us-06/owner-bookings.spec.ts`, `tests/us-06/phone-spellings.spec.ts`, `tests/us-06/refusal-message.spec.ts`, `tests/us-06/started-bookings.spec.ts`, `tests/us-06/third-booking-refused.spec.ts` (vynechán `tests/us-06/simultaneous-submissions.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).



## tests/us-13

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/us-13/us13-input-checks.spec.ts`, `tests/us-13/us13-notice-changed-before-confirm.spec.ts`, `tests/us-13/us13-notice-confirmation-code.spec.ts`, `tests/us-13/us13-notice-over-bookings.spec.ts`, `tests/us-13/us13-notice-which-bookings.spec.ts`, `tests/us-13/us13-offer-effect.spec.ts`, `tests/us-13/us13-remove-audit-overlap.spec.ts`, `tests/us-13/us13-submission.spec.ts`.



## tests/us-15

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 18 | V `TC-15-11` test ověřuje odmítnutí času mimo krok 5 minut (`09:03`) a času se sekundami (`09:00:30`) v databázi jen pro sloupec `opens_at` (zatímco `closes_at` zůstává vždy `'17:00'`), nikoli pro sloupec `closes_at`. | nízká | `tests/us-15/schedule-database-checks.spec.ts:29-30` | `TC-15-11`, `US-15/AK10` (`M-8/AK2`) | Omezení `weekly_schedule_five_minute_step` v `app_src/src/modules/settings/db/schema.ts:28` (a migraci) kontroluje pouze `extract(epoch from opens_at) % 300 = 0` a vynechá druhou část `and extract(epoch from closes_at) % 300 = 0`; přímý zápis dne s koncem mimo krok 5 minut (`17:02`) nebo se sekundami (`17:00:30`) do `weekly_schedule` pak databáze přijme, ačkoliv `AK10` vyžaduje jeho odmítnutí, a jediný test pro `AK10` (`TC-15-11`) přesto projde (na rozdíl od UI testů `TC-15-08` a `TC-15-09` či DB testu pauz `TC-15-43`, které zkoušejí oba sloupce). | Do pole `wrong` v `TC-15-11` doplnit také dva zápisy pro `closesAt`: `{ closed: false, opensAt: '09:00', closesAt: '17:02' }` a `{ closed: false, opensAt: '09:00', closesAt: '17:00:30' }`. |

Soubory bez výhrad: `tests/us-15/contact-phone.spec.ts`, `tests/us-15/default-settings.spec.ts`, `tests/us-15/form-keeps-sent-values.spec.ts`, `tests/us-15/phone-limit-change.spec.ts`, `tests/us-15/rules-effect-on-offer.spec.ts`, `tests/us-15/rules-furthest-day-and-phone-limit.spec.ts`, `tests/us-15/rules-interval-and-cutoff.spec.ts`, `tests/us-15/rules-pauses.spec.ts`, `tests/us-15/schedule-effect-on-offer.spec.ts`, `tests/us-15/schedule-validation.spec.ts`, `tests/us-15/schedule-warning.spec.ts`.



## tests/us-05

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/us-05/booking-at-studio.spec.ts`, `tests/us-05/booking-audit-failure.spec.ts`, `tests/us-05/booking-form-checks.spec.ts`, `tests/us-05/booking-form-limits.spec.ts`, `tests/us-05/booking-repeated-submission.spec.ts`, `tests/us-05/booking-storage-limits.spec.ts`, `tests/us-05/booking-submission-resilience.spec.ts`, `tests/us-05/booking-two-forms.spec.ts`, `tests/us-05/booking-without-javascript.spec.ts`.



## tests/tk-05

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 19 | `views.overviewRowTexts` a `bookingRowTexts` v API testech `TC-05-68` a `TC-05-69` prohledávají prvky `data-testid="booking-row"` v celém HTML odpovědi bez ověření sekce `data-testid="overview-day"` a jejího nadpisu `<h2>` pro požadovaný den `isoDay`. | nízká | `tests/tk-05/clock-change-keeps-bookings.spec.ts:40-49,92-101`, `pages/tk05-term-views.ts:37-41`, `support/tk05-overview-html.ts:6-10` | `TC-05-68`, `TC-05-69`, `TK-05/AK7` (`R-16`) | `formatDay` (`app_src/src/app/format.ts:19-21`) po přechodu času chybně posune vykreslený nadpis dne `<h2>` o den vedle (např. sobotní rezervace se ukáže pod pátkem nebo pondělní pod nedělí), případně `ownerOverview` u `?pohled=den` vrátí týdenní přehled a rezervace se posune na sousední den téhož týdne (sobota `change - 1` a pondělí `change + 1` leží ve dvou disjunktních týdnech); řádek `<li data-testid="booking-row">` dál obsahuje `10:00–11:00 ·` a křížové kontroly pro druhý den zůstanou prázdné `[]`, takže oba testy projdou, ačkoli `TC-05-68`, `TC-05-69` a `AK7` požadují zobrazení každé rezervace v jejím původním dni. | V `support/tk05-overview-html.ts` vytáhnout z HTML sekce `data-testid="overview-day"` s jejich nadpisy `<h2>`, v `views.overviewRowTexts` ověřit právě jednu sekci `overview-day` s nadpisem `czechDayLabel(isoDay)` (obdobně jako `overview.expectDays([isoDay])` ve `views.openOverview`) a řádky `booking-row` hledat jen uvnitř této sekce. |

Soubory bez výhrad: `tests/tk-05/browser-time-zone.spec.ts`, `tests/tk-05/season-storage.spec.ts`, `tests/tk-05/server-time-zone.spec.ts` (vynechán `tests/tk-05/clock-change-and-season-crossing.spec.ts`, už ověřen prvním kritikem v `docs/agents/out/critic-gemini.md`).



## tests/us-14

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 20 | V kroku 2 `TC-14-15` (hned po kliknutí na „Smazat“) test před znovuotevřením stránky (`ownerServices.open`) provede v UI jen negativní kontrolu `expect(area.scope).toHaveCount(0)` bez pozitivního ověření, že stránka správy zůstala zobrazená a kontrolní služba K v seznamu zůstala. | nízká | `tests/us-14/switch-and-delete.spec.ts:219-227` | `TC-14-15`, `US-14/AK12` (`R-15/AK2`) | Po úspěšném smazání služby S (odpověď `{ status: "saved" }` a smazání řádku S v databázi) klientská část `/sprava/sluzby` nebo revalidace `ServicesSection` spadne do chybové stránky, přesměruje prohlížeč ze správy služeb pryč nebo do reloadu skryje celý seznam služeb včetně kontrolní služby K; negativní ověření `expect(area.scope).toHaveCount(0)` na rozbité, prázdné či přesměrované stránce projde a následující `ownerServices.open()` v kroku 3 stránku načte znovu čistě. | Hned po `area.remove()` (před voláním `ownerServices.open()` v kroku 3) pozitivně ověřit stav aktuální stránky: `await expect(ownerServices.newService.scope).toBeVisible()` a `await expect(ownerServices.serviceById(control.id).scope).toHaveCount(1)`. |

Soubory bez výhrad: `tests/us-14/create-and-edit.spec.ts`, `tests/us-14/form-keeps-values.spec.ts`, `tests/us-14/service-limits.spec.ts`.




## tests/us-09

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/us-09/address-parameters.spec.ts`, `tests/us-09/blocks-and-statuses.spec.ts`, `tests/us-09/booking-list.spec.ts`, `tests/us-09/clock-change.spec.ts`, `tests/us-09/day-navigation.spec.ts`, `tests/us-09/pending-bar-confirm.spec.ts`, `tests/us-09/pending-bar.spec.ts`, `tests/us-09/status-colours.spec.ts`, `tests/us-09/unconfirmed-bookings.spec.ts`, `tests/us-09/week-navigation.spec.ts`, `tests/us-09/week-view.spec.ts`.



## tests/us-08

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 21 | V kroku 5 `TC-08-13` (hned po odebrání blokace) test před přechodem na `/sprava/klienti` (`admin.open`) provede v UI jen negativní kontrolu `expect(blocks.rowOfWholeDay(day)).toHaveCount(0)` bez pozitivního ověření, že na `/sprava/blokace` zůstala zobrazená navigace správy a neobjevil se formulář přihlášení. | nízká | `tests/us-08/session-lifetime.spec.ts:153-163` | `TC-08-13`, `US-08/AK3` (`Z-1/AK5`) | Po odebrání blokace (`removeBlockAction` vrátí `{ status: "saved" }` a smaže řádek v `blocks`, ale session v databázi i cookie zůstanou platné) revalidace stránky `/sprava/blokace` (`BlocksSection`) spadne do chybové stránky, přesměruje ze správy pryč nebo na `/sprava/blokace` vykreslí `<LoginForm />`; negativní kontrola `expect(blocks.rowOfWholeDay(day)).toHaveCount(0)` na rozbité stránce či přihlašovacím formuláři projde a následující `admin.open('/sprava/klienti')` otevře jinou stránku čistě, ačkoli `TC-08-13` vyžaduje ověřit stav stránky a zobrazení správy bez přihlašovacího formuláře po každém kroku. | Hned po `blocks.removeWholeDay(day)` (před voláním `admin.open('/sprava/klienti')`) doplnit stejné kontroly jako po přidání blokace na ř. 147–148: `await admin.expectNavigationShown()` a `await login.expectFormAbsentInDocument()`. |

Soubory bez výhrad: `tests/us-08/login.spec.ts`, `tests/us-08/logout.spec.ts`, `tests/us-08/password-change.spec.ts`.




## tests/us-02

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 22 | V `TC-02-43` test prohledává odpovědi serverové akce (`refusedAnswer`, `savedAnswer`) jen na `foreign.needles` (údaje a časy mimo mřížku `11:10`–`15:55`), ale na rozdíl od `TC-02-41` nehledá nenabízené časy mřížky dne (`10:00`–`16:30`). *(Pozn.: chybějící sken vykresleného DOM potvrzení v `TC-02-43` a ID cizích záznamů v `support/foreign.ts` už eviduje `docs/agents/out/critic-gemini.md`, část A #4.)* | nízká | `tests/us-02/foreign-data-privacy.spec.ts:163-171` | `TC-02-43`, `US-02/AK9` (`R-12/AK1`) | `createBookingAction` (`app_src/src/app/actions.ts:31-67`) v odpovědi na odmítnuté nebo uložené odeslání (např. pro aktualizaci nabídky ve formuláři) vrátí celou mřížku dne s příznakem obsazenosti (`slots: [{ time: "10:00", free: false }, …]`) nebo seznam obsazených začátků mřížky (`takenTimes: ["10:00", "10:30", "11:00", …]`) bez přesných mimomřížkových časů cizích rezervací (`11:10` apod.) a bez jejich textových údajů; `TC-02-41` kontroluje jen GET odpovědi a `TC-02-43` v `answers` hledá jen `foreign.needles`, takže oba testy projdou, přestože odpověď porušuje `AK9` („ani odpověď aplikace na odeslání neobsahují … a obsazený čas v nich není ani skrytý“). | V `TC-02-43` po kontrole `foreign.needles` spočítat `unoffered = unofferedGridStarts(OPENS_AT, CLOSES_AT, DEFAULT_RULES.slotIntervalMinutes, times)` (jako v `TC-02-41:74-76`) a ověřit `expect(scan(answers, gridTimeNeedles(unoffered))).toEqual([])` (s kontrolní větví pro zvolený čas `times[0]` v `refusedAnswer`). |
| 23 | V `TC-02-59` (zítřek po uzávěrce v 19:00) test na rozdíl od `TC-02-58` nekontroluje text zbytku sekce „Objednat masáž“ před výběrovým formulářem ani popisek volby zítřka v `<select id="den">` (ověřuje jen atribut `value` přes `dayValues()[0]` a prvky až za GET formulářem přes `partAfterTheChoice()`). | nízká | `tests/us-02/unbookable-day-choice.spec.ts:71-83` | `TC-02-59`, `US-02/AK16` (`R-12/AK2`) | Po uzávěrce v 18:00 `BookingSection` (`app_src/src/app/booking-section.tsx:53-86`) přidá k popisku zítřka v rozbalovacím seznamu „Den“ důvod (např. `pondělí 14. 12. 2026 (nedostupné)` či `(zavřeno)` / `(po uzávěrce)`) nebo vloží nad GET formulář v sekci „Objednat masáž“ vysvětlující odstavec o nedostupnosti zítřka po uzávěrce; `dayValues()[0]` čte jen atribut `value`, `partAfterTheChoice()` čte jen sourozence za GET formulářem a `TC-02-58` běží ve skutečném čase na zavřeném pozítří, takže chyba projde všemi testy, přestože porušuje `AK16` (`R-12/AK2`: ukáže jen větu bez důvodu). | V `TC-02-59` v kroku 5 doplnit `expect(await offer.reasonWordsInSection(BOOKING_HEADING_TEXT, REASON_WORDS)).toEqual([])` (stejně jako v `TC-02-58:40`) a porovnat popisek první volby `<option>` (zítřka) před uzávěrkou (17:00) a po uzávěrce (19:00), že se textově nezměnil. |

Soubory bez výhrad: `tests/us-02/adjacent-bookings.spec.ts`, `tests/us-02/blocked-times.spec.ts`, `tests/us-02/booked-times.spec.ts`, `tests/us-02/cancelled-bookings.spec.ts`, `tests/us-02/closed-day.spec.ts`, `tests/us-02/full-day-privacy.spec.ts`, `tests/us-02/offer-by-service.spec.ts`, `tests/us-02/service-longer-than-day.spec.ts`, `tests/us-02/stale-offer-message-privacy.spec.ts`, `tests/us-02/working-hours-edges.spec.ts`.




## tests/us-03

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/us-03/clock-change-cutoff.spec.ts`, `tests/us-03/clock-change-furthest-day.spec.ts`, `tests/us-03/clock-change-offered-days.spec.ts`, `tests/us-03/cutoff.spec.ts`, `tests/us-03/furthest-day-closed.spec.ts`, `tests/us-03/furthest-day.spec.ts`, `tests/us-03/home-visit-deadlines.spec.ts`, `tests/us-03/prague-day.spec.ts`, `tests/us-03/today.spec.ts`, `tests/us-03/weekend-and-closed-days.spec.ts`.



## tests/us-04

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/us-04/block-with-studio-pause.spec.ts`, `tests/us-04/block-without-pause.spec.ts`, `tests/us-04/client-home-after-studio.spec.ts`, `tests/us-04/clock-change-grid.spec.ts`, `tests/us-04/clock-change-missing-times.spec.ts`, `tests/us-04/first-and-last-massage.spec.ts`, `tests/us-04/grid-after-off-grid-end.spec.ts`, `tests/us-04/grid-from-day-opening.spec.ts`, `tests/us-04/grid-from-opening.spec.ts`, `tests/us-04/no-gap-at-studio.spec.ts`, `tests/us-04/pause-at-studio.spec.ts`, `tests/us-04/studio-after-client-home.spec.ts`, `tests/us-04/studio-before-client-home.spec.ts`, `tests/us-04/travel-pause-one-minute.spec.ts`.



## tests/us-01

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| — | Bez nálezů | — | — | — | — | — |

Soubory bez výhrad: `tests/us-01/address-fallbacks.spec.ts`, `tests/us-01/no-service.spec.ts`, `tests/us-01/place-checks.spec.ts`, `tests/us-01/place-offer.spec.ts`, `tests/us-01/place-saved.spec.ts`, `tests/us-01/saved-service-values.spec.ts`, `tests/us-01/service-card.spec.ts`.



## tests/us-07

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 24 | `TC-05-42` na stránce potvrzení prohledává ovládací prvky pouze uvnitř kontejneru `data-testid="confirmation"` (`new PageControls(booking.confirmation)`), nikoli na celé stránce (`PageControls.ofPage(page)` jako `TC-05-41`). | nízká | `tests/us-07/no-cancel-controls.spec.ts:69-75` | `TC-05-42`, `US-07/AK6` (`R-10`) | Ve větvi `state.status === "saved"` (`app_src/src/app/booking-form.tsx:29-51`) nebo v obalující sekci `BookingSection` aplikace vykreslí ovládání pro zrušení či změnu rezervace (např. odkaz „Zrušit rezervaci“, tlačítko „Změnit termín“ nebo formulář pro storno) jako sourozence mimo `<section data-testid="confirmation">`; `TC-05-41` rezervaci neodesílá, takže stav po uložení nikdy neuvidí, a `TC-05-42` kontroluje jen obsah `data-testid="confirmation"`, takže oba testy projdou, přestože stránka potvrzení porušuje `AK6`. | V `TC-05-42` vedle kontroly `inConfirmation` prohledat i celou stránku přes `PageControls.ofPage(page)`: ověřit, že žádný prvek neshoduje `CANCEL_OR_CHANGE_WORDS` a že `describeControls(onPage)` se rovná `describeControls([...HOME_PAGE_CONTROLS, { role: 'link', name: ownerPhone, target: 'tel:' + ownerPhone.replaceAll(' ', '') }])`. |

Soubory bez výhrad: `tests/us-07/confirmation.spec.ts`.




## tests/tk-07

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 25 | `TabWalk.markControls()` vynechává ze seznamu očekávaných prvků (`expected`) každý prvek s `tabindex="-1"`, včetně skutečných interaktivních ovládacích prvků (`a[href]`, `button`, `input`, `select`, `textarea`). | vysoká | `pages/tk07-tab-walk.ts:50`, `tests/tk-07/keyboard.spec.ts:103-106,123,127` | `TC-07-69`, `TK-07/AK11` (`N-2/AK3`) | Aplikace nastaví `tabIndex={-1}` na skutečný ovládací prvek — např. na pole `#address` či `#note` v `BookingForm`, na tlačítko „Odhlásit“ či odkaz „Detail“ v přehledu dne, nebo na prvek v „Zapsat rezervaci“. Klávesa `Tab` prvek přeskočí a uživatel z klávesnice se na něj nedostane, ale `TabWalk.markControls()` ho kvůli `tabindex="-1"` vynechá i z `expected`, takže `skippedAndExtra(walk)` vrátí `skipped: []` a `TC-07-69` projde (nepadne ani `TC-07-68`, který testuje místo „U nás“ bez adresy a poznámku přechází, ani axe-core), přestože je porušeno `AK11` i požadavek `TC-07-69` („Žádný ovládací prvek není při procházení přeskočený“). | V `pages/tk07-tab-walk.ts:50` vynechávat záporný `tabindex` jen u neinteraktivních prvků (obdobně jako v `pages/tk07-measure.ts:63`): `if (element.matches(':disabled') \|\| (element.tabIndex < 0 && !element.matches('a[href], button, input, select, textarea'))) continue;`. |
| 26 | `expectOutlineContrast` měří jen poměr kontrastu barvy `outline-color` bez kontroly, že obrys fokusu vůbec existuje (`outline-style !== 'none'`, `outline-width > 0`, `:focus-visible`) a že `Tab` žádný prvek nepřeskočil (`skippedAndExtra`). | vysoká | `support/tk07-checks.ts:62-67`, `tests/tk-07/contrast.spec.ts:116,133,152` | `TC-07-67`, `TK-07/AK10` (`N-2/AK2`) | Aplikace zruší obrys fokusu pomocí `outline: none` (např. Tailwind `focus:outline-none`) na poli či světlém tlačítku na `/sprava/sluzby` (kterou `TC-07-69` vůbec neprochází) nebo při spuštění samotného `@TC-07-67`. Prohlížeč v `getComputedStyle(el).outlineColor` dál vrací výchozí `currentcolor` (tmavý inkoust `#1f1a17` s kontrastem > 15 : 1 proti světlému pozadí), přestože `outlineStyle === 'none'` a `outlineWidth === 0` a žádný obrys se nekreslí. `expectOutlineContrast` spočítá poměr ~16 : 1 a `TC-07-67` (na `/sprava/sluzby` i celá sada) projde, ačkoliv je porušeno `AK10` i požadavek `TC-07-67` („obrys nesmí být `none` ani průhledný“). Stejně tak projde přeskočení ovládacích prvků na `/sprava/sluzby`. | V `expectOutlineContrast` (`support/tk07-checks.ts:62-67`) nejprve ověřit `outlineProblem(stop)` u každé zastávky a `skippedAndExtra(walk)` (jako v `expectVisibleOutlines`), a až poté poměr kontrastu `>= 3 : 1`. |
| 27 | `TC-07-72` a `TC-07-73` vkládají přes `doubleTheText` styl `html { font-size: 225%; }`, ale nikde neověřují, že se písmo textu na stránce skutečně zvětšilo na 200 % (aspoň 36 px). | střední | `tests/tk-07/text-200.spec.ts:15-23,37,73`, `pages/tk07-measure.ts:10-18` | `TC-07-72`, `TC-07-73`, `TK-07/AK13` (`N-2/AK4`) | V `app_src/src/app/globals.css` aplikace nastaví písmo pevně v pixelech (`body { font-size: 18px; }` nebo `p, label, button { font-size: 18px; }` místo `rem`), případně mimo `@layer base` nastaví `html { font-size: 18px; }`. Test `TC-07-70` (základní písmo >= 18 px) projde a v `TC-07-72` i `TC-07-73` vložený styl `html { font-size: 225%; }` text nezvětší (zůstane 18 px), takže se nic neořízne ani nepřekryje a oba testy projdou, přestože text při zvětšení v prohlížeči neroste (a skutečné 200% zvětšení nebylo ověřeno) v rozporu s `AK13`. | V `expectReadable` (`tests/tk-07/text-200.spec.ts:15-23`) zavolat `const sizes = await measure.fontSizes()` a ověřit `expect(sizes.base).toBeGreaterThanOrEqual(MIN_BASE_FONT_PX * 2)` a `expect(sizes.smallest.size).toBeGreaterThanOrEqual(MIN_BASE_FONT_PX * 2)`. |
| 28 | `Tk07Hero.readShade()` čte jen `backgroundColor` pseudoelementu `header[data-look="hero"]::before` a ignoruje jeho `opacity` i to, zda se pseudoelement vůbec vykresluje (`content`, `display`, `visibility`). | střední | `pages/tk07-hero.ts:54-78`, `tests/tk-07/gap-hero-band.spec.ts:30-37` | `TC-07-93`, `TK-07/AK16` (`N-5/AK1`) | V `app_src/src/app/globals.css:388-394` se ztmavení pásu změní z `color-mix(..., 72%, transparent)` na běžné `background: var(--color-night); opacity: 0.3;` nebo se z `::before` omylem odstraní `content: ""` (případně nastaví `display: none`). `getComputedStyle(band, '::before').backgroundColor` vrátí neprůhlednou `#1d2738` (alpha 255) — a u chybějícího `content: ""` dál vrací deklarovanou barvu z pravidla, přestože se ztmavení vůbec nevykreslí. `TC-07-93` spočítá kontrast ~15 : 1 (resp. ~6 : 1) a projde, ačkoli skutečný kontrast bílého textu nad bílým bodem fotky klesne na 1,88 : 1 (resp. 1 : 1), což porušuje `AK16`. | V `Tk07Hero.readShade()` (`pages/tk07-hero.ts:54-78`) ověřit u `beforeStyle = getComputedStyle(band, '::before')`, že `beforeStyle.content !== 'none' && beforeStyle.content !== 'normal'`, `beforeStyle.display !== 'none'` a `beforeStyle.visibility !== 'hidden'`, a vynásobit `shade[3]` hodnotou `parseFloat(beforeStyle.opacity)` (obdobně zohlednit `opacity` u `heading` a `subtitle`). |
| 29 | Kontrola oříznutého textu `Tk07Measure.textProblems()` prochází jen potomky `body` (`document.querySelectorAll('body *')`), takže vynechává samotné `html` a `body`. | nízká | `pages/tk07-measure.ts:92`, `tests/tk-07/text-200.spec.ts:16-22` | `TC-07-72`, `TC-07-73`, `TK-07/AK13` (`N-2/AK4`) | Aplikace přidá `body { overflow-x: hidden; }` (nebo `html { overflow-x: clip; }`). Při 100% písmu na 360 px obsah nepřeteče (`no-side-scroll.spec.ts` projde), ale při 200% písmu (36 px) v `TC-07-72`/`TC-07-73` přeteče text za pravý okraj okna a `body`/`html` ho bez možnosti posunu uřízne. Protože `text-200.spec.ts` na `scroll.contentWidth > scroll.windowWidth` nepadá a `textProblems()` kontroluje jen `'body *'`, testy projdou, přestože část textu zmizela (`AK13`). | V `pages/tk07-measure.ts:92` zahrnout do smyčky i `document.documentElement` a `document.body`: `[document.documentElement, document.body, ...Array.from(document.querySelectorAll<HTMLElement>('body *'))]`. |

Soubory bez výhrad: `tests/tk-07/axe-admin.spec.ts`, `tests/tk-07/axe-client.spec.ts`, `tests/tk-07/both-widths.spec.ts`, `tests/tk-07/control-size.spec.ts`, `tests/tk-07/font.spec.ts`, `tests/tk-07/labels-and-messages.spec.ts`, `tests/tk-07/no-side-scroll.spec.ts`, `tests/tk-07/state-without-colour.spec.ts`.



## tests/tk-08

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Test case a AK | Chyba aplikace, která by prošla | Návrh opravy |
|---|---|---|---|---|---|---|
| 30 | `PageTexts.read()` nečte žádný prvek stavu rezervace (`[data-testid="booking-status"]`), protože všechny výskyty leží uvnitř kontejnerů vyloučených přes `dataSelector` (`booking-row`, `[data-testid="booking-detail"] dd`, `client-history`), a `visible('span, small')` volá s `allowedInData = false`. | nízká | `pages/page-texts.ts:60-79,90-91,136-137`, `tests/tk-08/no-english-text.spec.ts:153,161` | `TC-08-69`, `TK-08/AK4` (`N-4`) | V `app_src/src/texts/cs.ts:424-428` zůstane u stavu rezervace anglický text (`pending: "Pending"`, `confirmed: "Confirmed"`, `cancelled: "Cancelled"`) nebo komponenta `BookingStatus` (`app_src/src/app/sprava/booking-status.tsx:14`) vypíše surový kód stavu. Přestože `ENGLISH_TERMS` výrazy `'Pending'`, `'Confirmed'` a `'Cancelled'` obsahuje (`data/tk08-language-footer.ts:71-73`), `TC-08-69` založí čekající rezervaci a projde `/sprava` i `/sprava/rezervace/<id>`, všechny tři výskyty `BookingStatus` v aplikaci (`admin-section.tsx:122`, `detail-section.tsx:75`, `card-section.tsx:56`) spolkne `inData(element)` a `inlines` nepřečte žádný stav rezervace. Jediný automatický test pro `TK-08/AK4` (`@TC-08-69`) tak projde, ačkoli na obrazovce svítí viditelné anglické slovo. | V `pages/page-texts.ts:137` zahrnout do `inlines` (nebo samostatného pole) i `visible('[data-testid="booking-status"]', true)` — prvek nese jen pevný text stavu z aplikace, nikdy uživatelská data — a v `tests/tk-08/no-english-text.spec.ts:161` na detailu rezervace ověřit, že byl stav skutečně přečten. |

Soubory bez výhrad: `tests/tk-08/footer.spec.ts`, `tests/tk-08/language.spec.ts`.
