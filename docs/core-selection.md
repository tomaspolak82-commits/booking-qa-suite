# Návrh jádra (`@core`), 2026-12-14, ke schválení

Zdroj: `tests.txt` (864 testů z posledního běhu), rozhodnutí 2026-12-14 „Vrstvy testů“, `docs/strategy.md` odd. 4, `docs/bugs/*.md`.
Vyřazeno předem: 16 testů z `docs/bugs` (BUG-001 až BUG-011) a 3 smazané duplicity (TC-01-71, TC-10-10, TC-07-80). Žádný z nich v návrhu není.
Pravidla výběru: jeden silný test na třídu nebo hranici, přednost ověření v databázi nebo v odpovědi serveru, pomalá příprava jen u R1–R4.

## 1. Tabulka

### R1 Zdvojená rezervace, souběh, překryv včetně pauz, obejití limitu na telefon (24)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| tk-04/simultaneous-same-time.spec.ts :: twenty requests for the same time at once save exactly one booking and leave one row for that time | TC-04-69 | nejsilnější souběh na jeden čas, ověřuje řádky v DB |
| tk-04/simultaneous-gap.spec.ts :: a booking at the client 9:00 to 10:00 and one at the studio 10:00 to 11:00 sent at once: the first to arrive is saved | TC-04-70 | souběh s pauzou na cestu, jiná větev než stejný čas |
| tk-04/overlap-guard.spec.ts :: the table refuses five kinds of overlap with a pending booking and keeps only the original | TC-04-61 | poslední pojistka v DB, pět tvarů překryvu |
| tk-04/overlap-guard.spec.ts :: the table refuses an overlap with a confirmed booking whatever the place and the service are | TC-04-62 | pojistka v DB i pro potvrzené |
| us-02/booked-times.spec.ts :: a submission for the time of a pending booking is refused, with a stale offer and with a time never offered | TC-02-03 | server odmítne obsazený čas i mimo nabídku |
| us-02/booked-times.spec.ts :: a pending booking takes its time out of the offer | TC-02-02 | výpočet nabídky počítá s čekající rezervací |
| us-02/adjacent-bookings.spec.ts :: an overlap of one minute is refused and the first start after the neighbour is saved | TC-02-12 | hranice překryvu o minutu na úrovni aplikace |
| us-02/cancelled-bookings.spec.ts :: after a pending and a confirmed booking are cancelled their times are offered again and a submission for one passes | TC-02-09 | zrušená nesmí blokovat (filtr stavů) |
| us-02/blocked-times.spec.ts :: a short block inside a massage removes every time the massage would run into | TC-02-08 | překryv s blokací uvnitř délky masáže |
| us-04/travel-pause-one-minute.spec.ts :: a gap of 29 minutes after a neighbour at the client is refused and a gap of 30 minutes is accepted | TC-04-03 | hranice pauzy na cestu za sousedem |
| us-04/travel-pause-one-minute.spec.ts :: a gap of 29 minutes before a following neighbour at the studio is refused and a gap of 30 minutes is accepted | TC-04-04 | hranice pauzy na cestu před sousedem |
| us-04/pause-at-studio.spec.ts :: with the pause at the studio 15 minutes a gap of 15 minutes is accepted and a gap of 14 minutes is refused | TC-04-12 | hranice pauzy u nás |
| us-04/client-home-after-studio.spec.ts :: a pair with one massage at the client needs the pause for the way, neither the sum with the pause at the studio nor the smaller one | TC-04-18 | správná kombinace dvou pauz |
| us-01/place-checks.spec.ts :: a time offered at the studio is refused when it is sent for the client home, where the travel pause is missing | TC-01-11 | podvržené místo obejde pauzu na cestu |
| us-06/simultaneous-submissions.spec.ts :: two simultaneous sends on a phone with room for one booking save exactly one and refuse the other by the limit | TC-06-11 | obejití limitu souběhem |
| us-06/third-booking-refused.spec.ts :: a third booking on a phone with a pending and a confirmed future booking is refused, and the same time passes with another phone | TC-06-02 | základ limitu, oba stavy se počítají |
| us-06/phone-spellings.spec.ts :: bookings sent with different spellings of one phone are stored in one form and counted together | TC-06-09 | obejití limitu jiným zápisem čísla |
| us-06/cancelled-bookings.spec.ts :: a booking cancelled by the owner does not count to the limit, so the second active booking on the phone is saved | TC-06-04 | filtr stavů v limitu |
| us-05/booking-repeated-submission.spec.ts :: two sends of the same form at the same time, each with its own ALTCHA solution, save a single booking | TC-05-37 | souběžné odeslání téhož formuláře |
| tk-03/same-check-at-once.spec.ts :: two simultaneous submissions with the same solution of the check against robots save exactly one booking | TC-03-65 | souběh nad jedním řešením ALTCHA |
| us-10/us10-confirm-operations-at-once.spec.ts :: four operations at once, clicked as confirm, cancel, edit, delete: one wins, the rest are refused and the audit matches | TC-10-18 | souběh operací majitelky nad jednou rezervací |
| us-12/manual-write-duplicates.spec.ts :: two simultaneous sendings of the same request save a single booking | TC-12-14 | souběh u ručního zápisu |
| us-12/us12-warn-overlap-write.spec.ts :: a booking that overlaps a pending booking is refused at once, also when it breaks the grid too | TC-12-49 | ani majitelka nezapíše překryv |
| us-12/us12-warn-overlap-edit.spec.ts :: an edit that would overlap another booking or a block is refused and the booking stays where it was | TC-12-51 | překryv přesunem při úpravě |

