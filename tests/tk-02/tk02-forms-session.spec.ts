// TK-02 AK15 to AK17 and AK20 (login, logout, confirmation): z cizího webu se nepřihlásí, neodhlásí a nepotvrdí; s Origin vlastního webu to funguje.
// (zdroj: Z-3/AK1)
// Test cases: docs/test-cases/TK-02-ochrana-formularu.md (TC-02-88, TC-02-89, TC-02-90, TC-02-91, TC-02-97).
import { FOREIGN_ORIGIN } from '../../data/tk02';
import { FormsCapture } from '../../pages/tk02-forms-capture';
import { FormsLogin } from '../../pages/tk02-forms-client';
import { OwnerAdminPage } from '../../pages/owner-admin-page';
import { OwnerBookingDetailPage } from '../../pages/owner-booking-detail-page';
import { OwnerLoginPage } from '../../pages/owner-login-page';
import { clientAddressOf } from '../../support/audit';
import { randomPassword } from '../../support/owner';
import { signInOwner } from '../../support/overview-session';
import { uniquePhone } from '../../support/phones';
import { columnOf, judgeControl, judgeRefusal, Probe, refusal, versionOf } from '../../support/tk02-forms-judge';
import { expect, test } from '../../support/tk02-forms-fixtures';
import { cookieHeaderOf, fetchPage } from '../../support/tk02-http';

// TC-02-88
// TK-02/AK15: Když se přihlášení pošle s hlavičkou Origin cizího webu, pak se odmítne a nevznikne session.
test(
  'a login with the right password sent with a foreign Origin is refused and makes no session',
  { tag: ['@TK-02', '@TK-02/AK15', '@Z-3/AK1', '@TC-02-88'] },
  async ({ page, playwright, extraHTTPHeaders, ownerPassword, records, tdb }, testInfo) => {
    // Arrange: the sessions that exist now are remembered, so the one the control makes is removed afterwards
    const address = clientAddressOf(extraHTTPHeaders);
    await records.rememberSessions();
    const login = new FormsLogin(page, address);
    await login.open();

    // Step 1: the owner sends the login form with a wrong password in the browser; one failed attempt of the address is written
    const sample = await login.sendWrongPassword(randomPassword());
    expect(await tdb.attempts(address), 'attempts of the address after the wrong password').toEqual([false]);

    // Step 2: the set of sessions
    const sessionsBefore = await records.sessionSet();

    // Steps 3 and 4: the copy with the RIGHT password and a foreign Origin; the answer, the sessions and the attempts
    const copy = sample.withFields({ password: ownerPassword });
    const probe = new Probe(playwright, tdb);
    const sent = await probe.send(copy.withOrigin(FOREIGN_ORIGIN), async () => JSON.stringify({ sessions: await records.sessionSet(), attempts: await tdb.attempts(address) }));
    const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: true });
    expect(verdict.problems, 'the login with a foreign Origin').toEqual([]);
    await testInfo.attach('refused-by', { body: String(verdict.layer), contentType: 'text/plain' });
    expect(await records.sessionSet(), 'the set of sessions after the refusal').toEqual(sessionsBefore);
    expect(await tdb.attempts(address), 'attempts after the refusal: the refusal is not an attempt').toEqual([false]);

    // Step 5: without a cookie the administration is still the login form
    await login.open();
    await login.expectFormShown();

    // Step 6 (control): the same copy with the Origin of the site logs in: redirect, a cookie of the session, a new session, a successful attempt
    const reply = await copy.withOrigin(copy.ownOrigin).send(playwright);
    expect(judgeControl(reply, { kind: 'redirect', to: '/sprava' }), 'the same copy with the Origin of the site').toEqual([]);
    expect(reply.setsSessionCookie(), 'the answer sets the cookie of the session').toBe(true);
    expect(await records.sessionSet(), 'the set of sessions after the control').toHaveLength(sessionsBefore.length + 1);
    expect(await tdb.attempts(address), 'attempts after the control').toEqual([false, true]);
  },
);

