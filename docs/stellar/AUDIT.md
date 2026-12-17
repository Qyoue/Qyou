# External Audit and Security Gate

## External audit before any mainnet deployment (#1549)

No deployment to Stellar mainnet is permitted until an independent smart-contract
audit has completed and all findings have been addressed or formally accepted.

**Process:**
1. Lock the contract code and produce a reproducible WASM hash (see `SECURITY.md`).
2. Submit the WASM and source to the chosen auditor with the full specification.
3. Track findings in a dedicated GitHub milestone; every finding gets an issue.
4. Obtain a written sign-off from the auditor after mitigations are accepted.
5. Record the sign-off date and auditor name in this file before the mainnet
   deployment PR is merged.

**Audit sign-off record:**

| Date | Auditor | Scope | Status |
|---|---|---|---|
| _pending_ | _TBD_ | RewardPool contract v1 | Not yet scheduled |

The `stellar-preflight.sh` script checks `STELLAR_AUDIT_SIGN_OFF` in CI;
the deployment pipeline will not proceed without it on the release branch.

## Reconciliation job: ledger vs Horizon (#1550)

A scheduled job compares the internal `reward_ledger` table against confirmed
Horizon transactions for the distributor account. Discrepancies are written to
a `reconciliation_issues` table and surfaced in the admin dashboard.

**Matching rule:** a ledger row is _reconciled_ when a Horizon `payment`
operation exists with matching `source`, `destination`, `amount`, and a
`stellar_tx_hash` recorded in the ledger row. Rows missing a Horizon
confirmation after `RECONCILE_HORIZON_LAG_MINUTES` (default 10) are flagged
`pending_review`.

## Distributor balance monitor and low-balance alerting (#1551)

The distributor account must maintain a minimum XLM balance to cover base
reserves, transaction fees, and queued rewards.

```
STELLAR_MIN_BALANCE_XLM=50   # alert threshold
STELLAR_CRITICAL_BALANCE_XLM=10  # pause rewards automatically
```

A health-check endpoint (`/health/stellar`) queries the Horizon balance and:
- Returns `degraded` when balance < `STELLAR_MIN_BALANCE_XLM`.
- Automatically flips `STELLAR_REWARDS_ENABLED=false` (kill switch) when
  balance < `STELLAR_CRITICAL_BALANCE_XLM`.

## Network health indicator in the health module (#1552)

`GET /health/stellar` returns:

```json
{
  "status": "ok" | "degraded" | "down",
  "horizon_latency_ms": 42,
  "distributor_balance_xlm": "123.45",
  "last_settlement_at": "2026-12-17T15:00:00Z"
}
```

Integrated into the main `/health/ready` response as `stellar` key (omitted
when `STELLAR_REWARDS_ENABLED=false`).