### R2 Správný čas a přechod času (20)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| us-03/cutoff.spec.ts :: a booking for tomorrow sent at 17:59 is accepted and stored as pending | TC-03-01 | dolní hranice uzávěrky 18:00 |
| us-03/cutoff.spec.ts :: a booking for tomorrow sent at 18:00 is refused as closed and nothing is stored | TC-03-02 | horní hranice uzávěrky 18:00 |
| us-03/furthest-day.spec.ts :: a copy of the request for day 91 is refused as too far ahead and for day 90 it is saved | TC-03-07 | hranice 90 dní na serveru |
| us-03/today.spec.ts :: a booking for today is refused at every hour and nothing is stored | TC-03-04 | dnešek nikdy |
| us-03/prague-day.spec.ts :: at 00:30 in Prague a copy for the Prague today is refused, for tomorrow and for day 90 it is saved | TC-03-18 | pražský den místo UTC |
| us-03/clock-change-cutoff.spec.ts :: a booking for Monday sent at 18:00 on the day the summer time starts is refused | TC-03-12 | uzávěrka v den přechodu na letní čas |
| us-03/clock-change-cutoff.spec.ts :: a booking for Monday sent at 18:00 on the day the winter time starts is refused | TC-03-14 | uzávěrka v den přechodu na zimní čas |
| us-03/clock-change-furthest-day.spec.ts :: with the summer time starting inside the 90 days, day 90 is accepted and day 91 refused at noon and at 23:30 | TC-03-15 | 90 dní přes přechod času |
| tk-05/season-storage.spec.ts :: a winter booking at 00:30 is stored as 23:30 UTC of the day before and shown on its own day | TC-05-62 | posun přes půlnoc UTC |
| tk-05/clock-change-and-season-crossing.spec.ts :: a booking made in summer for a winter term is shown as 10:00, not 09:00, and stored as 09:00 UTC | TC-05-67 | posun podle data termínu, ne podle „teď“ |
| tk-05/clock-change-and-season-crossing.spec.ts :: a booking made in winter for a summer term is shown as 10:00, not 11:00, and stored as 08:00 UTC | TC-05-66 | totéž opačným směrem |
| tk-05/server-time-zone.spec.ts :: with the server and the browser in New York time the confirmation, the overview and the audit log show Prague time | TC-05-71 | aplikace nezávisí na časové zóně serveru |
| us-04/clock-change-missing-times.spec.ts :: a send for 02:00 or 02:30 on the day of the change to summer time is refused and saves nothing, 03:00 is saved | TC-04-33 | neexistující čas se neuloží |
| us-04/clock-change-missing-times.spec.ts :: on the day of the change to summer time 01:30 is offered and the booking lasts 60 real minutes, ending at 03:30 | TC-04-35 | délka v reálných minutách přes přechod |
| us-09/week-view.spec.ts :: the week of today follows the Prague midnight, not UTC | TC-09-12 | přehled majitelky podle pražské půlnoci |
| us-13/us13-input-checks.spec.ts :: a block over the skipped hour of the change to summer time lasts 60 real minutes, a time that does not exist is refused | TC-13-19 | blokace přes přechod času |
| us-12/us12-warn-clock-change.spec.ts :: a time that does not exist on the night of the change to summer time is refused at once and also after a confirmation, a write and an edit | TC-12-57 | ani majitelka neuloží neexistující čas |

