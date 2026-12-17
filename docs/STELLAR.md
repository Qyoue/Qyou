# Stellar Integration

## Status

**Phase: Planning / Deferred** — Not yet in production. The reward-pool
contract and backend adapter are designed and documented; implementation starts
when the product milestone is reached. The earlier Soroban prototype was
removed from the working tree and exists only in git history.

## Architecture

```
Bookings domain
      │  domain event: BookingCompleted
      ▼
RewardsPort (interface)
      │
      ▼
StellarRewardsAdapter          ← disabled by STELLAR_REWARDS_ENABLED=false
      │
      ▼
RewardPool Soroban contract    ← Stellar testnet / mainnet
```

The rewards module is fully isolated: no dependency from auth, bookings,
payments, or queues. It is fed by domain events only. The product runs
correctly with the adapter disabled.

## Configuration

| Variable | Description |
|---|---|
| `STELLAR_REWARDS_ENABLED` | Master kill switch (default: `false`) |
| `STELLAR_NETWORK` | `testnet` or `mainnet` |
| `STELLAR_HORIZON_URL` | Horizon endpoint |
| `STELLAR_DISTRIBUTOR_KEY` | Distributor secret key (managed secret) |
| `STELLAR_CONTRACT_WASM_HASH` | Expected deployed contract hash |

## Key documents

- `docs/stellar/CONTRACT.md` — contract design, necessity assessment, security checklist
- `docs/stellar/SECURITY.md` — pause, replay protection, TTL, reproducible build
- `docs/stellar/AUDIT.md` — audit gate, reconciliation, balance monitor
- `docs/stellar/OPS.md` — scheduler, metrics, admin dashboard, runbook
- `docs/stellar/TESTING.md` — unit suite, cost tracking, staging, capacity
- `docs/stellar/REWARDS.md` — user-facing rewards explainer and privacy notice
