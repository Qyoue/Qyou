import { linkFlags, type LinkAction } from './link-velocity.js';

const now = new Date('2027-01-10T12:00:00Z');
const action = (userId: string, publicKey = 'K'): LinkAction => ({ userId, publicKey, at: now });

describe('linkFlags', () => {
  it('is quiet for a first link', () => {
    expect(linkFlags([], action('a'))).toEqual([]);
  });

  it('flags repeated link and unlink by one account', () => {
    const history = [action('a'), action('a'), action('a')];
    expect(linkFlags(history, action('a'))).toContain('rapid_relink');
  });

  it('flags a key moving between many accounts', () => {
    expect(linkFlags([action('a'), action('b')], action('c'))).toEqual(['shared_key']);
  });
});