### R3 Únik cizích dat (10)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| us-02/foreign-data-privacy.spec.ts :: the page with the offer holds no data and no time of foreign bookings and blocks, not even hidden | TC-02-41 | stránka s nabídkou včetně skrytých dat |
| us-02/foreign-data-privacy.spec.ts :: the answers to a refused send and to a saved send hold no data and no time of foreign bookings and blocks | TC-02-43 | odpovědi serveru na odeslání |
| us-02/full-day-privacy.spec.ts :: a day full of bookings shows only the sentence, with no reason and no data of the bookings | TC-02-44 | plný den nic neprozradí |
| us-02/stale-offer-message-privacy.spec.ts :: a time taken by a pending booking meanwhile is refused with a message that holds no data of that booking | TC-02-46 | chybová hláška při kolizi |
| us-06/refusal-message.spec.ts :: the refusal by the limit holds no name, time, service, note or address of the other bookings on the phone | TC-06-15 | hláška limitu neprozradí jiné rezervace na číslo |
| tk-02/perm-client-privacy.spec.ts :: the answers to the sending of a booking, also when the phone or the name matches a card, hold nothing of the card and no booking gets a card | TC-02-80 | shoda s kartotékou neprozradí kartu |
| tk-02/perm-client-privacy.spec.ts :: the page with the offer holds nothing of the cards of other clients, their notes or the booking linked to a card | TC-02-79 | kartotéka mimo veřejnou stránku |
| us-05/booking-two-forms.spec.ts :: two forms opened separately save two bookings, each with the data of its own client | TC-05-44 | data dvou klientů se nepomíchají |
| tk-06/booking-audit-personal-data.spec.ts :: confirming, editing, cancelling and deleting a booking write four records without any personal value | TC-06-65 | osobní údaje v auditu (DB), čtyři operace |
| us-18/audit-entry-contents.spec.ts :: a changed personal value names the field and holds neither the old nor the new value | TC-18-06 | osobní údaje v auditním výpisu |

