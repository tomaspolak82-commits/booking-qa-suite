// One form of the management of services on /sprava/sluzby: the form "Nová služba" or the area of one existing service (form with
// the four fields, the buttons "Vypnout"/"Znovu zapnout" and "Smazat"). Locators are narrowed to the given area, because the same
// labels and buttons stand in every area (docs/test-cases/US-14-sprava-sluzeb.md, "Lokátory"). Texts are from data/service-management.ts.
import type { Locator, Page } from '@playwright/test';
import { serviceTexts } from '../data/service-management';
import { expect } from '../support/fixtures';
import { ActionAnswer } from './action-answer';
import { isSubmission, SubmittedForm } from './booking-submission';

export type ServiceValues = { name?: string; description?: string; durationMinutes?: string; priceCzk?: string };

// What one submission gave: the answer of the server to the action and the form as it reached the server.
export type Submission = { answer: ActionAnswer; sent: SubmittedForm };

export class ServiceArea {
  constructor(
    private readonly page: Page,
    readonly scope: Locator,
    private readonly kind: 'new' | 'existing',
  ) {}

  // --- fields (row 2: labelled fields) ---

  get nameField(): Locator {
    return this.scope.getByLabel(serviceTexts.labels.name, { exact: true });
  }

  get descriptionField(): Locator {
    return this.scope.getByLabel(serviceTexts.labels.description, { exact: true });
  }

  get durationField(): Locator {
    return this.scope.getByLabel(serviceTexts.labels.duration, { exact: true });
  }

  get priceField(): Locator {
    return this.scope.getByLabel(serviceTexts.labels.price, { exact: true });
  }

  // --- buttons (row 2: role and name). The buttons of an existing service have the accessible name "<text>: <service name>", and
  // the name changes with a rename, so the text is matched as a start of the name. ---

  get addButton(): Locator {
    return this.scope.getByRole('button', { name: serviceTexts.buttons.add, exact: true });
  }

  get saveButton(): Locator {
    return this.scope.getByRole('button', { name: serviceTexts.buttons.save, exact: true });
  }

  // The name is "<text>: <service name>" and the service name may contain the words of another button, so the name is matched from
  // its start, up to the colon.
  get deactivateButton(): Locator {
    return this.scope.getByRole('button', { name: new RegExp(`^${serviceTexts.buttons.deactivate}:`) });
  }

  get activateButton(): Locator {
    return this.scope.getByRole('button', { name: new RegExp(`^${serviceTexts.buttons.activate}:`) });
  }

  get deleteButton(): Locator {
    return this.scope.getByRole('button', { name: new RegExp(`^${serviceTexts.buttons.remove}:`) });
  }

  private get submitButton(): Locator {
    return this.kind === 'new' ? this.addButton : this.saveButton;
  }

  // --- messages ---

  get savedMessage(): Locator {
    return this.scope.getByRole('status').filter({ hasText: serviceTexts.saved });
  }

  // The error of the form of this area. Next.js has a live region with the role alert of its own outside the area, so the area
  // scope is what picks the message of the form.
  get errorMessage(): Locator {
    return this.scope.getByRole('alert');
  }

  // Row 4: static text without a role.
  get offeredLabel(): Locator {
    return this.scope.getByText(serviceTexts.active, { exact: true });
  }

  get switchedOffLabel(): Locator {
    return this.scope.getByText(serviceTexts.inactive, { exact: true });
  }

  // --- actions ---

  // Writes the given values into the fields (the others stay as they are).
  async fill(values: ServiceValues): Promise<void> {
    if (values.name !== undefined) await this.nameField.fill(values.name);
    if (values.description !== undefined) await this.descriptionField.fill(values.description);
    if (values.durationMinutes !== undefined) await this.durationField.fill(values.durationMinutes);
    if (values.priceCzk !== undefined) await this.priceField.fill(values.priceCzk);
  }

  // The fields name and description have maxlength in the browser; a text longer than that is written after the attribute is taken
  // away from the page of this test (the application is not changed), so the whole text can reach the server.
  async fillWithoutLengthLimit(field: 'name' | 'description', text: string): Promise<void> {
    const target = field === 'name' ? this.nameField : this.descriptionField;
    await target.evaluate((element) => element.removeAttribute('maxlength'));
    await target.fill(text);
  }

  // Turns off the browser's own check (required) of the form of this area, so an empty field reaches the server. Only the page in
  // the browser of the test changes.
  async disableBrowserChecks(): Promise<void> {
    await this.submitButton.evaluate((button) => {
      const form = (button as HTMLButtonElement).form;
      if (!form) throw new Error('the button of the area belongs to no form');
      form.noValidate = true;
    });
  }

  // Clicks "Přidat službu" (the new form) or "Uložit změny" (an existing service) and returns after the server's answer to this
  // submission and after the form is drawn again with it. A message of an earlier submission stays on the page until a new answer
  // comes, so the message is read only after this returns.
  async submit(): Promise<Submission> {
    const result = await this.clickAndAwaitAnswer(this.submitButton);
    // The button is disabled while the action runs; enabled again means the form shows the result (values sent, message).
    await expect(this.submitButton).toBeEnabled();
    return result;
  }

  async deactivate(): Promise<Submission> {
    return this.clickAndAwaitAnswer(this.deactivateButton);
  }

  async activate(): Promise<Submission> {
    return this.clickAndAwaitAnswer(this.activateButton);
  }

  async remove(): Promise<Submission> {
    return this.clickAndAwaitAnswer(this.deleteButton);
  }

  // The request and the response of the server action are awaited together with the click, so neither can be missed and an older
  // answer is never taken for this one.
  private async clickAndAwaitAnswer(button: Locator): Promise<Submission> {
    const [request, response] = await Promise.all([
      this.page.waitForRequest(isSubmission),
      this.page.waitForResponse((answered) => isSubmission(answered.request())),
      button.click(),
    ]);
    return { answer: await ActionAnswer.of(response), sent: new SubmittedForm(request.postData() ?? '') };
  }
}
