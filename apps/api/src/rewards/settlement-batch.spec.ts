import { buildBatch } from './settlement-batch.js';

const entries = [
  { id: '1', userId: 'a', stroops: 60n },
  { id: '2', userId: 'a', stroops: 60n },
  { id: '3', userId: 'b', stroops: 10n },
];

describe('buildBatch', () => {
  it('groups per user and leaves entries over the cap pending', () => {
    expect(buildBatch(entries, { killSwitch: false, perUserCap: 100n })).toEqual([
      { userId: 'a', stroops: 60n, entryIds: ['1'] },
      { userId: 'b', stroops: 10n, entryIds: ['3'] },
    ]);
  });

  it('pays nothing while the kill switch is on', () => {
    expect(buildBatch(entries, { killSwitch: true, perUserCap: 100n })).toEqual([]);
  });
});