### R4 Přístup do správy bez přihlášení (30)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| us-08/login.spec.ts :: passwords that only resemble the right one do not sign in, the right one does afterwards | TC-08-04 | porovnání hesla, včetně úspěšného přihlášení |
| us-08/password-change.spec.ts :: changing the password ends all logins; the old password is refused and the new one signs in | TC-08-10 | změna hesla ukončí přihlášení |
| us-08/session-lifetime.spec.ts :: after 12 hours the login has expired although the owner kept working | TC-08-07 | absolutní platnost 12 h |
| us-08/logout.spec.ts :: after signing out the old cookie no longer signs in | TC-08-08 | odhlášení zneplatní cookie |
| tk-01/limit-address.spec.ts :: the sixth attempt with the right password is refused after five failed ones | TC-01-81 | horní hranice zámku adresy |
| tk-01/limit-address.spec.ts :: the fifth attempt with the right password succeeds after four failed ones | TC-01-84 | dolní hranice zámku adresy |
| tk-01/limit-window.spec.ts :: failed attempts older than 15 minutes do not count | TC-01-87 | okno 15 minut |
| tk-01/login-cookie.spec.ts :: the cookie of the login has the safe flags | TC-01-69 | HttpOnly, Secure, SameSite |
| tk-01/password-storage.spec.ts :: the stored password is a salted scrypt hash with OWASP parameters | TC-01-61 | uložení hesla (DB) |
| tk-02/perm-owner-pages.spec.ts :: the overview of a day without a login shows the login form and none of the bookings, as a page or as data of components | TC-02-61 | hlavní stránka správy anonymně |
| tk-02/perm-audit-and-card-pages.spec.ts :: the audit log without a login, also with a filter, shows the login form and no entry, no table and no message about the filter | TC-02-76 | audit anonymně |
| tk-02/perm-confirm.spec.ts :: a confirmation from the detail of a booking sent without a login is refused and changes nothing | TC-02-63 | potvrzení anonymně |
| tk-02/perm-bookings.spec.ts :: cancelling, editing and deleting a booking without a login (both steps of the deletion) are refused and the bookings stay as they were | TC-02-68 | operace s rezervací anonymně |
| tk-02/perm-bookings.spec.ts :: assigning a client, cancelling days and deleting the bookings of days without a login are refused and answer neither with a list nor with a fingerprint | TC-02-69 | hromadné operace anonymně |
| tk-02/perm-card-file.spec.ts :: changing a card, adding, changing and deleting a note and deleting a client without a login are refused, give no data and change nothing | TC-02-78 | kartotéka anonymně |
| tk-02/perm-manual-booking.spec.ts :: writing a booking by hand without a login is refused, at the first sending and at the second one after the warning, and nothing is made | TC-02-75 | ruční zápis anonymně |
| tk-02/perm-services-settings.spec.ts :: adding and removing a block of hours and of a whole day without a login are refused and the blocks stay as they were | TC-02-74 | blokace anonymně |
| tk-02/perm-services-settings.spec.ts :: adding, editing, switching off and on and deleting a service without a login are refused and the services stay as they were | TC-02-72 | služby anonymně |
| tk-02/perm-services-settings.spec.ts :: saving the schedule, the rules and the contact without a login is refused, also with invalid values, and the settings stay as they were | TC-02-73 | nastavení anonymně |
| tk-02/perm-expired-session.spec.ts :: with an expired session every page of the administration shows the login form and no data | TC-02-66 | prošlá session na stránkách |
| tk-02/perm-invented-cookie.spec.ts :: a valid cookie with a changed character, under another name or empty works like no login for the overview and the confirmation | TC-02-65 | podvržená cookie |
| tk-02/tk02-origin-admin-matrix.spec.ts :: administration Origin foreign: bookings | TC-02-99 | cizí Origin, operace s rezervacemi, s kontrolou vlastním Origin |
| tk-02/tk02-origin-admin-matrix.spec.ts :: administration Origin null: bookings | TC-02-92 | třída Origin null |
| tk-02/tk02-origin-admin-matrix.spec.ts :: administration Origin missing: bookings | TC-02-94 | třída chybějící Origin |
| tk-02/tk02-origin-public-matrix.spec.ts :: public booking Origin foreign | TC-02-99 | cizí Origin u veřejné rezervace |
| tk-02/tk02-origin-public-matrix.spec.ts :: public login Origin foreign | TC-02-99 | cizí Origin u přihlášení |
| tk-02/tk02-forms-settings.spec.ts :: Origins that only look like the site (another port, another host name, a suffix) are refused too | TC-02-83 | podobné Origin (port, host, přípona) |

