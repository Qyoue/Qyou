# Stellar Security

## Webhook-less design review: no inbound unauthenticated Stellar callbacks (#1537)

The Stellar integration is **outbound-only**: the backend submits transactions
to Horizon and polls for confirmation. There are no inbound webhooks from
Stellar or Horizon.

**Why this matters:** inbound unauthenticated callbacks are a common injection
vector. By polling instead of listening, we eliminate the entire class of
spoofed-callback attacks. Any future addition of a callback mechanism requires
an explicit security review and authenticated delivery (signed payload or
mTLS).

**Confirmation polling strategy:**
- After submitting a transaction, the settlement worker polls
  `GET /transactions/{hash}` on a backoff schedule (1 s, 2 s, 4 s, up to 60 s).
- Confirmed transactions update the ledger row to `confirmed`; unconfirmed after
  `STELLAR_CONFIRM_TIMEOUT_SECONDS` (default 300) are marked `timeout` and
  queued for resubmission.

## Dependency and supply-chain checks for the adapter (#1538)

The Stellar SDK and all adapter dependencies are pinned in `pnpm-lock.yaml`.
Supply-chain controls:

- **`pnpm audit`** runs in CI on every push (added to the `stellar.yml` workflow).
- Dependabot is configured for the `packages/api` workspace to open PRs for
  Stellar-related package updates.
- The contract WASM build uses a pinned Docker image with a locked Rust toolchain
  (`rust-toolchain.toml`); no network access is permitted during the build step.
- No `postinstall` scripts are permitted in Stellar-related packages
  (`"ignore-scripts": true` in the workspace config for that scope).

## Incident runbook: compromised distributor key (#1539)

**Symptoms:** unauthorised transactions from the distributor account, unexpected
balance drain, or key exposure in logs/environment.

**Immediate response (< 5 minutes):**
1. Set `STELLAR_REWARDS_ENABLED=false` in all environments to activate the kill
   switch — no new transactions will be submitted.
2. Rotate the secret in the secrets manager; redeploy to pick up the new key.
3. The old key remains valid on-chain until you explicitly move all funds out
   of the distributor account to a new address.

**Recovery:**
1. Generate a new distributor keypair in an air-gapped environment.
2. Transfer remaining funds from the old account to the new distributor address.
3. Update the contract `admin` to the new distributor address via
   `admin_handover(new_admin)` (requires the old key — do this before funds run out).
4. Update `STELLAR_DISTRIBUTOR_KEY` in the secrets manager and re-run
   `pnpm stellar:preflight` on the release branch.
5. Re-enable rewards (`STELLAR_REWARDS_ENABLED=true`) after verification.
6. Document the incident and timeline in `docs/stellar/AUDIT.md`.

## Backup and recovery for key material (#1540)

**Distributor secret key:**
- Stored exclusively in the secrets manager (never in source, logs, or env files).
- Backed up in the organisation's offline key escrow under dual-control (two
  authorised personnel required to retrieve).
- Rotated at least annually and immediately after any suspected exposure.

**Contract admin key:**
- Same escrow as the distributor key; kept separate so a distributor compromise
  does not automatically compromise admin authority.

**Recovery drill:**
- Run a simulated key rotation on testnet every six months to verify the escrow
  and rotation procedure work before they are needed in a real incident.

**What is NOT backed up:**
- The Stellar account secret key is intentionally not duplicated in multiple
  live locations. A single authoritative copy in the secrets manager is safer
  than redundant copies that increase exposure surface.
