import { retryDecision } from './retry-decision.js';

const maxTime = new Date('2027-01-01T00:05:00Z');
const before = new Date('2027-01-01T00:01:00Z');
const after = new Date('2027-01-01T00:06:00Z');

describe('retryDecision', () => {
  it('never pays twice once the transaction is found', () => {
    expect(retryDecision('success', maxTime, after)).toBe('confirm');
  });

  it('resubmits the same envelope while it could still apply', () => {
    expect(retryDecision('not_found', maxTime, before)).toBe('resubmit_same');
  });

  it('rebuilds only after the timebounds expire', () => {
    expect(retryDecision('not_found', maxTime, after)).toBe('rebuild');
  });

  it('waits when the lookup fails', () => {
    expect(retryDecision('unavailable', maxTime, after)).toBe('wait');
  });
});