// TC-02-89
// TK-02/AK15: Když se přihlášení pošle s hlavičkou Origin cizího webu, pak se odmítne a nevznikne session.
test(
  'a login with a wrong password sent with a foreign Origin does not say "wrong password" and does not count towards the limit',
  { tag: ['@TK-02', '@TK-02/AK15', '@Z-3/AK1', '@TC-02-89'] },
  async ({ page, playwright, extraHTTPHeaders, ownerPassword, records, tdb }, testInfo) => {
    // Arrange: at most three attempts of this address are made (the sample, one wrong with the own Origin, one right), under the limit of five
    const address = clientAddressOf(extraHTTPHeaders);
    await records.rememberSessions();
    const login = new FormsLogin(page, address);
    await login.open();

    // Step 1: the sample, one failed attempt
    const sample = await login.sendWrongPassword(randomPassword());
    const sessionsBefore = await records.sessionSet();

    // Step 2: four copies with other wrong passwords and a foreign Origin: not "LOGIN_FAILED", not "LOGIN_LOCKED", a refusal
    const layers: string[] = [];
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const reply = await sample.withFields({ password: randomPassword() }).withOrigin(FOREIGN_ORIGIN).send(playwright);
      const verdict = judgeRefusal(reply, { shape: 'with state', frameworkAllowed: true });
      expect(verdict.problems, `foreign copy ${attempt}`).toEqual([]);
      expect(reply.text, `foreign copy ${attempt} does not say that the password is wrong`).not.toContain('LOGIN_FAILED');
      expect(reply.text, `foreign copy ${attempt} does not say that the address is locked`).not.toContain('LOGIN_LOCKED');
      layers.push(`copy ${attempt}: ${verdict.layer}`);
    }
    await testInfo.attach('refused-by', { body: layers.join('\n'), contentType: 'text/plain' });

    // Step 3: the attempts of the address are still only the one of step 1
    expect(await tdb.attempts(address), 'attempts after the four foreign copies').toEqual([false]);
    expect(await records.sessionSet(), 'the set of sessions after the four foreign copies').toEqual(sessionsBefore);

    // Step 4 (control of one change): the same wrong password with the own Origin is "LOGIN_FAILED" and an attempt
    const wrong = await sample.withFields({ password: randomPassword() }).send(playwright);
    expect(wrong.status, 'the wrong password with the own Origin').toBe(200);
    expect(wrong.codeOfState(), 'the code of the wrong password with the own Origin').toBe('LOGIN_FAILED');
    expect(await tdb.attempts(address), 'attempts after the wrong password with the own Origin').toEqual([false, false]);

    // Step 5: the right password with the own Origin logs in
    const right = await sample.withFields({ password: ownerPassword }).send(playwright);
    expect(judgeControl(right, { kind: 'redirect', to: '/sprava' }), 'the right password with the own Origin').toEqual([]);
    expect(await records.sessionSet(), 'the set of sessions after the right password').toHaveLength(sessionsBefore.length + 1);
    expect(await tdb.attempts(address), 'attempts after the right password').toEqual([false, false, true]);
  },
);

// TC-02-90
// TK-02/AK16: Když se odhlášení pošle s hlavičkou Origin cizího webu, pak se odmítne a stávající session zůstane platná.
test(
  'a logout sent with a foreign Origin does not end the session',
  { tag: ['@TK-02', '@TK-02/AK16', '@Z-3/AK1', '@TC-02-90'] },
  async ({ page, playwright, extraHTTPHeaders, ownerPassword, testOwner, records, tdb }, testInfo) => {
    // Arrange: two valid sessions: S1 (the login in the browser) only gives the captured logout, S2 is the one the copies carry
    const address = clientAddressOf(extraHTTPHeaders);
    const s2 = await records.validSession();
    const login = new OwnerLoginPage(page);
    await login.open();
    const signed = await login.signIn(ownerPassword, testOwner);

    // Step 1: the owner clicks "Odhlásit" in the browser (S1), the request is captured
    const logout = await new FormsCapture(page.context(), address).logoutSent(page);

    // Step 2: S1 is gone, S2 exists
    expect(await records.sessionExists(signed.tokenHash), 'the row of S1 after the logout in the browser').toBe(false);
    expect(await records.sessionExists(s2.hash), 'the row of S2 after the logout of S1').toBe(true);
    const expiresBefore = await records.sessionExpiresAt(s2.hash);

    // Step 3: the copy of the logout with the cookie of S2 and a foreign Origin
    const withS2 = logout.withCookieHeader(cookieHeaderOf(s2.cookie));
    const probe = new Probe(playwright, tdb);
    const sent = await probe.send(withS2.withOrigin(FOREIGN_ORIGIN), async () => `${await records.sessionExists(s2.hash)} ${await records.sessionExpiresAt(s2.hash)}`);
    const verdict = refusal(sent, { shape: 'stateless', frameworkAllowed: true });
    expect(verdict.problems, 'the logout with a foreign Origin').toEqual([]);
    await testInfo.attach('refused-by', { body: String(verdict.layer), contentType: 'text/plain' });

    // Step 4: S2 exists with the same expiry and the administration is still shown with its cookie
    expect(await records.sessionExpiresAt(s2.hash), 'the expiry of S2 after the refusal').toBe(expiresBefore);
    const overview = await fetchPage(playwright, `${logout.ownOrigin}/sprava?pohled=den`, { address, cookie: cookieHeaderOf(s2.cookie) });
    expect(overview.status, 'the administration with the cookie of S2').toBe(200);
    expect(overview.text, 'the button "Odhlásit" is on the page of S2').toContain('Odhlásit');

    // Step 5 (control): the same copy with the Origin of the site ends S2: redirect and a cookie that is taken away
    const reply = await withS2.withOrigin(withS2.ownOrigin).send(playwright);
    expect(judgeControl(reply, { kind: 'redirect', to: '/sprava' }), 'the same copy with the Origin of the site').toEqual([]);
    expect(reply.clearsSessionCookie(), 'the answer takes the cookie away').toBe(true);
    expect(await records.sessionExists(s2.hash), 'the row of S2 after the control').toBe(false);
  },
);

