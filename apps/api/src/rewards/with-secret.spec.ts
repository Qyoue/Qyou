import { withSecret } from './with-secret.js';

describe('withSecret', () => {
  it('redacts the secret from a thrown error', async () => {
    const run = withSecret(
      async () => 'SVERYSECRET',
      async (secret) => {
        throw new Error(`bad key ${secret}`);
      },
    );
    await expect(run).rejects.toThrow('bad key [redacted]');
  });
});
