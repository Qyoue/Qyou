export interface RewardEvent {
  id: string;
  type: string;
  userId: string;
}

export interface Rule {
  id: string;
  eventType: string;
  points: bigint;
  enabled: boolean;
}

export interface NewEntry {
  idempotencyKey: string;
  userId: string;
  ruleId: string;
  eventId: string;
  points: bigint;
}

/** Entries an event should create, skipping those already recorded. */
export function entriesFor(
  event: RewardEvent,
  rules: Rule[],
  existingKeys: ReadonlySet<string>,
): NewEntry[] {
  return rules
    .filter((rule) => rule.enabled && rule.eventType === event.type && rule.points > 0n)
    .map((rule) => ({
      idempotencyKey: JSON.stringify([event.id, rule.id]),
      userId: event.userId,
      ruleId: rule.id,
      eventId: event.id,
      points: rule.points,
    }))
    .filter((entry) => !existingKeys.has(entry.idempotencyKey));
}
