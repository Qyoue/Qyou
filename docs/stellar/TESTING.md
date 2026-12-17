# Stellar Testing Guide

## Vitest unit suite for the adapter with real keypairs (#1560)

Unit tests for the Stellar adapter live in
`packages/api/src/stellar/__tests__/adapter.test.ts`. They use real Stellar
keypairs (generated deterministically from a seed for reproducibility) and
the Stellar SDK in-memory — no network calls, no Horizon dependency.

Coverage targets:
- `buildDistributeTransaction` — correct operation type, amount, destination,
  source sequence, and fee.
- `signTransaction` — signature verifiable with the corresponding public key.
- `parseHorizonError` — maps known Horizon error codes to domain errors.
- Amount validation — negative and zero amounts rejected before any SDK call.

Run with: `pnpm --filter @qyou/api test -- --testPathPattern stellar`

## Cost tracking for network fees (#1557)

Each settlement records the actual fee paid in stroops from the Horizon
transaction result into `reward_ledger.fee_stroops`. A monthly summary query:

```sql
SELECT
  date_trunc('month', confirmed_at) AS month,
  COUNT(*)                          AS settlements,
  SUM(fee_stroops)                  AS total_fee_stroops,
  SUM(fee_stroops) / 1e7            AS total_fee_xlm
FROM reward_ledger
WHERE status = 'confirmed'
GROUP BY 1
ORDER BY 1 DESC;
```

The fee is also emitted as `stellar_fee_stroops_total` (Prometheus counter)
so it appears in Grafana dashboards alongside settlement counts.

## Staging environment on testnet (#1558)

A `staging` deployment targets Stellar testnet (`STELLAR_NETWORK=testnet`) and
uses Friendbot-funded accounts for the distributor and reward recipients. The
environment is provisioned via the same Docker Compose setup as development:

```
STELLAR_NETWORK=testnet
STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
STELLAR_DISTRIBUTOR_KEY=<testnet secret>
STELLAR_REWARDS_ENABLED=true
```

Testnet data is reset periodically by the Stellar Foundation; staging state
should be treated as ephemeral and recreated from scratch after each reset.

## Capacity assumptions and provider choice (#1559)

**Transaction throughput:** Stellar mainnet targets ~100 TPS; this product
expects peak reward throughput well below 1 TPS based on booking volume
projections. The settlement worker processes one transaction at a time by
design (advisory lock — see OPS.md) which is sufficient and simplifies
sequence-number management.

**Horizon provider options:**

| Option | Trade-offs |
|---|---|
| Public SDF Horizon | Free, rate-limited (100 req/s), no SLA — acceptable for dev/testnet |
| Self-hosted Horizon | Full control, requires 32 GB+ RAM and a full ledger archive |
| Hosted provider (Ankr, Nownodes) | Paid, SLA, no ops overhead — recommended for mainnet |

The initial mainnet deployment will use a hosted provider. The adapter abstracts
the Horizon URL behind `STELLAR_HORIZON_URL` so the choice can be changed
without code changes.
