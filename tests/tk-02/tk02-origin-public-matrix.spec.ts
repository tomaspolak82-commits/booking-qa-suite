// TK-02/AK18–20: public booking and login have no owner cookie; logout has its own valid session.
// Test cases: TK-02-ochrana-formularu, TC-02-92, 94, 98, 99. confirmAction is in the administration matrix.
import { randomUUID } from 'node:crypto';
import { FormsClientBooking, FormsLogin } from '../../pages/tk02-forms-client';
import { FormsCapture } from '../../pages/tk02-forms-capture';
import { solvedAltcha } from '../../support/altcha';
import { clientAddressOf } from '../../support/audit';
import { randomPassword } from '../../support/owner';
import { uniquePhone } from '../../support/phones';
import { uniqueName } from '../../support/services';
import { expect, test } from '../../support/tk02-origin-fixtures';
import { PermEnv } from '../../support/tk02-perm-env';
import { judgeControl, Probe, refusal } from '../../support/tk02-forms-judge';
import { cookieHeaderOf } from '../../support/tk02-http';
import { securityState, withOrigin } from '../../support/tk02-origin-matrix';

const cases = [
  { tc: '@TC-02-92', ak: '@TK-02/AK18', mode: 'null' },
  { tc: '@TC-02-94', ak: '@TK-02/AK19', mode: 'missing' },
  { tc: '@TC-02-98', ak: '@TK-02/AK20', mode: 'own' },
  { tc: '@TC-02-99', ak: '@TK-02/AK14', mode: 'foreign' },
] as const;

