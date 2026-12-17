/** Fee in stroops for the next bump, or null when the ceiling has been reached. */
export function nextBumpFee(previousFee: bigint, ceiling: bigint): bigint | null {
  if (previousFee >= ceiling) return null;
  const wanted = previousFee * 10n;
  // A replacement below ten times the previous fee would be rejected.
  return wanted <= ceiling ? wanted : null;
}
