# Settlement: batching, payment building, signing and submission

Design for #1509 to #1512. It depends on the ledger (#1473), the Horizon client (#1484), the
secrets provider (#1488) and the sequence manager (#1493), none of which exist yet.

## Batch job (#1509)

- Take pending entries, group them per user (`rewards/settlement-batch.ts`).
- Skip everything when the kill switch is on.
- Apply the per-user cap; what does not fit stays pending for the next run.
- On success, store the transaction hash on every entry in the batch.
- A transaction holds at most 100 operations, so at most 100 recipients.

## Payment operations (#1510)

Build with `@stellar/stellar-sdk` (#1481): source sequence from the sequence manager, explicit
fee, timebounds of a few minutes, and a memo holding the settlement id. A test parses the XDR
back and compares destination, asset, amount and memo.

## Signing (#1511)

The key is fetched from the secrets provider inside the submit call, used, and dropped. It is
never stored on a service instance, logged or put in an error. `rewards/with-secret.ts` makes
that shape explicit and scrubs the secret from errors thrown while signing.

## Retry safety (#1512)

The hash is known before submission, so store it first. After an ambiguous result
(`rewards/retry-decision.ts`):

| Lookup by hash             | Action                                        |
| -------------------------- | --------------------------------------------- |
| found, successful          | mark confirmed, never resubmit                |
| found, failed              | rebuild with a new sequence                   |
| not found, timebounds open | resubmit the **same** envelope                |
| not found, timebounds over | safe to rebuild: the old one can never apply  |
| lookup itself failed       | wait                                          |
