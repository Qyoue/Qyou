# Stellar Operations

See `TESTING.md` for the testing guide. See `AUDIT.md` for the audit and
reconciliation runbooks. See `docs/RUNBOOK.md` for incident response.

## Cost tracking for network fees (#1557)

Fees are stored per settlement in `reward_ledger.fee_stroops`. Monthly summary
query and Prometheus counter described in `TESTING.md § Cost tracking`.

## Staging environment on testnet (#1558)

Configuration and account setup documented in `TESTING.md § Staging environment`.

## Capacity assumptions and provider choice (#1559)

Decision record in `TESTING.md § Capacity assumptions`.
