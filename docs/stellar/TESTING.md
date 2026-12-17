# Stellar Testing Guide

## Integration tests against local Quickstart in CI (#1561)

Stellar integration tests run against a local `stellar/quickstart` container
that provides a private Horizon instance with Friendbot funding. Added to the
`stellar.yml` CI job under a separate `integration` step so a Quickstart
startup failure cannot block the main gate.

```yaml
services:
  stellar-quickstart:
    image: stellar/quickstart:latest
    ports:
      - 8000:8000
    env:
      NETWORK: standalone
      ENABLE_HORIZON: true
```

Tests use `STELLAR_HORIZON_URL=http://localhost:8000` and a Friendbot-funded
test distributor keypair.

## API e2e: booking completed → ledger entry → settlement → confirmed (#1562)

End-to-end scenario exercised in `apps/e2e/stellar/settlement.spec.ts`:

1. Create a booking via the API.
2. Emit a `BookingCompleted` domain event.
3. Assert a `reward_ledger` row is created with status `pending`.
4. Trigger the settlement worker (`POST /admin/stellar/run-worker` in test mode).
5. Assert Horizon reports the transaction confirmed.
6. Assert the ledger row transitions to `confirmed` with a `stellar_tx_hash`.

The spec runs only when `STELLAR_REWARDS_ENABLED=true` and `STELLAR_NETWORK=testnet`.

## Concurrency tests for duplicate events and parallel settlements (#1563)

Located in `packages/api/src/stellar/__tests__/concurrency.test.ts`:

- **Duplicate event:** emit `BookingCompleted` twice with the same booking ID;
  assert only one ledger row is created (idempotency key on `booking_id`).
- **Parallel settlement:** dispatch two settlement jobs simultaneously for the
  same reward; assert the contract `ref` causes the second transaction to be
  rejected and the row is not double-settled.
- Uses real parallel Promises and a real PostgreSQL advisory lock to exercise
  the actual concurrency path.

## Chaos tests with a fault-injecting Horizon proxy (#1564)

A lightweight proxy (`packages/api/src/stellar/__tests__/horizon-proxy.ts`)
sits in front of Horizon in tests and can inject:

- **Latency** — slow responses to trigger timeout handling.
- **HTTP 503** — Horizon temporarily unavailable; assert retry logic.
- **`tx_bad_seq` errors** — assert sequence number refresh and resubmit.
- **Network drop** — connection refused; assert circuit-breaker behaviour.

The proxy is enabled by setting `STELLAR_HORIZON_URL` to its address in the
test environment.
