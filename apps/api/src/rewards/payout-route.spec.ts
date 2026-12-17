import { payoutRoute } from './payout-route.js';

const base = { accountExists: true, trustline: false, claimableAllowed: true };

describe('payoutRoute', () => {
  it('pays directly with a trustline', () => {
    expect(payoutRoute({ ...base, trustline: true })).toBe('payment');
  });

  it('uses a claimable balance only when allowed', () => {
    expect(payoutRoute(base)).toBe('claimable_balance');
    expect(payoutRoute({ ...base, claimableAllowed: false })).toBe('deferred');
  });

  it('defers for a missing account', () => {
    expect(payoutRoute({ ...base, accountExists: false })).toBe('deferred');
  });
});
