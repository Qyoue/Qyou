# Stellar Operations Guide

## Scheduler strategy: single-runner for jobs across instances (#1553)

Background jobs (settlement worker, reconciliation, TTL extension) are NestJS
`@Cron` tasks. To guarantee exactly one runner at a time across horizontally
scaled API pods, each job tries to acquire a short-lived PostgreSQL advisory
lock before executing. If the lock is unavailable, the pod skips that tick
without error — the next scheduled pod will pick it up.

```ts
// Lock IDs — must be unique positive integers across the codebase
export const SCHEDULER_LOCKS = {
  SETTLEMENT:      0x73746c01,
  RECONCILIATION:  0x73746c02,
  TTL_EXTENSION:   0x73746c03,
} as const;
```

The `SELECT pg_try_advisory_lock($1)` call is cheap and uses no extra
infrastructure beyond the existing PostgreSQL connection pool.

## Metrics for settlements, failures and fees (#1554)

Prometheus counters/histograms exported from `/metrics`:

| Metric | Type | Labels | Description |
|---|---|---|---|
| `stellar_settlements_total` | counter | `network` | Successful `distribute` calls |
| `stellar_settlement_failures_total` | counter | `reason` | Failures by reason code |
| `stellar_fee_stroops_total` | counter | `network` | Cumulative XLM fees paid in stroops |
| `stellar_settlement_duration_seconds` | histogram | — | Latency from job pickup to Horizon confirmation |

## Admin dashboard: pending, failed and reconciled counts (#1555)

`GET /admin/stellar/stats` (admin role, JWT required):

```json
{
  "pending":        3,
  "submitted":      1,
  "confirmed":   1420,
  "failed":         2,
  "reconciled":  1418,
  "pending_review": 2,
  "distributor_balance_xlm": "123.45"
}
```

The counts come from a single aggregation query over `reward_ledger`; no
Horizon calls are made at request time.

## Runbook: rewards stuck in `submitted` (#1556)

**Symptom:** `reward_ledger` rows remain `submitted` beyond `RECONCILE_HORIZON_LAG_MINUTES`.

**Checklist:**

1. Look up the `stellar_tx_hash` on Horizon:
   `GET https://horizon.stellar.org/transactions/{hash}`
2. **Not found** → transaction was dropped or timed out. Resubmit via
   `POST /admin/stellar/resubmit/:ledger_id`. The contract ref prevents
   double payment even if the first transaction landed silently.
3. **`400 tx_bad_seq`** → source account sequence has advanced. Rebuild the
   transaction with the current sequence number and resubmit.
4. **Distributor balance < reserve** → top up the distributor account, then retry.
5. After three failed resubmit attempts, set the row to `failed` and open an
   incident. Run `pnpm stellar:reconcile --force` to flag the row for review.

**Prevention:** configure the balance monitor alert (see `AUDIT.md`) so the
on-call team is paged before the balance drops below the minimum threshold.
