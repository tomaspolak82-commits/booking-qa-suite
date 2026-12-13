// Preparation shared by the tests of the batches US-18: a service of the test, an empty open day and the minimal values of an audit row of
// each action (the database accepts only the shapes of app_src/src/modules/audit/db/schema.ts).
import type pg from 'pg';
import type { AuditAction } from '../data/us18';
import { firstOpenDayFromDayAfterTomorrow, type CalendarDay } from './dates';
import { requireEmptyDays } from './empty-days';
import { uniqueName, type PreparedService, type TestServices } from './services';
import { newEntityId } from './us18-audit';

export async function newService(testServices: TestServices): Promise<PreparedService> {
  return testServices.create({ name: uniqueName('QA Audit sluzba'), description: 'Test.', durationMinutes: 60, priceCzk: 700, active: true });
}

// The first open day from the day after tomorrow, checked to be empty (with its neighbours); BLOKOVÁNO otherwise.
export async function emptyOpenDay(db: pg.Pool): Promise<CalendarDay> {
  const day = firstOpenDayFromDayAfterTomorrow();
  await requireEmptyDays(db, [day.iso]);
  return day;
}

// The smallest valid before and after of an action; `name` is the text of the service rows.
export function minimalValues(action: AuditAction, name: string): { before: Record<string, string> | null; after: Record<string, string> | null } {
  if (action.startsWith('booking.')) return { before: null, after: { status: 'pending' } };
  if (action.startsWith('service.')) return { before: null, after: { name } };
  switch (action) {
    case 'schedule.updated':
      return { before: null, after: { closed: 'no' } };
    case 'rules.updated':
      return { before: null, after: { cutoffHour: '18' } };
    case 'contact.updated':
      return { before: null, after: { phone: '777 000 111' } };
    case 'block.created':
    case 'block.removed':
      return { before: null, after: { startsAt: '2026-12-01T09:00:00.000Z' } };
    case 'client.created':
    case 'client.deleted':
      return { before: null, after: { noteCount: '0' } };
    case 'client.updated':
      return { before: null, after: { changed: 'name' } };
    case 'note.created':
      return { before: null, after: { noteId: newEntityId(), noteDate: '2026-12-01' } };
    case 'note.updated':
      return { before: null, after: { noteId: newEntityId(), noteDate: '2026-12-01', changed: 'text' } };
    default:
      return { before: { noteId: newEntityId(), noteDate: '2026-12-01' }, after: null };
  }
}
