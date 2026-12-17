import { entriesFor } from './ledger-from-event.js';

const event = { id: 'e1', type: 'booking.completed', userId: 'u1' };
const rules = [{ id: 'r1', eventType: 'booking.completed', points: 10n, enabled: true }];

describe('entriesFor', () => {
  it('creates one entry per matching rule', () => {
    expect(entriesFor(event, rules, new Set())).toHaveLength(1);
  });

  it('does nothing when the event is delivered again', () => {
    const keys = new Set(entriesFor(event, rules, new Set()).map((e) => e.idempotencyKey));
    expect(entriesFor(event, rules, keys)).toEqual([]);
  });
});
