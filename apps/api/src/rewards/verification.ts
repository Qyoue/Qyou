export type Verification = 'verified' | 'mismatch' | 'not_anchored' | 'unavailable';

export async function verifyAnchor(
  expected: string | null,
  readOnChain: () => Promise<string | null>,
): Promise<Verification> {
  if (!expected) return 'not_anchored';
  let actual: string | null;
  try {
    actual = await readOnChain();
  } catch {
    return 'unavailable';
  }
  if (actual === null) return 'not_anchored';
  return actual.toLowerCase() === expected.toLowerCase() ? 'verified' : 'mismatch';
}
