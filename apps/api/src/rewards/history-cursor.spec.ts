import { decodeCursor, encodeCursor } from './history-cursor.js';

describe('history cursor', () => {
  it('round-trips', () => {
    const cursor = { createdAt: new Date('2027-01-01T00:00:00Z'), id: 'abc' };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });

  it('rejects junk', () => {
    expect(decodeCursor('not-a-cursor')).toBeNull();
  });
});
