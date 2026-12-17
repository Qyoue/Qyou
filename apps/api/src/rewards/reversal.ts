export interface LedgerEntry {
  id: string;
  userId: string;
  points: bigint;
  reversesId: string | null;
}

export function reversalOf(
  entry: LedgerEntry,
  existing: LedgerEntry[],
  newId: string,
): LedgerEntry {
  if (entry.reversesId !== null) throw new Error('A reversal cannot be reversed');
  if (existing.some((e) => e.reversesId === entry.id)) {
    throw new Error('Entry is already reversed');
  }
  return { id: newId, userId: entry.userId, points: -entry.points, reversesId: entry.id };
}
