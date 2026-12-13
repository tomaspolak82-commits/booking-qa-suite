// Reading of the sent booking form for batch TK-03. It lives here and not in the shared page objects, which other batches import.
import type { Page } from '@playwright/test';
import { SubmissionTraffic, SubmittedForm } from './booking-submission';

// Starts waiting for the request of the submission and returns what it will carry once it is sent. Call it before the click
// and do not await it until the request is expected (the check against robots may hold it back); no click is made here.
export async function waitForSubmittedForm(page: Page): Promise<SubmittedForm> {
  const request = await new SubmissionTraffic(page).waitForSubmissionRequest();
  return new SubmittedForm(request.postData() ?? '');
}

// The solution of the widget (field "altcha") the browser sent; a missing or empty one is reported, not replaced.
export function altchaSolutionOf(form: SubmittedForm): string {
  const value = form.fieldValue('altcha');
  if (value === undefined || value === '') throw new Error('BLOKOVÁNO: the request of the send carries no solution of ALTCHA, its row cannot be cleaned up');
  return value;
}
