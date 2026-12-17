export type PayoutRoute = 'payment' | 'claimable_balance' | 'deferred';

export function payoutRoute(input: {
  accountExists: boolean;
  trustline: boolean;
  claimableAllowed: boolean;
}): PayoutRoute {
  if (!input.accountExists) return 'deferred';
  if (input.trustline) return 'payment';
  return input.claimableAllowed ? 'claimable_balance' : 'deferred';
}
