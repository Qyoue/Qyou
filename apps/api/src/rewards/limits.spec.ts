import { limitBreach } from './limits.js';

const limits = { perTransaction: 100n, daily: 250n };

describe('limitBreach', () => {
  it('allows an amount inside both caps', () => {
    expect(limitBreach(100n, 150n, limits)).toBeNull();
  });

  it('names the cap that was exceeded', () => {
    expect(limitBreach(101n, 0n, limits)).toBe('per_transaction');
    expect(limitBreach(100n, 151n, limits)).toBe('daily');
  });
});
