// Concrete database effects required by the matrix, compared with the submitted values, not the response.
import type pg from 'pg';
import type { Copy, Reply } from './tk02-http';
import type { PermEnv } from './tk02-perm-env';
import type { Op } from './tk02-perm-op';

export async function effectProblems(env: PermEnv, db: pg.Pool, op: Op, copy: Copy, reply: Reply): Promise<string[]> {
  if (!op.outcome.changes) return [];
  const action = op.name.split(' (')[0];
  const problems: string[] = [];
  const field = (name: string): string => copy.fieldValue(name) ?? '';
  const equal = (actual: unknown, expected: unknown, name: string): void => {
    if (actual !== expected) problems.push(`control ${name} differs from the submitted value`);
  };
  const rowOf = (text: string): Record<string, unknown> => text === 'none' ? {} : JSON.parse(text);
  const matches = (row: Record<string, unknown>, fields: Record<string, string>, numeric: string[] = []): void => {
    for (const [column, input] of Object.entries(fields)) equal(row[column], numeric.includes(column) ? Number(field(input)) : field(input), column);
  };
  if (action === 'saveServiceAction') {
    const id = field('serviceId') || await env.tk02.idOfServiceNamed(field('name'));
    matches(rowOf(await env.tk02.service(id)), { name: 'name', description: 'description', duration_minutes: 'durationMinutes', price_czk: 'priceCzk' }, ['duration_minutes', 'price_czk']);
  } else if (action === 'setServiceActiveAction') {
    equal(rowOf(await env.tk02.service(field('serviceId'))).active, field('active') === 'true', 'active');
  } else if (action === 'deleteServiceAction') {
    equal(await env.tk02.service(field('serviceId')), 'none', 'deleted service');
  } else if (action === 'saveRulesAction') {
    equal(rowOf(await env.tk02.rules()).slot_interval_minutes, Number(field('slotIntervalMinutes')), 'slot interval');
  } else if (action === 'saveContactAction') {
    equal(String(rowOf(await env.tk02.contact()).phone).replaceAll(' ', ''), field('phone').replaceAll(' ', ''), 'contact phone');
  } else if (action === 'saveScheduleAction') {
    for (let day = 1; day <= 7; day += 1) {
      const row = await env.tk02.weekdayRow(day);
      for (const [column, input] of [['opensAt', `opensAt-${day}`], ['closesAt', `closesAt-${day}`]] as const) {
        const sent = copy.fieldValue(input);
        if (sent) equal(row[column], sent, `weekday ${day} ${column}`);
      }
    }
  } else if (['confirmAction', 'confirmFromDetailAction', 'cancelBookingAction', 'updateBookingAction', 'assignClientAction'].includes(action)) {
    const row = rowOf(await env.tk02.booking(field('bookingId')));
    if (action.startsWith('confirm')) {
      equal(row.status, 'confirmed', 'booking status');
      if (typeof row.client_id !== 'string') problems.push('confirmation has no client');
    } else if (action === 'cancelBookingAction') {
      equal(row.status, 'cancelled', 'booking status');
      equal(row.cancelled_by, field('cancelledBy'), 'cancelling actor');
    } else if (action === 'assignClientAction') equal(row.client_id, field('client'), 'assigned client');
    else {
      matches(row, { customer_name: 'name', customer_phone: 'phone', service_id: 'serviceId', location: 'location' });
      const result = await db.query("select to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as start from bookings where id = $1", [field('bookingId')]);
      equal(result.rows[0]?.start, `${field('date')} ${field('time')}`, 'edited term');
    }
  } else if (action === 'deleteBookingAction') equal(await env.tk02.booking(field('bookingId')), 'none', 'deleted booking');
  else if (action === 'createManualBookingAction') {
    const bookings = await env.tk02.bookingsNamed(field('name'));
    equal(bookings.length, 1, 'manual booking count');
    if (bookings.length === 1) {
      const row = rowOf(await env.tk02.booking(bookings[0].id));
      matches(row, { customer_name: 'name', customer_phone: 'phone', service_id: 'serviceId', location: 'location' });
      equal(row.status, 'confirmed', 'manual booking status');
      equal(row.source, 'owner', 'manual source');
      if (typeof row.client_id !== 'string') problems.push('manual booking has no client');
      if (reply.redirectTarget() !== `/sprava/rezervace/${bookings[0].id}`) problems.push('manual redirect does not identify the saved booking');
    }
  } else if (action === 'addBlockAction') {
    const isWholeDay = op.name.includes('whole day');
    const from = field('from');
    const to = field('to');
    if (!isWholeDay && (!from || !to)) {
      problems.push('addBlockAction missing from/to field');
      return problems;
    }
    const result = isWholeDay
      ? await db.query(
          "select count(*)::int as n from blocks where starts_at = $1::date::timestamp at time zone 'Europe/Prague' and ends_at = ($1::date + 1)::timestamp at time zone 'Europe/Prague'",
          [field('date')],
        )
      : await db.query(
          "select count(*)::int as n from blocks where starts_at = ($1::date + $2::time) at time zone 'Europe/Prague' and ends_at = ($1::date + $3::time) at time zone 'Europe/Prague'",
          [field('date'), from, to],
        );
    equal(result.rows[0].n, 1, 'new block count');
  } else if (action === 'removeBlockAction') equal(await env.tk02.block(field('blockId')), 'none', 'removed block');
  else if (action === 'updateClientAction') matches(rowOf(await env.tk02.card(field('clientId'))), { name: 'name', phone: 'phone', address: 'address' });
  else if (action === 'deleteClientAction') {
    equal(await env.tk02.card(field('clientId')), 'none', 'deleted card');
    equal(await env.tk02.notesOf(field('clientId')), '[]', 'deleted card notes');
  } else if (action === 'addNoteAction') {
    const notes = JSON.parse(await env.tk02.notesOf(field('clientId'))) as Record<string, unknown>[];
    equal(notes.filter(note => note.text === field('text')).length, 1, 'new note');
  } else if (action === 'updateNoteAction') equal(rowOf(await env.tk02.note(field('noteId'))).text, field('text'), 'updated note');
  else if (action === 'deleteNoteAction') equal(await env.tk02.note(field('noteId')), 'none', 'deleted note');
  else if (action === 'cancelRangeAction' || action === 'deleteRangeAction') {
    const result = await db.query("select status from bookings where starts_at >= $1::date::timestamp at time zone 'Europe/Prague' and starts_at < ($2::date + 1)::timestamp at time zone 'Europe/Prague'", [field('from'), field('to') || field('from')]);
    if (action === 'cancelRangeAction') {
      equal(result.rows.length, 2, 'cancelled day booking count');
      if (result.rows.some(row => row.status !== 'cancelled')) problems.push('day has a booking that was not cancelled');
    } else equal(result.rows.length, 0, 'deleted day booking count');
  } else problems.push(`no concrete effect assertion for ${action}`);
  return problems;
}
