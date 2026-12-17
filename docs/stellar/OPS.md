# Stellar Operations Guide

## Scheduler strategy (#1553)

Stellar background jobs (settlement, reconciliation, TTL extension) run as
NestJS `@Cron` tasks inside the API process. To prevent duplicate execution
across multiple API instances, each job acquires a short-lived advisory lock
in PostgreSQL (`pg_try_advisory_lock`) before running. If the lock is not
acquired, the instance skips the tick silently.

Lock IDs are constants defined in `packages/api/src/stellar/scheduler-locks.ts`.

## Metrics for settlements, failures and fees (#1554)

Prometheus counters and histograms exported from `GET /metrics`:

| Metric | Type | Description |
|---|---|---|
| `stellar_settlements_total` | counter | Successful distributions, labelled `network` |
| `stellar_settlement_failures_total` | counter | Failed attempts, labelled `reason` |
| `stellar_fee_stroops_total` | counter | Cumulative fees paid in stroops |
| `stellar_settlement_duration_seconds` | histogram | End-to-end latency per settlement |

## Admin dashboard: pending, failed and reconciled counts (#1555)

`GET /admin/stellar/stats` (admin role required) returns:

```json
{
  "pending": 3,
  "submitted": 1,
  "confirmed": 1420,
  "failed": 2,
  "reconciled": 1418,
  "pending_review": 2
}
```

## Runbook: rewards stuck in `submitted` (#1556)

**Symptom:** Rows in `reward_ledger` remain in `submitted` state for more
than `RECONCILE_HORIZON_LAG_MINUTES` without a confirmed Horizon transaction.

**Steps:**
1. Check Horizon for the transaction hash: `GET /transactions/{hash}`.
2. If not found, the transaction was likely rejected or timed out. Resubmit
   via `POST /admin/stellar/resubmit/:ledger_id` after confirming idempotency
   (the contract `ref` guarantees at-most-once settlement even if resubmitted).
3. If Horizon returns `400 tx_bad_seq`, rebuild and resubmit with the current
   source account sequence number.
4. If the distributor balance is below the reserve, top up and retry.
5. After 3 failed resubmits, escalate and set the row to `failed` manually
   before triggering a reconciliation run.
