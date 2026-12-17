import { createHash } from 'node:crypto';

const sha = (...parts: Buffer[]) => createHash('sha256').update(Buffer.concat(parts)).digest();
// Distinct prefixes stop an inner node being passed off as a leaf.
const LEAF = Buffer.from([0]);
const NODE = Buffer.from([1]);

export function merkleRoot(hashes: string[]): string {
  if (hashes.length === 0) throw new RangeError('No receipts to anchor');
  let level = hashes.map((h) => sha(LEAF, Buffer.from(h, 'hex')));
  while (level.length > 1) {
    const next: Buffer[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i]!;
      const right = level[i + 1];
      next.push(right ? sha(NODE, left, right) : left);
    }
    level = next;
  }
  return level[0]!.toString('hex');
}