### R5 Průchod objednávky od klienta k majitelce (16)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| us-05/booking-at-studio.spec.ts :: booking at the studio without an address is saved as pending and confirmed to the client | TC-05-01 | hlavní cesta u nás |
| us-05/booking-form-checks.spec.ts :: the form at the client home has name, phone, address and note, and the booking is saved with address and note | TC-05-10 | hlavní cesta u klienta |
| us-01/place-saved.spec.ts :: a booking sent for the client home is saved with the place "u klienta" and the overview says so | TC-01-09 | majitelka vidí místo u klienta |
| us-01/place-saved.spec.ts :: a booking sent for the studio is saved with the place "u nás" and the overview says so | TC-01-10 | majitelka vidí místo u nás |
| us-07/confirmation.spec.ts :: confirmation shows the summary of the booking and the sentence about waiting for confirmation | TC-05-05 | klient vidí, co objednal |
| us-01/saved-service-values.spec.ts :: a booking sent with another length and price in the form is saved with the length and price of the service | TC-01-02 | podvržená délka a cena (DB) |
| us-01/place-checks.spec.ts :: a send without a place or with a place that does not exist is refused, the same send with the place is saved | TC-01-08 | povinné a platné místo |
| us-01/service-card.spec.ts :: a form opened before the service was switched off is refused and the existing booking stays as it was | TC-01-05 | vypnutá služba se nedá objednat |
| us-02/offer-by-service.spec.ts :: the offer lists only the free times of the chosen service and day | TC-02-01 | základ nabídky |
| us-05/booking-form-checks.spec.ts :: phone with the prefix 00420, with +421, with a leading 0 or with letters is refused; a valid phone then goes through | TC-05-14 | ověření telefonu na serveru |
| us-05/booking-form-limits.spec.ts :: an address of 4 characters is refused at the client home and an address of 5 characters goes through | TC-05-18 | hranice adresy návštěvy |
| us-09/pending-bar.spec.ts :: a pending booking of the shown week is in the bar and in its day, one of another week only in the bar | TC-09-02 | nová rezervace se majitelce ukáže |
| us-09/booking-list.spec.ts :: the list shows each booking of the day with its status as text | TC-09-07 | přehled dne se stavy |
| tk-03/missing-and-altered-check.spec.ts :: a form with a solution of the check against robots that was altered in its signature, its result or its task is refused; the unchanged solution is saved | TC-03-62 | ALTCHA: podpis a výsledek |
| tk-03/used-check.spec.ts :: a solution that saved a booking is refused for a new form with another time and phone; a new solution saves that form | TC-03-67 | ALTCHA: opakované použití |
| tk-03/address-limit.spec.ts :: the eleventh booking from one address within an hour is refused and the message shows the owner phone | TC-03-68 | limit 10 rezervací za hodinu z adresy |

