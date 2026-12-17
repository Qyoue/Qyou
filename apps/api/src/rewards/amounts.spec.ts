import { convert, stroopsToDecimal, STROOPS_PER_UNIT } from './amounts.js';

// Deterministic sample sweep; swap for fast-check if it is added as a dependency.
const samples = Array.from({ length: 500 }, (_, i) => BigInt(i) * 7_919n + BigInt(i % 13));

describe('amount conversion', () => {
  it('never rounds up', () => {
    const rate = { numerator: 3n, denominator: 100n };
    for (const kobo of samples) {
      expect(convert(kobo, rate) * 100n <= kobo * 3n).toBe(true);
    }
  });

  it('is monotonic', () => {
    const rate = { numerator: 7n, denominator: 11n };
    for (const value of samples) {
      expect(convert(value + 1n, rate) >= convert(value, rate)).toBe(true);
    }
  });

  it('formats stroops without losing precision', () => {
    for (const stroops of samples) {
      const [whole, fraction] = stroopsToDecimal(stroops).split('.');
      expect(BigInt(whole!) * STROOPS_PER_UNIT + BigInt(fraction!)).toBe(stroops);
    }
  });
});
