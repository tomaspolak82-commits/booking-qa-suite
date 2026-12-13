// Concrete database effects required by the matrix, compared with the submitted values, not the response.
import type pg from 'pg';
import type { Copy, Reply } from './tk02-http';
import type { PermEnv } from './tk02-perm-env';
import type { Op } from './tk02-perm-op';

export async function effectProblems(env: PermEnv, db: pg.Pool, op: Op, copy: Copy, reply: Reply): Promise<string[]> {
  if (!op.outcome.changes) return [];
  const action = op.name.split(' (')[0];
  const problems: string[] = [];
  const requireField = (name: string): string | undefined => {
    const value = copy.fieldValue(name);
    if (value === undefined) {
      problems.push(`chybí pole ${name}`);
      return undefined;
    }
    return value;
  };
  const optionalField = (name: string): string => copy.fieldValue(name) ?? '';
  const equal = (actual: unknown, expected: unknown, name: string): void => {
    if (actual !== expected) problems.push(`control ${name} differs from the submitted value`);
  };
  const rowOf = (text: string): Record<string, unknown> => text === 'none' ? {} : JSON.parse(text);
  const matches = (row: Record<string, unknown>, fields: Record<string, string>, numeric: string[] = []): void => {
    for (const [column, input] of Object.entries(fields)) {
      const value = requireField(input);
      if (value === undefined) continue;
      equal(row[column], numeric.includes(column) ? Number(value) : value, column);
    }
  };
  if (action === 'saveServiceAction') {
    // serviceId is omitted when creating a new service ("Přidat službu"), so it falls back to looking up by name.
    const serviceId = optionalField('serviceId');
    const id = serviceId || (() => {
      const name = requireField('name');
      return name === undefined ? undefined : env.tk02.idOfServiceNamed(name);
    })();
    const resolvedId = await id;
    if (resolvedId !== undefined) {
      matches(rowOf(await env.tk02.service(resolvedId)), { name: 'name', description: 'description', duration_minutes: 'durationMinutes', price_czk: 'priceCzk' }, ['duration_minutes', 'price_czk']);
    }
  } else if (action === 'setServiceActiveAction') {
    const serviceId = requireField('serviceId');
    const active = requireField('active');
    if (serviceId !== undefined && active !== undefined) {
      equal(rowOf(await env.tk02.service(serviceId)).active, active === 'true', 'active');
    }
  } else if (action === 'deleteServiceAction') {
    const serviceId = requireField('serviceId');
    if (serviceId !== undefined) equal(await env.tk02.service(serviceId), 'none', 'deleted service');
  } else if (action === 'saveRulesAction') {
    const slotIntervalMinutes = requireField('slotIntervalMinutes');
    if (slotIntervalMinutes !== undefined) {
      equal(rowOf(await env.tk02.rules()).slot_interval_minutes, Number(slotIntervalMinutes), 'slot interval');
    }
  } else if (action === 'saveContactAction') {
    const phone = requireField('phone');
    if (phone !== undefined) {
      equal(String(rowOf(await env.tk02.contact()).phone).replaceAll(' ', ''), phone.replaceAll(' ', ''), 'contact phone');
    }
  } else if (action === 'saveScheduleAction') {
    for (let day = 1; day <= 7; day += 1) {
      const row = await env.tk02.weekdayRow(day);
      for (const [column, input] of [['opensAt', `opensAt-${day}`], ['closesAt', `closesAt-${day}`]] as const) {
        const sent = copy.fieldValue(input);
        if (sent) equal(row[column], sent, `weekday ${day} ${column}`);
      }
    }
  } else if (['confirmAction', 'confirmFromDetailAction', 'cancelBookingAction', 'updateBookingAction', 'assignClientAction'].includes(action)) {
    const bookingId = requireField('bookingId');
    if (bookingId === undefined) return problems;
    const row = rowOf(await env.tk02.booking(bookingId));
    if (action.startsWith('confirm')) {
      equal(row.status, 'confirmed', 'booking status');
      if (typeof row.client_id !== 'string') problems.push('confirmation has no client');
    } else if (action === 'cancelBookingAction') {
      equal(row.status, 'cancelled', 'booking status');
      const cancelledBy = requireField('cancelledBy');
      if (cancelledBy !== undefined) equal(row.cancelled_by, cancelledBy, 'cancelling actor');
    } else if (action === 'assignClientAction') {
      const client = requireField('client');
      if (client !== undefined) equal(row.client_id, client, 'assigned client');
    } else {
      matches(row, { customer_name: 'name', customer_phone: 'phone', service_id: 'serviceId', location: 'location' });
      const date = requireField('date');
      const time = requireField('time');
      if (date !== undefined && time !== undefined) {
        const result = await db.query("select to_char(starts_at at time zone 'Europe/Prague', 'YYYY-MM-DD HH24:MI') as start from bookings where id = $1", [bookingId]);
        equal(result.rows[0]?.start, `${date} ${time}`, 'edited term');
      }
    }
  } else if (action === 'deleteBookingAction') {
    const bookingId = requireField('bookingId');
    if (bookingId !== undefined) equal(await env.tk02.booking(bookingId), 'none', 'deleted booking');
  } else if (action === 'createManualBookingAction') {
    const name = requireField('name');
    if (name === undefined) return problems;
    const bookings = await env.tk02.bookingsNamed(name);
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
    const date = requireField('date');
    // Whole-day blocks do not send from/to fields; only partial-day blocks require them.
    const from = isWholeDay ? optionalField('from') : requireField('from');
    const to = isWholeDay ? optionalField('to') : requireField('to');
    if (date === undefined) return problems;
    if (!isWholeDay && (!from || !to)) {
      if (from === '' || to === '') problems.push('addBlockAction missing from/to field');
      return problems;
    }
    const result = isWholeDay
      ? await db.query(
          "select count(*)::int as n from blocks where starts_at = $1::date::timestamp at time zone 'Europe/Prague' and ends_at = ($1::date + 1)::timestamp at time zone 'Europe/Prague'",
          [date],
        )
      : await db.query(
          "select count(*)::int as n from blocks where starts_at = ($1::date + $2::time) at time zone 'Europe/Prague' and ends_at = ($1::date + $3::time) at time zone 'Europe/Prague'",
          [date, from, to],
        );
    equal(result.rows[0].n, 1, 'new block count');
  } else if (action === 'removeBlockAction') {
    const blockId = requireField('blockId');
    if (blockId !== undefined) equal(await env.tk02.block(blockId), 'none', 'removed block');
  } else if (action === 'updateClientAction') {
    const clientId = requireField('clientId');
    if (clientId !== undefined) matches(rowOf(await env.tk02.card(clientId)), { name: 'name', phone: 'phone', address: 'address' });
  } else if (action === 'deleteClientAction') {
    const clientId = requireField('clientId');
    if (clientId !== undefined) {
      equal(await env.tk02.card(clientId), 'none', 'deleted card');
      equal(await env.tk02.notesOf(clientId), '[]', 'deleted card notes');
    }
  } else if (action === 'addNoteAction') {
    const clientId = requireField('clientId');
    const text = requireField('text');
    if (clientId !== undefined && text !== undefined) {
      const notes = JSON.parse(await env.tk02.notesOf(clientId)) as Record<string, unknown>[];
      equal(notes.filter(note => note.text === text).length, 1, 'new note');
    }
  } else if (action === 'updateNoteAction') {
    const noteId = requireField('noteId');
    const text = requireField('text');
    if (noteId !== undefined && text !== undefined) equal(rowOf(await env.tk02.note(noteId)).text, text, 'updated note');
  } else if (action === 'deleteNoteAction') {
    const noteId = requireField('noteId');
    if (noteId !== undefined) equal(await env.tk02.note(noteId), 'none', 'deleted note');
  } else if (action === 'cancelRangeAction' || action === 'deleteRangeAction') {
    const from = requireField('from');
    // 'to' is optional when cancelling or deleting a single day; it falls back to 'from'.
    const to = optionalField('to') || from;
    if (from === undefined || to === undefined) return problems;
    const result = await db.query("select status from bookings where starts_at >= $1::date::timestamp at time zone 'Europe/Prague' and starts_at < ($2::date + 1)::timestamp at time zone 'Europe/Prague'", [from, to]);
    if (action === 'cancelRangeAction') {
      equal(result.rows.length, 2, 'cancelled day booking count');
      if (result.rows.some(row => row.status !== 'cancelled')) problems.push('day has a booking that was not cancelled');
    } else equal(result.rows.length, 0, 'deleted day booking count');
  } else problems.push(`no concrete effect assertion for ${action}`);
  return problems;
}
