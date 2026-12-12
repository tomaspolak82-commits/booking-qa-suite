// Server actions the HTTP tests of TK-02 send without a valid session (TC-02-65 to TC-02-67; matrix "Matice operací
// správy" in docs/test-cases/TK-02-opravneni-spravy.md). Label: kód (app_src/src/app/actions.ts:99 and
// app_src/src/app/sprava/admin-actions.ts). The tests loop over this list.
// The gate's check of TK-02/AK5 (scripts/lib/owner-guard.mjs) compares it with the exports of both action files: a new
// server action that is neither here nor an approved exception (loginAction, logoutAction, createBookingAction) fails
// the gate. Keep it a plain array of string literals: the check reads it from the syntax tree, not by running it.
export const TK02_HTTP_ACTIONS = [
  'confirmAction',
  'saveServiceAction',
  'setServiceActiveAction',
  'deleteServiceAction',
  'saveScheduleAction',
  'saveRulesAction',
  'saveContactAction',
  'confirmFromDetailAction',
  'cancelBookingAction',
  'updateBookingAction',
  'createManualBookingAction',
  'addBlockAction',
  'removeBlockAction',
  'deleteBookingAction',
  'cancelRangeAction',
  'deleteRangeAction',
  'assignClientAction',
  'updateClientAction',
  'addNoteAction',
  'updateNoteAction',
  'deleteNoteAction',
  'deleteClientAction',
] as const;

export type Tk02HttpAction = (typeof TK02_HTTP_ACTIONS)[number];
