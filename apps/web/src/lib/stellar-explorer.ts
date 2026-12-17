export type StellarNetwork = 'testnet' | 'public';

export function explorerTxUrl(network: StellarNetwork, hash: string): string | null {
  if (!/^[0-9a-f]{64}$/i.test(hash)) return null;
  return `https://stellar.expert/explorer/${network}/tx/${hash}`;
}
