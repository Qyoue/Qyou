# Stellar Smart Contract

## Contract necessity assessment

The reward-pool contract holds funds on behalf of users and releases them on
verified triggers. A single Soroban contract is the minimum viable approach:
it enforces atomicity, is auditable on-chain, and removes the need for a
custodial hot wallet in the backend service. Alternatives (pure backend
settlement, multi-sig escrow) were assessed and ruled out for the same
reasons — see `docs/DECISIONS.md` for the full trade-off record.

## Design

```
RewardPool contract
├── admin: Address       — initial deployer; can be rotated via admin_handover
├── paused: bool         — global kill switch, settable by admin only
├── per_call_cap: i128   — maximum XLM released in a single distribute() call
└── rewards: Map<Bytes, bool>  — reference → settled flag (replay protection)
```

### Key operations

| Function | Auth | Description |
|---|---|---|
| `initialize(admin, cap)` | deployer | One-time setup |
| `distribute(ref, recipient, amount)` | admin | Pay out one reward; amount ≤ per_call_cap |
| `pause()` / `resume()` | admin | Kill switch |
| `admin_handover(new_admin)` | admin | Rotate admin key |

### Implementation notes

- All arithmetic uses checked operations; `distribute` panics on overflow rather
  than silently wrapping.
- `amount` is validated positive before any state change.
- Each `ref` is a unique per-reward identifier stored in the contract; a second
  call with the same ref is rejected (replay protection — see #1546).
- The contract is compiled to a reproducible WASM and the hash recorded in CI
  (see #1548).

## Security checklist (pre-deployment)

Run `pnpm stellar:preflight` to assert secrets, kill switch state, and
testnet/mainnet policy before every deployment.
