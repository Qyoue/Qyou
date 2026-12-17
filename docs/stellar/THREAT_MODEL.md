# Threat model: rewards module

For #1530. The module is not built yet, so mitigations are requirements it must meet.

| Threat        | STRIDE                 | Mitigation required                                   | Residual risk                |
| ------------- | ---------------------- | ----------------------------------------------------- | ---------------------------- |
| Key theft     | Elevation of privilege | secrets provider, sign at point of use, multisig      | compromised runtime          |
| Replay        | Tampering              | sequence numbers, timebounds, hash-first retry        | none known                   |
| Double reward | Tampering              | unique `(eventId, ruleId)`, single state table        | two rules for one action     |
| Farming       | Spoofing               | eligibility, caps, self-dealing and ring rules        | patient low-volume collusion |
| Insider abuse | Elevation, Repudiation | explicit permissions, audit, dual control for signers | two colluding operators      |
| Event forgery | Spoofing               | events only from the in-process outbox, no webhooks   | database write access        |
| Data exposure | Information disclosure | no personal data on chain, log redaction              | public payment graph         |
| Exhaustion    | Denial of service      | rate limits, caps, kill switch, fee ceiling           | network congestion           |

## Controls

### Failure isolation (#1529)

Booking completion commits first and only enqueues an outbox row. Anchoring runs afterwards and
may fail or be retried with backoff (`rewards/anchor-retry.ts`) without affecting the booking.

### Kill switch (#1531)

One database row, `rewards_control(paused, reason, updated_by, updated_at)`, so every instance
sees the same value. An admin endpoint toggles it and writes an audit row. The settlement job
reads it inside the transaction that claims a batch. If it cannot be read, treat it as paused.

### Limits and alerts (#1532)

Per-transaction and daily caps, with the daily total computed from persisted settlements
including submitted ones (`rewards/limits.ts`). A breach blocks the payment and raises an alert.