### Hlavní operace majitelky (47)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| us-10/us10-confirm-confirm.spec.ts :: confirming a pending booking from its detail changes the state and writes one audit record | TC-10-01 | potvrzení z detailu (DB) |
| us-16/confirm-with-client.spec.ts :: without a match "Nový klient" is chosen beforehand and confirming from the bar and from the detail creates a card from the booking | TC-16-03 | potvrzení zakládá kartu |
| us-16/confirm-with-client.spec.ts :: the server refuses a confirmation without a client and with a client that does not exist, then confirms with the chosen client | TC-16-05 | server hlídá volbu klienta |
| us-10/us10-confirm-cancel-saved.spec.ts :: cancelling a pending booking by the owner saves the state, who cancelled and the audit record | TC-10-11 | zrušení (DB) |
| us-10/us10-confirm-cancel-reason.spec.ts :: the server refuses copies of the cancellation with a missing, empty or unknown reason and accepts the unchanged copy | TC-10-08 | povinný důvod na serveru |
| us-10/us10-confirm-cancel-frees-time.spec.ts :: cancelling a booking at the studio offers its time again and does not free the time of the booking next to it | TC-10-05 | zrušení uvolní jen svůj čas |
| us-10/us10-confirm-cancel-frees-time.spec.ts :: cancelling a confirmed booking at the client home frees its time and the travel pause around it, for both places | TC-10-06 | zrušení uvolní i pauzu na cestu |
| us-10/us10-confirm-cancelled-stays.spec.ts :: a cancelled booking cannot be confirmed, edited or cancelled again even when the old pages carry the same version | TC-10-32 | zrušená zůstane zrušená |
| us-10/us10-delete-confirm-and-audit.spec.ts :: deleting a pending booking after the question removes it for good, offers its time again and writes an audit record without personal data | TC-10-21 | smazání rezervace |
| us-10/us10-delete-forged-requests.spec.ts :: a request to delete without the valid fingerprint of the confirmation deletes nothing and the valid one deletes | TC-10-24 | smazání jen s platným potvrzením |
| us-12/manual-write-saved.spec.ts :: an owner booking at the client with every field is saved as confirmed with the audit record and without the check against robots | TC-12-01 | ruční zápis u klienta (DB) |
| us-12/manual-write-saved.spec.ts :: an owner booking at the studio at opening time without a note takes the length and the price of the chosen service | TC-12-02 | ruční zápis u nás, délka a cena |
| us-12/manual-write-limits.spec.ts :: the owner writes a third booking for a phone that has used the web limit of two | TC-12-16 | limit platí jen pro web |
| us-12/us12-warn-rules.spec.ts :: a start off the grid is warned about, saved only after "Přesto uložit", and the grid counts from the opening time | TC-12-41 | mechanismus varování a potvrzení |
| us-12/us12-warn-rules.spec.ts :: tomorrow after the cutoff (18:00) is warned about, tomorrow one minute before the cutoff (17:59) is saved at once | TC-12-43 | uzávěrka u ručního zápisu, hranice |
| us-16/manual-booking-client.spec.ts :: a booking written by hand with a match in the card file is not saved until the owner chooses the client | TC-16-12 | ruční zápis a kartotéka |
| us-12/us12-edit-version-and-no-change.spec.ts :: an edit sent from a form opened before the booking changed overwrites nothing and the form shows the current state | TC-12-37 | úprava ze zastaralého formuláře |
| us-12/us12-edit-audit.spec.ts :: an edit of the time, place, name, phone, address and note is audited with the names of the personal fields and none of their values | TC-12-30 | úprava všech polí se uloží |
| us-12/us12-edit-version-and-no-change.spec.ts :: moving a booking at the client by 30 minutes is saved without an overlap error and without a warning about the pause | TC-12-39 | přesun nekoliduje sám se sebou |
| us-13/us13-offer-effect.spec.ts :: a block 13:00-15:00 is saved and the client is not offered any time that would run into it | TC-13-01 | blokace mění nabídku |
| us-13/us13-submission.spec.ts :: a send for a time inside the block is refused, the times right before and after the block are saved | TC-13-02 | blokace na serveru, hranice |
| us-13/us13-submission.spec.ts :: after the block is removed its times are offered again and a send for 13:00 is saved | TC-13-09 | odebrání blokace |
| us-13/us13-offer-effect.spec.ts :: a whole-day block removes every time of the day and does not run into the next open day | TC-13-06 | celodenní blokace |
| us-13/us13-notice-over-bookings.spec.ts :: a block over a pending and a confirmed booking saves nothing at first, lists both and is saved on confirmation with the bookings unchanged | TC-13-21 | blokace přes rezervace |
| us-13/us13-input-checks.spec.ts :: a block that ends before it starts or at the same minute is refused, one that ends 5 minutes later is saved | TC-13-14 | platnost rozsahu blokace |
| us-14/create-and-edit.spec.ts :: a service the owner adds is offered to the client at once | TC-14-01 | přidání služby |
| us-14/switch-and-delete.spec.ts :: a service the owner switches off is not offered any more and its booking stays | TC-14-11 | vypnutí služby |
| us-14/switch-and-delete.spec.ts :: a service with a pending booking cannot be deleted | TC-14-13 | smazání služby s rezervací |
| us-14/service-limits.spec.ts :: duration of 10, 245 and 17 minutes is not saved | TC-14-04 | hranice a krok délky |
| us-15/schedule-effect-on-offer.spec.ts :: a Wednesday changed to 10:00-18:00 is offered from 10:00 to 17:00 at once and 9:00 is not offered | TC-15-02 | rozvrh mění nabídku |
| us-15/schedule-effect-on-offer.spec.ts :: a day marked closed shows the client only the sentence that no term is free | TC-15-03 | zavřený den |
| us-15/schedule-warning.spec.ts :: bookings before the new start are listed, the schedule is saved only after the confirmation and the bookings stay | TC-15-81 | změna rozvrhu přes rezervace |
| us-15/rules-effect-on-offer.spec.ts :: an interval of 15 minutes offers the time 09:15 that the interval of 30 minutes did not | TC-15-71 | pravidlo intervalu začátků |
| us-15/rules-effect-on-offer.spec.ts :: with the cutoff changed to 12:00 a booking for tomorrow sent at 12:00 is refused and nothing is stored | TC-15-73 | nastavitelná uzávěrka |
| us-15/rules-effect-on-offer.spec.ts :: with the furthest day changed to 30 days the 30th day is offered and a booking for it is accepted, the 31st day is not offered | TC-15-74 | nastavitelný horizont |
| us-15/phone-limit-change.spec.ts :: a limit lowered below the bookings of a phone cancels none of them and refuses the next one from that phone | TC-15-79 | nastavitelný limit na telefon |
| us-11/us11-cancel-confirm.spec.ts :: the confirmation cancels all bookings of the list by the owner, each with its own audit entry, and names the clients | TC-11-08 | hromadné zrušení |
| us-11/us11-cancel-requests.spec.ts :: a request to cancel without a valid confirmation cancels nothing and the server asks again | TC-11-02 | hromadné zrušení jen s potvrzením |
| us-11/us11-delete-confirm.spec.ts :: the confirmation deletes all cancelled bookings of the list, each gets a record without personal data | TC-11-31 | hromadné smazání |
| us-11/us11-delete-warning.spec.ts :: the bookings that are not cancelled are listed in a warning with their count and the reason and stay, the cancelled one is deleted | TC-11-26 | aktivní rezervace se nesmažou |
| us-11/us11-delete-choice.spec.ts :: a request to delete without a valid confirmation deletes nothing, the original request deletes both | TC-11-46 | hromadné smazání jen s potvrzením |
| us-17/card-contacts.spec.ts :: editing the name and the phone saves the contacts and keeps the address | TC-17-04 | úprava karty |
| us-17/delete-client.spec.ts :: deleting a client with two notes asks first, then removes the card and the notes and writes one audit entry | TC-17-60 | smazání klienta |
| us-17/delete-client-with-booking.spec.ts :: a client with a confirmed booking cannot be deleted, not even in the database as the account of the application | TC-17-63 | klient s rezervací zůstane |

