import { merkleRoot } from './merkle.js';

const a = 'aa'.repeat(32);
const b = 'bb'.repeat(32);

describe('merkleRoot', () => {
  it('is deterministic and order-sensitive', () => {
    expect(merkleRoot([a, b])).toBe(merkleRoot([a, b]));
    expect(merkleRoot([a, b])).not.toBe(merkleRoot([b, a]));
  });

  it('rejects an empty batch', () => {
    expect(() => merkleRoot([])).toThrow(RangeError);
  });
});