// TC-02-91
// TK-02/AK17: Když se potvrzení rezervace pošle s hlavičkou Origin cizího webu, pak se odmítne a rezervace zůstane čekající.
test(
  'a confirmation sent with a foreign Origin, from the overview and from the detail, leaves the booking pending',
  { tag: ['@TK-02', '@TK-02/AK17', '@Z-3/AK1', '@TC-02-91', '@core'] },
  async ({ page, context, playwright, extraHTTPHeaders, ownerPassword, testOwner, records, tdb }, testInfo) => {
    // Arrange: the samples V1 (overview) and V2 (detail) and the targets C1 (overview) and C2 (detail), all pending
    const [day] = await records.days(1);
    const service = await records.service();
    const v1 = await records.booking({ service, isoDay: day, from: '09:00', to: '10:00', status: 'pending' });
    const v2 = await records.booking({ service, isoDay: day, from: '10:00', to: '11:00', status: 'pending' });
    const c1 = await records.booking({ service, isoDay: day, from: '11:00', to: '12:00', status: 'pending' });
    const c2 = await records.booking({ service, isoDay: day, from: '12:00', to: '13:00', status: 'pending' });
    for (const booking of [v1, v2, c1, c2]) records.trackCardPhone(booking.phone);
    await signInOwner(page, ownerPassword, testOwner);

    // Step 1: C1 and C2 as they are, no card of their names
    const c1Before = await tdb.booking(c1.id);
    const c2Before = await tdb.booking(c2.id);
    expect(columnOf(c1Before, 'status')).toBe('pending');
    expect(columnOf(c2Before, 'status')).toBe('pending');

    // Step 2: the owner confirms V1 in the overview and V2 in the detail in the browser; the requests are captured
    const capture = new FormsCapture(context, clientAddressOf(extraHTTPHeaders));
    const fromOverview = await capture.confirmFromOverview(v1.name);
    const fromDetail = await capture.confirmFromDetail(v2.id, v2.name);

    // Steps 3: the copies aimed at C1 (overview) and C2 (detail, with its version) with a foreign Origin
    const steps = [
      { label: 'the confirmation of C1 from the overview', shape: 'stateless' as const, copy: fromOverview.withFields({ bookingId: c1.id }), booking: c1, before: c1Before },
      { label: 'the confirmation of C2 from the detail', shape: 'with state' as const, copy: fromDetail.withFields({ bookingId: c2.id, version: versionOf(c2Before) }), booking: c2, before: c2Before },
    ];
    const probe = new Probe(playwright, tdb);
    const layers: string[] = [];
    for (const step of steps) {
      const sent = await probe.send(step.copy.withOrigin(FOREIGN_ORIGIN), () => tdb.booking(step.booking.id));
      const verdict = refusal(sent, { shape: step.shape, frameworkAllowed: true });
      expect(verdict.problems, `${step.label} with a foreign Origin`).toEqual([]);
      expect(sent.after, `${step.label}: the booking after the request`).toBe(step.before);
      expect(await tdb.cardCountWithPhone(step.booking.phone), `${step.label}: cards of its phone`).toBe(0);
      expect(await tdb.cardCountWithName(step.booking.name), `${step.label}: cards of its name`).toBe(0);
      layers.push(`${step.label}: ${verdict.layer}`);
    }
    await testInfo.attach('refused-by', { body: layers.join('\n'), contentType: 'text/plain' });

    // Step 4 (control): the same copies with the Origin of the site confirm both
    for (const step of steps) {
      const reply = await step.copy.withOrigin(step.copy.ownOrigin).send(playwright);
      expect(judgeControl(reply, step.shape === 'stateless' ? { kind: 'done' } : { kind: 'saved' }), `${step.label} with the Origin of the site`).toEqual([]);
      expect(columnOf(await tdb.booking(step.booking.id), 'status'), `${step.label}: the booking after the control`).toBe('confirmed');
    }
  },
);

