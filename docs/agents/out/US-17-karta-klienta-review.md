# Review dávky US-17-karta-klienta

Zkontrolované test casy: `docs/test-cases/US-17-karta-klienta.md` (TC-17-01 až TC-17-16) proti `docs/user-stories/US-17-karta-klienta-a-poznamky.md`.

## Nálezy

| # | Nález | Závažnost (vysoká / střední / nízká) | Soubor:řádek | Důkaz | Návrh opravy |
| --- | --- | --- | --- | --- | --- |
| 1 | `TC-17-16` neověřuje hodnotu pole `Telefon` po novém otevření karty (jak uvádí sekce „Pro automatizaci“), ověřuje jen `heading`, DB a seznam klientů | nízká | `tests/us-17/card-contacts.spec.ts:329-336` | Test kontroluje `card.heading`, `requireCard(client.id)` a `list.rowOf(client.name)`, ale neotevírá kartu znovu pro kontrolu `card.phoneField` (AK28 samo o sobě požaduje jen zobrazení na kartě) | Volitelně doplnit `await card.open(client.id); await expect(card.phoneField).toHaveValue('777 123 456');` |
| 2 | Lokátory formulářů v `OwnerClientCardPage` nemají `.filter({ visible: true })` | nízká | `pages/owner-client-card-page.ts:32-34,96-98,183-185` | `heading`, `history` a `notes` mají `.filter({ visible: true })`, ale `contactsForm`, `newNoteForm` a `deleteForm` ne | Pro konzistenci při případné klientské navigaci mezi kartami doplnit `.filter({ visible: true })` |

## Test casy bez výhrad

- **TC-17-01** (`@TC-17-01`, `tests/us-17/client-list.spec.ts:15-47`)
- **TC-17-02** (`@TC-17-02`, `tests/us-17/client-list.spec.ts:51-70`)
- **TC-17-03** (`@TC-17-03`, `tests/us-17/client-list.spec.ts:75-106`)
- **TC-17-04** (`@TC-17-04`, `tests/us-17/card-contacts.spec.ts:17-47`)
- **TC-17-05** (`@TC-17-05`, `tests/us-17/card-contacts.spec.ts:51-84`)
- **TC-17-06** (`@TC-17-06`, `tests/us-17/card-contacts.spec.ts:89-108`)
- **TC-17-07** (`@TC-17-07`, `tests/us-17/card-contacts.spec.ts:112-136`)
- **TC-17-08** (`@TC-17-08`, `tests/us-17/card-contacts.spec.ts:140-161`)
- **TC-17-09** (`@TC-17-09`, `tests/us-17/card-contacts.spec.ts:165-194`)
- **TC-17-10** (`@TC-17-10`, `tests/us-17/card-contacts.spec.ts:198-223`)
- **TC-17-11** (`@TC-17-11`, `tests/us-17/card-contacts.spec.ts:227-251`) — záměrně odhaluje chybu aplikace popsanou v Q1
- **TC-17-12** (`@TC-17-12`, `tests/us-17/card-contacts.spec.ts:255-279`)
- **TC-17-13** (`@TC-17-13`, `tests/us-17/card-contacts.spec.ts:283-310`)
- **TC-17-14** (`@TC-17-14`, `tests/us-17/card-history.spec.ts:13-52`)
- **TC-17-15** (`@TC-17-15`, `tests/us-17/client-list.spec.ts:110-139`)

## Co nebylo čteno nebo ověřeno

- Testy nebyly spuštěny (`npm test` je v režimu review zakázáno), nebylo tedy ověřeno jejich skutečné projití proti běžící aplikaci a databázi.
- Soubory `.env` a jejich varianty nebyly otevírány.
