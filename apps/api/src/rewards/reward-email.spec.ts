import { rewardEmail } from './reward-email.js';

describe('rewardEmail', () => {
  it('never includes the full address', () => {
    const publicKey = `G${'A'.repeat(51)}WXYZ`;
    const { text } = rewardEmail({ kind: 'settled', points: 5n, publicKey });
    expect(text).toContain('WXYZ');
    expect(text).not.toContain(publicKey);
  });
});
