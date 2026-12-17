import { redactStellarSecrets } from './redact.js';

describe('redactStellarSecrets', () => {
  it('removes seeds and signatures', () => {
    const seed = `S${'A'.repeat(55)}`;
    const signature = `${'ab1+'.repeat(21)}==`;
    const out = redactStellarSecrets(`key=${seed} sig=${signature}`);
    expect(out).toBe('key=[redacted-seed] sig=[redacted-xdr]');
  });

  it('keeps public keys and transaction hashes', () => {
    const line = `G${'A'.repeat(55)} ${'f'.repeat(64)}`;
    expect(redactStellarSecrets(line)).toBe(line);
  });
});
