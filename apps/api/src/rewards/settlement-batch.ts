export interface PendingEntry {
  id: string;
  userId: string;
  stroops: bigint;
}

export interface Payment {
  userId: string;
  stroops: bigint;
  entryIds: string[];
}

export const MAX_OPERATIONS = 100;

export function buildBatch(
  entries: PendingEntry[],
  options: { killSwitch: boolean; perUserCap: bigint },
): Payment[] {
  if (options.killSwitch) return [];
  const payments = new Map<string, Payment>();
  for (const entry of entries) {
    const current = payments.get(entry.userId) ?? {
      userId: entry.userId,
      stroops: 0n,
      entryIds: [],
    };
    if (entry.stroops <= 0n || current.stroops + entry.stroops > options.perUserCap) continue;
    if (!payments.has(entry.userId) && payments.size === MAX_OPERATIONS) continue;
    current.stroops += entry.stroops;
    current.entryIds.push(entry.id);
    payments.set(entry.userId, current);
  }
  return [...payments.values()];
}
