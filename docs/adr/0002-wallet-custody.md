# ADR 0002: Custodial vs non-custodial wallets

- **Status:** Accepted
- **Date:** 2026-12-18
- **Issue:** #1450
- **Deciders:** Product, Engineering, Legal/Risk

## Context

Rewards and identity may involve Stellar accounts. **Custody** (who holds the private keys) drives:

- Legal exposure (money transmission / custody of customer assets)
- Key-management and operational security cost
- Support burden (account recovery, “I lost my phone”)
- UX friction at signup

The existing product already supports **binding** an externally owned Stellar public key to a user (signature challenge)—i.e. proof of control without ever seeing the seed.

## Options

### A — Full custodial wallets

Platform generates and stores user keys (HSM/KMS); users interact via platform UI only.

| Pros | Cons |
|------|------|
| Familiar Web2 recovery (email reset) | Platform is responsible for assets; higher regulatory and insurance burden |
| Simpler first-run UX | Key compromise = systemic incident |
| Easy to push rewards on-chain without user signature | Support cost for recovery and freezes; travel-rule style obligations may apply as volume grows |

### B — Non-custodial linking only (recommended default)

Users bring their own wallet (or create one outside the app). Platform stores only the **public key** + binding metadata after a signed challenge. Platform never holds seeds.

| Pros | Cons |
|------|------|
| No customer private-key custody | Users must manage recovery themselves |
| Aligns with Stellar account model | Slightly higher education friction |
| Clear liability boundary: platform does not control funds | On-chain reward *payout* requires user to accept trustline / claim, or stays off-chain (ADR 0003) |
| Matches current `WalletBinding` / wallet-login patterns | — |

### C — Hybrid (custodial for points leg, optional external wallet)

Off-chain points balance is always “custodial” in the database sense; optional link for future on-chain redemption.

| Pros | Cons |
|------|------|
| Points programme can ship without wallet UX | Two mental models for users |
| Bridge path later | Still need ADR 0003/0004 before any tokenised leg |

## Decision

**Default: Option B — non-custodial linking only.**

- The platform **must not** generate, store, or transmit user private keys or seeds.
- Wallet association is via **challenge–response** (user signs a server-issued nonce/message).
- Optional **Option C** is allowed only for **off-chain points balances** (database ledger), which are not Stellar keys; that does not create chain custody.
- Any future custodial product requires a new ADR, legal review, and explicit product flag—**not** a silent expansion of wallet binding.

## Consequences

- Support docs emphasise seed safety and that Quoin/Qyou cannot recover lost external wallets.
- Reward design (ADR 0003) should not assume the platform can move user on-chain funds unilaterally.
- Engineering continues to treat `publicKey` as an identity factor, not a funding source under platform control.

## Compliance note

Non-custodial linking reduces—but does not eliminate—regulatory scope. Token-like rewards still need ADR 0004 before any user-facing value that resembles a digital asset is enabled.
