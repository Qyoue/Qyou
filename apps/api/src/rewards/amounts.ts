export const STROOPS_PER_UNIT = 10_000_000n;

export interface Rate {
  numerator: bigint;
  denominator: bigint;
}

/** Integer conversion, rounding down so a reward is never overpaid. */
export function convert(amount: bigint, rate: Rate): bigint {
  if (amount < 0n || rate.numerator < 0n || rate.denominator <= 0n) {
    throw new RangeError('Amounts and rates must be non-negative');
  }
  return (amount * rate.numerator) / rate.denominator;
}

export function stroopsToDecimal(stroops: bigint): string {
  const whole = stroops / STROOPS_PER_UNIT;
  const fraction = (stroops % STROOPS_PER_UNIT).toString().padStart(7, '0');
  return `${whole}.${fraction}`;
}
