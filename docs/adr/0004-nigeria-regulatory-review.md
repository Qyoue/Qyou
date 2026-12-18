# ADR 0004: Legal and regulatory review for token-like rewards (Nigeria and target markets)

- **Status:** Blocked — **feature stays flag-off** until resolved
- **Date:** 2026-12-18
- **Issue:** #1452
- **Deciders:** Legal/Compliance (pending), Product, Engineering

## Context

Product commercial currency is **NGN/kobo**. Any scheme that awards digital value (points, XLM, or an issued asset) can intersect:

- **Nigeria:** CBN rules on payments and virtual assets; SEC Nigeria guidance on digital assets; consumer-protection and anti-money-laundering expectations for platforms that store value or facilitate transfer.
- **Other target markets:** local e-money / VASP / loyalty-programme rules where the product launches.

Engineering must not enable user-visible earning or redemption of rewards that could be construed as token-like until the legal position is recorded.

This ADR does **not** constitute legal advice. It records the **process gate** and the current **blocker**.

## Decision

1. **Legal opinion status:** **Not obtained.**  
   Recorded blocker: *No written external or in-house counsel opinion is on file covering loyalty points and/or Stellar-based rewards for Nigeria (and listed target markets).*

2. **Feature flag:** All rewards programme surfaces remain **disabled** in production (`REWARDS_PROGRAMME_ENABLED=false` or equivalent).  
   - No user-facing “earn points/tokens” copy in production.  
   - No production credits to points balances.  
   - No on-chain reward disbursement.

3. **Exit criteria for this blocker:**
   - [ ] Written legal opinion (or explicit internal counsel memo) addressing at minimum:
     - Classification of off-chain points as loyalty vs e-money / virtual asset under Nigerian law
     - Whether on-chain XLM or issued-asset rewards would require licences or registrations
     - Marketing constraints (words that must not be used)
     - AML/KYC thresholds if any value becomes transferable or redeemable for fiat-equivalent benefits
     - Named target markets beyond Nigeria, each marked in-scope or out-of-scope
   - [ ] Opinion stored in the compliance document store; link or reference id added to this ADR
   - [ ] Product amends ADR 0001 / 0003 if the opinion forbids or restricts a chosen path
   - [ ] Engineering enables the flag only after a release checklist sign-off citing this ADR update

4. **Until then:** Development of ledger **schema and flags** is allowed in non-production environments; production behaviour must no-op when the flag is off.

## Feature-flag contract

| Env var (proposed) | Default | Effect |
|--------------------|---------|--------|
| `REWARDS_PROGRAMME_ENABLED` | `false` | Master switch for earn/redeem APIs and UI |
| `REWARDS_ONCHAIN_ENABLED` | `false` | Nested switch; must remain false while asset = points only |

Code paths that credit balances or show earn CTAs **must** check the master flag server-side (not only hide UI).

## Consequences

- #1449–#1451 implementation work can proceed as design + flagged stubs, but **cannot** go live.
- Sales and growth must not promise token rewards in regulated markets listed as blocked.
- Updating this ADR from “Blocked” to “Accepted” requires the opinion reference—not only an engineering judgement.

## Opinion reference

| Field | Value |
|-------|--------|
| Status | **not obtained** |
| Counsel | — |
| Document id | — |
| Date | — |
| Markets covered | — |

*When obtained, replace this table and set Status to Accepted (or Accepted with restrictions).*
