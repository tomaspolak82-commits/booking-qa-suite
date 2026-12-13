import type { AuditEntry } from './tk06-audit';

// The shared reader orders by its text alias `id`. Restore numeric chronology even across digit boundaries.
export function orderedAuditEntries(entries: AuditEntry[]): AuditEntry[] {
  return [...entries].sort((left, right) => (BigInt(left.id) < BigInt(right.id) ? -1 : BigInt(left.id) > BigInt(right.id) ? 1 : 0));
}
