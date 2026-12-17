export type Lookup = 'success' | 'failed' | 'not_found' | 'unavailable';
export type RetryAction = 'confirm' | 'rebuild' | 'resubmit_same' | 'wait';

export function retryDecision(lookup: Lookup, maxTime: Date, now: Date): RetryAction {
  if (lookup === 'success') return 'confirm';
  if (lookup === 'failed') return 'rebuild';
  if (lookup === 'unavailable') return 'wait';
  // Not found: only once the timebounds pass is it certain the envelope can never apply.
  return now > maxTime ? 'rebuild' : 'resubmit_same';
}
