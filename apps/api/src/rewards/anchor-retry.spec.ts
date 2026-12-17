import { tryAnchor } from './anchor-retry.js';

const down = async () => {
  throw new Error('network down');
};

describe('tryAnchor', () => {
  it('swallows a failure and schedules a retry', async () => {
    await expect(tryAnchor(down, 0)).resolves.toEqual({ anchored: false, retryInMs: 30_000 });
  });

  it('caps the backoff at one hour', async () => {
    await expect(tryAnchor(down, 20)).resolves.toMatchObject({ retryInMs: 3_600_000 });
  });
});
