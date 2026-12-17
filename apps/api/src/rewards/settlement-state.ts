export const SETTLEMENT_TRANSITIONS = {
  pending: ['submitted', 'failed', 'expired'],
  submitted: ['confirmed', 'failed', 'expired'],
  confirmed: [],
  failed: [],
  expired: [],
} as const;

export type SettlementState = keyof typeof SETTLEMENT_TRANSITIONS;

export function transition(from: SettlementState, to: SettlementState): SettlementState {
  const allowed: readonly SettlementState[] = SETTLEMENT_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new Error(`Illegal settlement transition: ${from} -> ${to}`);
  }
  return to;
}
