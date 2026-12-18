# ADR 0003: Reward asset (XLM, issued asset, or off-chain points)

- **Status:** Accepted
- **Date:** 2026-12-18
- **Issue:** #1451
- **Deciders:** Product, Engineering, Finance/Risk

## Context

We need a unit of account for loyalty rewards. Currency in the product is **NGN/kobo** for real-world pricing; Stellar is available for identity and optional future value transfer. Choices differ on trustlines, regulatory classification, supply policy, and clawback.

## Options

### 1. Native XLM

| Dimension | Assessment |
|-----------|------------|
| **Mechanics** | Pay rewards as XLM from a hot/operating account. No trustline required for the recipient. |
| **Supply** | Cannot mint XLM; must acquire on market → treasury cost and volatility. |
| **Clawback** | Not available on native balances. |
| **Regulation** | Transfer of crypto-assets may attract VASP / securities analysis depending on jurisdiction and marketing. |
| **UX** | User needs a Stellar account; balance visible in any wallet. |

### 2. Issued Stellar asset (e.g. `REWARD:G…`)

| Dimension | Assessment |
|-----------|------------|
| **Mechanics** | Platform is issuer (or uses a controlled issuer). Recipients must **establish a trustline** before receiving. |
| **Supply** | Mint/burn under issuer control; can set a soft or hard cap in policy. |
| **Clawback** | Possible if the asset is issued with clawback enabled (SEP and account flags); useful for fraud reversal, sensitive for user trust. |
| **Regulation** | Higher risk of being classified as a token / virtual asset; marketing as “earn tokens” increases scrutiny. |
| **UX** | Trustline friction; wallet must support the asset code. |

### 3. Off-chain points (baseline)

| Dimension | Assessment |
|-----------|------------|
| **Mechanics** | Integer (or fixed-decimal) balance in the application database; ledger entries for credit/debit with idempotency keys. |
| **Supply** | Fully policy-controlled; caps and expiry are application rules. |
| **Clawback** | Straightforward reverse journal entries tied to domain events (refund, abuse). |
| **Regulation** | Generally treated as a **loyalty points** programme if: not sold as investment, not freely transferable outside the app, redeemable only for clearly defined in-app benefits, and not marketed as a crypto-asset. **Still requires legal confirmation (ADR 0004).** |
| **UX** | No wallet required to *earn*; optional wallet link for identity (ADR 0002). |

## Decision

**Baseline: Option 3 — off-chain points.**

1. Implement a points ledger (credits/debits, idempotent event ids, balances) behind a feature flag defaulting to **off**.
2. Do **not** mint or distribute XLM or a custom issued asset as rewards until ADR 0004 is resolved **and** a follow-up ADR explicitly selects an on-chain path.
3. If on-chain redemption is desired later, prefer a **claim** flow (user signs, platform pays) over custodial pushes; trustline and clawback flags must be decided in that follow-up ADR.
4. Points are **not** user-withdrawable to cash or external markets in v1; redemption catalogue is in-app only (subject to legal).

## Trade-off summary

| | XLM | Issued asset | Off-chain points |
|--|-----|--------------|------------------|
| Trustline | No | Yes | N/A |
| Supply control | No | Yes | Yes |
| Clawback | No | Optional | Yes (ledger) |
| Regulatory surface | High | High | Lower (still review) |
| Dependency on wallet | High | High | Optional |
| Fits ADR 0002 non-custodial default | Awkward for automated payout | Awkward | Natural |

## Consequences

- Engineering can design triggers (ADR 0001) against a simple ledger API.
- Finance avoids holding a floating XLM inventory for rewards.
- Marketing language must say “points”, not “tokens” or “coins”, until legal says otherwise.
