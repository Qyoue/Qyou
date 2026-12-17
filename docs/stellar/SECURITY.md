# Stellar Contract Security

## Pause, admin handover and per-call caps (#1545)

The contract exposes three admin-only controls that together form the safety
envelope for live operation:

- **`pause()` / `resume()`** — immediately halt all `distribute` calls without
  undeploying the contract. The backend checks `STELLAR_REWARDS_ENABLED` before
  submitting any transaction; the contract enforces it on-chain independently.
- **`admin_handover(new_admin)`** — transfers the admin role atomically. The old
  key loses authority in the same transaction that grants the new one.
- **`per_call_cap`** — set at `initialize` time; `distribute` rejects any
  `amount > per_call_cap`. Protects against fat-finger amounts and compromised
  callers.

## Replay protection via per-reward reference (#1546)

Every `distribute(ref, recipient, amount)` call records `ref` in a persistent
map inside the contract. A second call with the same `ref` is rejected with
`AlreadySettled`. The backend generates `ref` as a deterministic hash of
`(booking_id, reward_type, issued_at)` so the value is stable across retries
but unique per logical reward event.

## TTL extension job and monitor (#1547)

Soroban contract instances have a ledger TTL. A background job calls
`extend_instance_ttl` before expiry:

```
# Minimum threshold before an extension is submitted
STELLAR_TTL_THRESHOLD_LEDGERS=100000
# Target TTL after extension
STELLAR_TTL_TARGET_LEDGERS=3110400   # ~6 months at 5 s/ledger
```

A monitor alerts when the remaining TTL drops below the threshold. The job is
idempotent: a redundant extension is harmless.

## Reproducible build and recorded WASM hash (#1548)

The contract is built with a pinned toolchain inside a locked Docker image so
the same source always produces the same WASM bytes. CI records the SHA-256 of
the compiled WASM in `docs/stellar/WASM_HASH.txt` and fails if it differs from
the value already committed. The hash is also set as `STELLAR_CONTRACT_WASM_HASH`
in the deployment environment so `stellar-preflight.sh` can verify it.

```bash
# Reproduce locally
docker run --rm -v "$PWD":/src stellar-build-image \
  cargo build --release --target wasm32-unknown-unknown
sha256sum target/wasm32-unknown-unknown/release/reward_pool.wasm
```