### Ostatní: pravidla nabídky (3)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| us-02/working-hours-edges.spec.ts :: a send for 16:00 is saved from 16:00 to 17:00 and a send for 16:30 is refused as outside the working hours | TC-02-50 | konec pracovní doby, hranice |
| us-02/closed-day.spec.ts :: a send for a closed day is refused as a day without work and nothing is saved on it | TC-02-54 | zavřený den na serveru |


### Doplněno po druhém názoru Gemini 4 Neon (8)

| Test (soubor :: název) | TC | Proč v jádru |
|---|---|---|
| tk-02/tk02-origin-public-matrix.spec.ts :: logout Origin foreign | TC-02-99 | R4: odhlášení má vlastní kontrolu Origin (ověřeno v kódu, `app/actions.ts`) |
| tk-02/tk02-forms-session.spec.ts :: a confirmation sent with a foreign Origin, from the overview and from the detail, leaves the booking pending | TC-02-91 | R4: potvrzení má vlastní kontrolu Origin (ověřeno v kódu) |
| tk-03/missing-and-altered-check.spec.ts :: a form sent without the field of the check against robots, or with an empty one, is refused and saves nothing; with a valid check it is saved | TC-03-61 | R5: rezervace bez ověření ALTCHA |
| us-04/clock-change-missing-times.spec.ts :: a send for 02:00 or 02:30 on the day of the change to winter time is refused and saves nothing, 03:00 is saved | TC-04-34 | R2: zimní přechod času |
| us-18/audit-entry-contents.spec.ts :: adding, changing and deleting a note is in the list without the text of the note | TC-18-05 | majitelka: poznámky klienta a jejich audit |
| us-12/us12-edit-service-change-overview.spec.ts :: after the owner changes the service the existing bookings keep the old name, length and price and a new booking gets the new ones | TC-12-40 | majitelka: úprava služby a snímek u starých rezervací |
| us-14/switch-and-delete.spec.ts :: a service nobody booked is deleted and disappears | TC-14-15 | majitelka: smazání služby |
| us-16/assign-client.spec.ts :: a client can be assigned and changed in the detail of a confirmed booking, the same client again changes nothing, the changes are in the audit | TC-16-15 | majitelka: přiřazení klienta |

## 2. Počet

**148 testů** po druhém názoru (kontrola skriptem: všechny existují, žádný se neopakuje, žádný není v `docs/bugs` ani mezi smazanými duplicitami). Počty v nadpisech oddílů R1 až „Ostatní“ jsou z původního návrhu (150); po druhém názoru se vyřadilo 10 a doplnilo 8, viz oddíl 5.

## 5. Změny po druhém názoru (Gemini 4 Neon Medium, `docs/agents/out/gemini-core-2026-12-14.md`)

