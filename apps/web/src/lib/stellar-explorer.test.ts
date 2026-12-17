import { explorerTxUrl } from './stellar-explorer';

describe('explorerTxUrl', () => {
  it('follows the network', () => {
    const hash = 'a'.repeat(64);
    expect(explorerTxUrl('testnet', hash)).toBe(
      `https://stellar.expert/explorer/testnet/tx/${hash}`,
    );
  });

  it('refuses anything that is not a transaction hash', () => {
    expect(explorerTxUrl('public', '../account')).toBeNull();
  });
});
