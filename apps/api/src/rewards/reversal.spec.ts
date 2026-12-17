import { reversalOf } from './reversal.js';

const entry = { id: '1', userId: 'u', points: 10n, reversesId: null };

describe('reversalOf', () => {
  it('negates the original and points back to it', () => {
    expect(reversalOf(entry, [], '2')).toEqual({
      id: '2',
      userId: 'u',
      points: -10n,
      reversesId: '1',
    });
  });

  it('refuses to reverse twice', () => {
    const first = reversalOf(entry, [], '2');
    expect(() => reversalOf(entry, [first], '3')).toThrow('already');
  });
});