// TC-02-97
// TK-02/AK20: Když se odeslání pošle s hlavičkou Origin vlastního webu a platnými údaji, pak se provede (kontrolní případ, že ochrana nebrání běžnému použití).
test(
  'login, confirmation, saving the contact and logout with the Origin of the site work',
  { tag: ['@TK-02', '@TK-02/AK20', '@Z-3/AK1', '@TC-02-97'] },
  async ({ page, context, playwright, extraHTTPHeaders, ownerPassword, testOwner, records, tdb, globals }) => {
    // Arrange: a pending booking C; the contact is put back after the test (fixture globals)
    void globals;
    const address = clientAddressOf(extraHTTPHeaders);
    const [day] = await records.days(1);
    const service = await records.service();
    const booking = await records.booking({ service, isoDay: day, from: '09:00', to: '10:00', status: 'pending' });
    records.trackCardPhone(booking.phone);

    // Step 1: the owner logs in with the right password; the answer redirects to /sprava, the administration is shown, a session exists
    const login = new OwnerLoginPage(page);
    await login.open();
    const signed = await login.signIn(ownerPassword, testOwner);
    expect(signed.answer.redirectTarget(), 'the answer of the login').toBe('/sprava');
    expect(await records.sessionExists(signed.tokenHash), 'the session after the login').toBe(true);

    // Step 2: the owner confirms C from its detail; "saved", C is confirmed, one row booking.confirmed
    const detail = new OwnerBookingDetailPage(page);
    await detail.open(booking.id);
    const confirmation = await (await detail.startConfirm(booking.name)).answer;
    expect(confirmation.status, 'the answer of the confirmation').toBe(200);
    expect((await confirmation.state())?.status, 'the state of the confirmation').toBe('saved');
    expect(columnOf(await tdb.booking(booking.id), 'status'), 'C after the confirmation').toBe('confirmed');
    expect(await testOwner.auditRowsOf('booking.confirmed', booking.id), 'rows booking.confirmed of C').toBe(1);

    // Step 3: the owner saves the contact unchanged in the browser; a copy with an invented phone and the Origin of the site is saved too
    const phone = uniquePhone();
    const sent = await new FormsCapture(context, address).contactSaveSent(page);
    expect(sent.answerText, 'the answer to the contact saved in the browser').toContain('"status":"saved"');
    const copied = await sent.copy.withFields({ phone }).withOrigin(sent.copy.ownOrigin).send(playwright);
    expect(judgeControl(copied, { kind: 'saved' }), 'the copy of the contact with the Origin of the site').toEqual([]);
    expect(columnOf(await tdb.contact(), 'phone').replaceAll(' ', ''), 'the contact after the copy').toBe(phone.replaceAll(' ', ''));

    // Step 4: the owner logs out; the answer redirects to /sprava, the session is gone and the login form is shown
    const admin = new OwnerAdminPage(page);
    await admin.open();
    const logout = await admin.signOut();
    expect(logout.status, 'the answer of the logout').toBe(200);
    expect(logout.redirectTarget(), 'the redirect of the logout').toBe('/sprava');
    await login.expectFormShown();
    expect(await records.sessionExists(signed.tokenHash), 'the session after the logout').toBe(false);
  },
);
