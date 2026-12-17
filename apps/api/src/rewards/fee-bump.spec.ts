import { nextBumpFee } from './fee-bump.js';

describe('nextBumpFee', () => {
  it('multiplies by ten while under the ceiling', () => {
    expect(nextBumpFee(200n, 10_000n)).toBe(2000n);
  });

  it('stops when a valid replacement would exceed the ceiling', () => {
    expect(nextBumpFee(2000n, 10_000n)).toBeNull();
  });
});
