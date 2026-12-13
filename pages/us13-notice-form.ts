// The owner's page of blocks for the batch US-13 "upozornění na dotčené rezervace": everything of the form and its answers is in
// pages/us13-block-form.ts (BlockForm, which another batch owns); this adds only what this batch needs on the same page, so no locator is
// written twice. The fields are changed on the page that already shows the warning, without opening it again (TC-13-29).
import { BlockForm } from './us13-block-form';

export class NoticeForm extends BlockForm {
  // Changes only "Do" in the form that shows the warning; the next click sends the changed value together with the old fingerprint.
  async changeTo(time: string): Promise<void> {
    await this.toField.fill(time);
  }

  // Changes only "Od" in the form that shows the warning.
  async changeFrom(time: string): Promise<void> {
    await this.fromField.fill(time);
  }
}
