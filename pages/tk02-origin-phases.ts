// Browser captures of the four warning paths used only by TK-02 form protection.
import type { Locator, Page } from '@playwright/test';
import { Copy, Reply } from '../support/tk02-http';
import { isSubmission, SubmissionTraffic } from './booking-submission';
import { OwnerSettingsPage } from './owner-settings-page';
import { Us12EditForm } from './us12-edit-form';
import { Us12ManualForm, type ManualValues } from './us12-manual-form';
import { BlockForm } from './us13-block-form';

export class OriginPhases {
  constructor(private readonly page: Page, private readonly address: string) {}

  private async send(button: Locator): Promise<{ copy: Copy; reply: Reply }> {
    const [request, response] = await Promise.all([
      this.page.waitForRequest(isSubmission),
      this.page.waitForResponse(response => isSubmission(response.request())),
      button.click(),
    ]);
    return { copy: await Copy.of(request, this.address), reply: new Reply(response.status(), (await response.body()).toString('utf8'), await response.headersArray()) };
  }

  private async capture(button: Locator): Promise<Copy> {
    const cancelled = await new SubmissionTraffic(this.page).abortSubmissions();
    await button.click();
    return Copy.of(await cancelled.request, this.address);
  }

  async schedule(weekday: number): Promise<{ copies: Copy[]; replies: Reply[] }> {
    const form = new OwnerSettingsPage(this.page);
    await form.open();
    await form.fillDay(weekday, { to: '12:00' });
    const first = await this.send(form.scheduleSaveButton);
    return { copies: [first.copy, await this.capture(form.saveAnywayButton)], replies: [first.reply] };
  }

  async block(day: string): Promise<{ copies: Copy[]; replies: Reply[] }> {
    const form = new BlockForm(this.page);
    await form.open();
    await form.fillBlock(day, '13:00', '14:00');
    const first = await this.send(form.saveButton);
    return { copies: [first.copy, await this.capture(form.confirmButton)], replies: [first.reply] };
  }

  async edit(id: string): Promise<{ copies: Copy[]; replies: Reply[] }> {
    const form = new Us12EditForm(this.page);
    await form.open(id);
    await form.timeField.fill('13:05');
    const first = await this.send(form.saveButton);
    return { copies: [first.copy, await this.capture(form.saveAnywayButton)], replies: [first.reply] };
  }

  async manual(values: ManualValues): Promise<{ copies: Copy[]; replies: Reply[] }> {
    const form = new Us12ManualForm(this.page);
    await form.open();
    await form.fill(values);
    const first = await this.send(form.saveButton);
    const second = await this.send(form.saveAnywayButton);
    await form.form.getByLabel('Klient', { exact: true }).selectOption('new');
    return { copies: [first.copy, second.copy, await this.capture(form.saveButton)], replies: [first.reply, second.reply] };
  }
}
