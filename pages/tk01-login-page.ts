// The login form of the owner as the batch TK-01 uses it: the message about too many attempts, the check that the administration is
// not shown, and the first step of every test that sends copies of a login from outside the browser: one login with a wrong
// password in the browser, whose request is kept (docs/test-cases/TK-01-ochrana-prihlaseni.md, "Přihlášení bez prohlížeče").
// The form itself, the fields and the message about a wrong password are in pages/owner-login-page.ts.
import type { APIRequestContext, Locator, Page, Request } from '@playwright/test';
import { LOCKED_TEXT } from '../data/tk01';
import type { LoginAttempts } from '../support/tk01-attempts';
import { LoginCopies } from '../support/tk01-login';
import { randomPassword } from '../support/owner';
import { CapturedSubmission } from '../support/replay';
import { isSubmission } from './booking-submission';
import { OwnerAdminPage } from './owner-admin-page';
import { OwnerLoginPage } from './owner-login-page';

export class LoginLimitPage {
  readonly login: OwnerLoginPage;
  private readonly admin: OwnerAdminPage;

  constructor(private readonly page: Page) {
    this.login = new OwnerLoginPage(page);
    this.admin = new OwnerAdminPage(page);
  }

  // Row 2 of the locator order: the message of the form has the role alert. Next.js adds an empty live region with the role alert
  // of its own, so the text picks the message of the form; "visible" because a page the owner came from can stay in the DOM, hidden.
  get lockedAlert(): Locator {
    return this.page.getByRole('alert').filter({ hasText: LOCKED_TEXT }).filter({ visible: true });
  }

  // The form is shown and nothing of the administration is (no navigation "Správa", no button "Odhlásit", no days of the overview).
  async expectFormWithoutAdministration(): Promise<void> {
    await this.login.expectFormShown();
    await this.admin.expectAbsent();
  }

  // One login with a wrong password in the browser; returns the request the browser sent and the body of the answer.
  async captureWrongPassword(password: string): Promise<{ request: Request; body: string }> {
    await this.login.open();
    await this.login.expectFormShown();
    await this.login.passwordField.fill(password);
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.login.loginButton.click()]);
    return { request: response.request(), body: await response.text() };
  }
}

// Step 0 of the tests with copies: nobody else has failed attempts in the window (BLOKOVÁNO otherwise), the browser sends one
// login with a wrong password from the address of the test, the request is kept and its attempt (the only row of that address) is
// deleted again. Returns the sender of copies.
export async function captureLoginCopies(
  env: { page: Page; request: APIRequestContext; attempts: LoginAttempts },
  captureAddress: string,
): Promise<LoginCopies> {
  await env.attempts.begin();
  const { request, body } = await new LoginLimitPage(env.page).captureWrongPassword(randomPassword());
  if (!body.includes('LOGIN_FAILED')) throw new Error(`BLOKOVÁNO: tvar odpovědi serverové akce, v odpovědi na špatné heslo není LOGIN_FAILED: ${body.slice(0, 200)}`);
  const captured = await CapturedSubmission.of(request, captureAddress);
  await env.attempts.removeCaptureRow(captureAddress);
  return new LoginCopies(env.request, captured);
}
