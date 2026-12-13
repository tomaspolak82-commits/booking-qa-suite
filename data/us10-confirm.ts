// Values of the batch US-10 (confirming and cancelling a booking by the owner). Texts are from app_src/src/texts/cs.ts
// (texts.admin.detail, texts.status, texts.adminErrors); the specification does not fix the wording, so the label is `kód`.
// Error codes are from app_src/src/modules/bookings/api.ts (label: kód, the acceptance criteria say only "nejde" or "odmítne se").
// Values only: expected results come from the test cases.

export type Operation = 'confirm' | 'cancel' | 'edit' | 'delete';
// The reason of a cancellation: "Na přání klienta" (client) or "Ruším já" (owner).
export type Reason = 'client' | 'owner';

export const us10Texts = {
  status: { pending: 'čeká na potvrzení', confirmed: 'potvrzená', cancelled: 'zrušená' },
  cancelledBy: { client: 'zrušeno na přání klienta', owner: 'zrušila majitelka' },
  reasons: { client: 'Na přání klienta', owner: 'Ruším já' },
  cancelledNote: 'Zrušenou rezervaci nejde potvrdit ani upravit. Na stejný čas jde zapsat novou.',
  unexpected: 'Něco se pokazilo. Zkuste to prosím znovu.',
  notePrevious: 'QA poznamka puvodni',
  noteNew: 'QA poznamka nova',
  pendingBar: 'Čeká na potvrzení',
} as const;

// The labels of the place in the client's offer (pages/booking-offer.ts, PlaceLabel).
export const OFFER_STUDIO = 'U nás';
export const OFFER_HOME = 'U vás doma (přijedeme za vámi)';

// An address of 5 to 200 characters for a booking at the client's home.
export const HOME_ADDRESS = 'Dlouhá 12, Praha';

export const codes = {
  notPending: 'NOT_PENDING',
  stale: 'STALE',
  alreadyCancelled: 'ALREADY_CANCELLED',
  bookingNotFound: 'BOOKING_NOT_FOUND',
  cancelReasonMissing: 'CANCEL_REASON_MISSING',
  unexpected: 'UNEXPECTED',
} as const;

// What the owner's detail answers in the page (read from the answer of the action).
export const SUCCESS = { confirm: 'saved', cancel: 'saved', edit: 'saved', delete: 'redirect /sprava' } as const;

// The answer of a refused operation by the operation that succeeded before it (docs/test-cases/US-10-potvrzeni-a-zruseni.md,
// TC-10-18, part "Pro automatizaci"; code api.ts:316-321, 639-665, 711-724, 744-761). All forms carry version 1.
export const REFUSED_AFTER: Record<Operation, Record<Operation, string>> = {
  confirm: { confirm: SUCCESS.confirm, cancel: 'error STALE', edit: 'error STALE', delete: 'error STALE' },
  cancel: { confirm: 'error NOT_PENDING', cancel: SUCCESS.cancel, edit: 'error ALREADY_CANCELLED', delete: 'error STALE' },
  edit: { confirm: 'error STALE', cancel: 'error STALE', edit: SUCCESS.edit, delete: 'error STALE' },
  delete: {
    confirm: 'error BOOKING_NOT_FOUND',
    cancel: 'error BOOKING_NOT_FOUND',
    edit: 'error BOOKING_NOT_FOUND',
    delete: SUCCESS.delete,
  },
};

// The action each operation writes into the audit log.
export const AUDIT_ACTION: Record<Operation, string> = {
  confirm: 'booking.confirmed',
  cancel: 'booking.cancelled',
  edit: 'booking.updated',
  delete: 'booking.deleted',
};
