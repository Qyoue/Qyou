import { verifyAnchor } from './verification.js';

describe('verifyAnchor', () => {
  it('compares the recomputed value with the chain', async () => {
    await expect(verifyAnchor('AB', async () => 'ab')).resolves.toBe('verified');
    await expect(verifyAnchor('ab', async () => 'cd')).resolves.toBe('mismatch');
  });

  it('does not call a network failure a mismatch', async () => {
    const down = async () => {
      throw new Error('down');
    };
    await expect(verifyAnchor('ab', down)).resolves.toBe('unavailable');
  });
});
