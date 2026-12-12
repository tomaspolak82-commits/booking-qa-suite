// The owner's administration as the login opens it: the navigation "Správa", the overview of days and the button "Odhlásit".
// What proves that the administration is shown is only what the server renders after it has checked the login: the heading
// "Správa rezervací" stands on the page even without a login and proves nothing (docs/test-cases/US-08-prihlaseni-majitelky.md,
// "Co je správa viditelná").
import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/fixtures';
import { ActionAnswer } from './action-answer';
import { isSubmission } from './booking-submission';

export class OwnerAdminPage {
  constructor(private readonly page: Page) {}

  async open(path = '/sprava'): Promise<void> {
    await this.page.goto(path);
  }

  // Row 2 of the locator order: a navigation landmark with its name (texts.admin.nav.label). The overview has its own landmark
  // "Přehled", so the name is matched exactly.
  // Every locator here means "the visible one": with Cache Components a page the owner came from stays in the DOM, hidden
  // (React Activity, display: none), so a plain count of 0 would not mean "not on the page" (see owner-login-page.ts).
  get navigation(): Locator {
    return this.page.getByRole('navigation', { name: 'Správa', exact: true }).filter({ visible: true });
  }

  get logoutButton(): Locator {
    return this.page.getByRole('button', { name: 'Odhlásit', exact: true }).filter({ visible: true });
  }

  // Row 1: the app's own test id of one day of the overview.
  get overviewDays(): Locator {
    return this.page.getByTestId('overview-day').filter({ visible: true });
  }

  // The link that switches the overview to one day exists only in the week view, and the link to the week only in the day view.
  get dayViewLink(): Locator {
    return this.page.getByRole('link', { name: 'Den', exact: true }).filter({ visible: true });
  }

  get weekViewLink(): Locator {
    return this.page.getByRole('link', { name: 'Týden', exact: true }).filter({ visible: true });
  }

  // The first page of the administration: navigation, button "Odhlásit" and the days of the overview.
  async expectOverviewShown(): Promise<void> {
    await expect(this.navigation).toBeVisible();
    await expect(this.logoutButton).toBeVisible();
    await expect(this.overviewDays).not.toHaveCount(0);
  }

  // Other pages of the administration (blocks, clients) have the navigation but neither the button nor the overview.
  async expectNavigationShown(): Promise<void> {
    await expect(this.navigation).toBeVisible();
  }

  // Nothing of the administration is on the page. Call it after something was waited for (the form of the login), so the
  // zero counts are not just a page that has not drawn yet.
  async expectAbsent(): Promise<void> {
    await expect(this.navigation).toHaveCount(0);
    await expect(this.logoutButton).toHaveCount(0);
    await expect(this.overviewDays).toHaveCount(0);
  }

  // Nothing of the administration is in the document at all, hidden or not (also includeHidden: getByRole skips hidden elements by
  // default). For a page just loaded from the server (goto, reload) without a login: an administration rendered to a visitor and
  // only hidden by CSS must not pass. After a client-side navigation use expectAbsent (hidden copies of the page left stay in DOM).
  async expectAbsentInDocument(): Promise<void> {
    await expect(this.page.getByRole('navigation', { name: 'Správa', exact: true, includeHidden: true })).toHaveCount(0);
    await expect(this.page.getByRole('button', { name: 'Odhlásit', exact: true, includeHidden: true })).toHaveCount(0);
    await expect(this.page.getByTestId('overview-day')).toHaveCount(0);
  }

  async switchToDayView(): Promise<void> {
    await this.dayViewLink.click();
  }

  async switchToWeekView(): Promise<void> {
    await this.weekViewLink.click();
  }

  // The day view is drawn: the address names it and the link to the week replaced the link to the day.
  async expectDayViewDrawn(): Promise<void> {
    await expect(this.page).toHaveURL(/pohled=den/);
    await expect(this.weekViewLink).toBeVisible();
  }

  async expectWeekViewDrawn(): Promise<void> {
    await expect(this.page).toHaveURL(/pohled=tyden/);
    await expect(this.dayViewLink).toBeVisible();
  }

  // Reloads the page and returns the Cookie header the browser sent with the document request ('' when it sent none).
  async reloadReadingCookieHeader(): Promise<string> {
    const [request] = await Promise.all([this.page.waitForRequest((sent) => sent.isNavigationRequest()), this.page.reload()]);
    return (await request.allHeaders()).cookie ?? '';
  }

  // Opens the address and returns the Cookie header the browser sent with the document request ('' when it sent none).
  async openReadingCookieHeader(path: string): Promise<string> {
    const [request] = await Promise.all([
      this.page.waitForRequest((sent) => sent.isNavigationRequest() && new URL(sent.url()).pathname === path),
      this.page.goto(path),
    ]);
    return (await request.allHeaders()).cookie ?? '';
  }

  // Clicks "Odhlásit" and returns the answer of the logout action (the click and the waiting start together).
  async signOut(): Promise<ActionAnswer> {
    const [response] = await Promise.all([this.page.waitForResponse((answered) => isSubmission(answered.request())), this.logoutButton.click()]);
    return ActionAnswer.of(response);
  }
}
