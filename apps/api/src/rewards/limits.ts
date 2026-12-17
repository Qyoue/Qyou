export interface Limits {
  perTransaction: bigint;
  daily: bigint;
}

export type Breach = 'per_transaction' | 'daily';

/** `spentToday` must include settlements that are submitted but not yet confirmed. */
export function limitBreach(amount: bigint, spentToday: bigint, limits: Limits): Breach | null {
  if (amount > limits.perTransaction) return 'per_transaction';
  if (spentToday + amount > limits.daily) return 'daily';
  return null;
}