- **Vyřazeno (10):** TC-01-90 (jednou z 10 běhů spadl bez příčiny, `docs/one-off-failures.md`); cizí Origin správy pro kartotéku a nastavení (všech 21 akcí správy sdílí jednu kontrolu, ověřeno v `app_src/src/app/sprava/admin-actions.ts`, stačí jedna skupina); TC-05-61 a TC-05-63 (totéž ukládání ověřují TC-05-66 a TC-05-67 i s volbou posunu podle data termínu); TC-10-02 (potvrzení z přehledu kryje TC-16-03); TC-14-06, TC-03-06, TC-15-57, TC-04-23 (slabší poměr přínosu, uvolnění místa).
- **Doplněno (8):** cizí Origin u odhlášení a u potvrzení (veřejné akce mají kontrolu každá zvlášť, ověřeno v `app_src/src/app/actions.ts`), rezervace bez pole ALTCHA, zimní přechod času, poznámky klienta, úprava a smazání služby, přiřazení klienta.
- **Nepřevzato:** TC-02-77 a TC-02-62 (stránky správy bez přihlášení) padají na schválenou chybu BUG-010, jádro musí být zelené; TC-18-01, TC-18-54/55 (výpis a filtry auditu) a vyřazení TC-01-10, TC-05-05 (domněnka bez čtení testů; TC-01-10 ověřuje přehled majitelky, TC-05-05 je jediný test potvrzení klientovi).

## 3. Story a TK bez testu v jádru

- **TK-07** (přístupnost, šířky, kontrast, klávesnice): žádné z pěti rizik nehlídá; kosmetika UI, a11y běží v celé sadě.
- **TK-08** (patička, jazyk, české texty): texty bez dopadu na rizika.

Všechny ostatní (US-01 až US-18, TK-01 až TK-06) mají aspoň jeden test. Slabě pokryté: US-18 a TK-06 jen testy osobních údajů v auditu (R3), US-07 jen souhrn na potvrzení, US-17 tři testy. Smoke test `smoke/home-shows-active-service.spec.ts` do jádra nedávám (patří do `@smoke`).

## 4. Hraniční testy, které jsem vynechal

1. `tk-04/simultaneous-same-time.spec.ts :: two clients sending the same time at once ...` (TC-04-67): pokrývá ho test s dvaceti souběžnými požadavky (TC-04-69).
2. Zbytek Origin matic (`tk02-origin-admin-matrix` skupiny removals, days, blocks, services, null/missing u dalších skupin, celá `tk02-origin-writing-matrix`, 40 řádků): předpoklad, že kontrola Origin je společná pro všechny trasy; neověřeno v kódu. Když je po trasách, chybí cizí Origin u blokací a služeb.
3. `tk-03/address-limit-at-once.spec.ts :: fifteen valid simultaneous submissions ...` (TC-03-71): souběh nad limitem adresy, drahý; limit adresy hlídá TC-03-68.
4. `us-03/clock-change-cutoff.spec.ts` 17:59 v den přechodu (TC-03-11, TC-03-13): ponechány jen odmítnutí v 18:00; mutant, který posune uzávěrku o hodinu dřív jen v den přechodu, projde.
5. `tk-05/clock-change-and-season-crossing.spec.ts` rezervace v den přechodu (TC-05-64, TC-05-65): pokrývají je testy ukládání v létě, v zimě a přes sezónu.
6. Testy selhání zápisu auditu (TC-05-32, TC-10-13, TC-12-19, TC-11-09, TC-17-69 aj.): potřebují vložení chyby do DB; mutant, který rozbije transakci, jádro nechytí.
7. `us-11` hromadné zrušení a smazání přes den přechodu (TC-11-06, TC-11-33, TC-11-34): R2, ale už drahé; pražský den hlídají jiné testy.
8. `us-12/us12-warn-clock-change.spec.ts :: a time that exists twice ...` (TC-12-58): zimní dvojí hodina u ručního zápisu, nechán jen letní případ.
9. `us-06/started-bookings.spec.ts` (TC-06-06, TC-06-07): běžící a skončená rezervace se do limitu nepočítá; hrana limitu, ne obejití.
10. `us-10/us10-confirm-confirm-twice.spec.ts` a `us-16/confirm-repeated.spec.ts :: two simultaneous confirmations ...` (TC-10-04, TC-16-08): souběh potvrzení pokrývá TC-10-18.
