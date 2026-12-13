// Groups of the operations of the administration (docs/test-cases/TK-02-opravneni-spravy.md, "Matice operací správy": 22 actions, the multi-step
// ones in each phase). A test has 30 seconds, so the operations are split into groups that each fit into one test; together the groups hold every
// operation of the matrix once. The days a group needs are counted here (tk02-perm-env.ts, takeDay and the places of bookings).
import { addBlock, cancelRange, deleteRange, removeBlock } from './tk02-perm-ops-days';
import { assignClient, cancelBooking, confirmFromBar, confirmFromDetail, deleteBooking, manualBooking, updateBooking } from './tk02-perm-ops-bookings';
import { addNote, changeNote, deleteClient, updateClient } from './tk02-perm-ops-clients';
import { addService, deleteService, editService, saveContact, saveRules, saveSchedule, setServiceActive } from './tk02-perm-ops-settings';
import { type Op, takeRoles } from './tk02-perm-op';
import type { PermEnv } from './tk02-perm-env';

export type GroupName = 'bookings' | 'removals' | 'days' | 'blocks' | 'services' | 'settings' | 'clients';

// How many own days a group asks for: three roles per operation on days, four places of bookings to a day.
export const DAYS_OF_GROUP: Record<GroupName, number> = { bookings: 3, removals: 3, days: 6, blocks: 9, services: 0, settings: 3, clients: 0 };

export async function buildGroup(env: PermEnv, group: GroupName): Promise<Op[]> {
  switch (group) {
    case 'bookings':
      return [await confirmFromBar(env), await confirmFromDetail(env), await cancelBooking(env), await updateBooking(env)];
    case 'removals': {
      const [deleteFirst, deleteSecond] = await deleteBooking(env);
      return [deleteFirst, deleteSecond, await assignClient(env)];
    }
    case 'days': {
      const [cancelFirst, cancelSecond] = await cancelRange(env);
      const [deleteFirst, deleteSecond] = await deleteRange(env);
      return [cancelFirst, cancelSecond, deleteFirst, deleteSecond];
    }
    case 'blocks': {
      // Blocks of a day must not overlap: the operations on hours share three days, each operation on a whole day has three of its own.
      const hours = takeRoles(env);
      return [
        await addBlock(env, false, hours),
        await removeBlock(env, false, hours),
        await addBlock(env, true, takeRoles(env)),
        await removeBlock(env, true, takeRoles(env)),
      ];
    }
    case 'services':
      return [await addService(env), await editService(env), await setServiceActive(env, false), await setServiceActive(env, true), await deleteService(env)];
    case 'settings': {
      const [manualSaved, manualOutside] = await manualBooking(env);
      return [await saveSchedule(env), await saveRules(env), await saveContact(env), manualSaved, manualOutside];
    }
    case 'clients': {
      const [deleteFirst, deleteSecond] = await deleteClient(env);
      return [await updateClient(env), await addNote(env), await changeNote(env, 'update'), await changeNote(env, 'delete'), deleteFirst, deleteSecond];
    }
  }
}