for (const scenario of cases) {
  test(`public booking Origin ${scenario.mode}`, {
    tag: ['@TK-02', scenario.tc, scenario.ak, '@Z-3/AK1', ...(scenario.mode === 'foreign' ? ['@core'] : [])],
  }, async ({ page, db, request, playwright, records, tk02, testSettings, originRows, extraHTTPHeaders }, testInfo) => {
    // Arrange: independent sample and target names, a free time after the sample, a fresh proof and form code.
    const address = clientAddressOf(extraHTTPHeaders);
    const [day] = await records.days(1);
    await testSettings.useRules();
    await testSettings.requireOpeningHours(day, '09:00', '17:00');
    const service = await records.service({ durationMinutes: 30 });
    const samplePerson = { name: uniqueName('QA Origin sample'), phone: uniquePhone() };
    const target = { name: uniqueName('QA Origin target'), phone: uniquePhone() };
    records.trackBookingName(samplePerson.name);
    records.trackBookingName(target.name);
    const form = new FormsClientBooking(page, address);
    const times = await form.showOffer(service.name, day);
    expect(times.length, 'two separated free times').toBeGreaterThan(3);
    const sample = await form.send(times[0], samplePerson);
    expect(sample.answerText).toContain('"status":"saved"');
    const altcha = await solvedAltcha(request);
    originRows.trackChallengeOf(altcha);
    const copy = sample.copy.withFields({ ...target, time: times[3], formToken: randomUUID(), altcha }).withCookieHeader(null);
    const read = async () => JSON.stringify({ bookings: await tk02.bookingsNamed(target.name), security: await securityState(db, address) });
    const probe = new Probe(playwright, tk02);
    // Act/assert: refusal cannot consume the proof or change sessions, attempts, submissions, cards or audit.
    if (scenario.mode !== 'own') {
      const sent = await probe.send(withOrigin(copy, scenario.mode), read);
      const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: scenario.mode !== 'missing' });
      expect(verdict.problems).toEqual([]);
      await testInfo.attach('refused-by', { body: JSON.stringify({ action: 'createBookingAction', layer: verdict.layer, http: sent.reply.status, body: sent.reply.text }), contentType: 'application/json' });
    }
    const before = await tk02.auditCount('booking.created');
    const reply = await withOrigin(copy, 'own').send(playwright);
    expect(judgeControl(reply, { kind: 'saved' })).toEqual([]);
    const saved = await tk02.bookingsNamed(target.name);
    expect(saved).toHaveLength(1);
    expect(saved[0].status).toBe('pending');
    expect(await tk02.auditCount('booking.created')).toBe(before + 1);
  });

  test(`public login Origin ${scenario.mode}`, {
    tag: ['@TK-02', scenario.tc, scenario.mode === 'foreign' ? '@TK-02/AK15' : scenario.ak, '@Z-3/AK1', ...(scenario.mode === 'foreign' ? ['@core'] : [])],
  }, async ({ page, db, playwright, records, tk02, ownerPassword, extraHTTPHeaders }, testInfo) => {
    // Arrange: capture the real login form once; the working copy carries the fixture password and no cookie.
    const address = clientAddressOf(extraHTTPHeaders);
    const login = new FormsLogin(page, address);
    await login.open();
    const sample = await login.sendWrongPassword(randomPassword());
    const copy = sample.withFields({ password: ownerPassword }).withCookieHeader(null);
    const sessions = await records.sessionSet();
    const audit = await tk02.auditCount();
    // Act/assert: identical public payload before and after the rejected Origin.
    if (scenario.mode !== 'own') {
      const sent = await new Probe(playwright, tk02).send(withOrigin(copy, scenario.mode), () => securityState(db, address));
      const verdict = refusal(sent, { shape: 'with state', frameworkAllowed: scenario.mode !== 'missing' });
      expect(verdict.problems).toEqual([]);
      await testInfo.attach('refused-by', { body: JSON.stringify({ action: 'loginAction', layer: verdict.layer, http: sent.reply.status, body: sent.reply.text }), contentType: 'application/json' });
    }
    const reply = await withOrigin(copy, 'own').send(playwright);
    expect(judgeControl(reply, { kind: 'redirect', to: '/sprava' })).toEqual([]);
    expect(reply.setsSessionCookie()).toBe(true);
    expect(await records.sessionSet()).toHaveLength(sessions.length + 1);
    expect(await tk02.attempts(address)).toEqual([false, true]);
    expect(await tk02.auditCount()).toBe(audit);
  });

  test(`logout Origin ${scenario.mode}`, {
    tag: ['@TK-02', scenario.tc, scenario.mode === 'foreign' ? '@TK-02/AK16' : scenario.ak, '@Z-3/AK1', ...(scenario.mode === 'foreign' ? ['@core'] : [])],
  }, async ({ page, db, playwright, baseURL, records, tk02, testSettings, testContact, extraHTTPHeaders }, testInfo) => {
    // Arrange: capture a genuine logout, then aim it at a different valid session owned by this test.
    const env = await PermEnv.start({ page, playwright, baseURL, records, tk02, testSettings, testContact }, extraHTTPHeaders, 0);
    await env.signIn();
    const captured = await new FormsCapture(page.context(), env.address).logoutSent(page);
    const target = await records.validSession();
    const copy = captured.withCookieHeader(cookieHeaderOf(target.cookie));
    const audit = await tk02.auditCount();
    // Act/assert: refusal leaves the whole session set unchanged, including the target expiry.
    if (scenario.mode !== 'own') {
      const sent = await new Probe(playwright, tk02).send(withOrigin(copy, scenario.mode), () => securityState(db, env.address));
      const verdict = refusal(sent, { shape: 'stateless', frameworkAllowed: scenario.mode !== 'missing' });
      expect(verdict.problems).toEqual([]);
      await testInfo.attach('refused-by', { body: JSON.stringify({ action: 'logoutAction', layer: verdict.layer, http: sent.reply.status, body: sent.reply.text }), contentType: 'application/json' });
    }
    const reply = await withOrigin(copy, 'own').send(playwright);
    expect(judgeControl(reply, { kind: 'redirect', to: '/sprava' })).toEqual([]);
    expect(reply.clearsSessionCookie()).toBe(true);
    expect(await records.sessionExists(target.hash)).toBe(false);
    expect(await tk02.auditCount()).toBe(audit);
  });
}
