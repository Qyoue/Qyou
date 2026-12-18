# Proposal / ADR Draft: Stellar Rewards — Go / No-Go Criteria (D-060)

- **Status:** Proposed (draft for maintainer review; see [DECISIONS.md](../DECISIONS.md) for `D-001`–`D-059`)
- **Date:** 2026-12-18
- **Issue:** [#1448](https://github.com/Qyoue/Qyou/issues/1448)
- **Decision Owner:** Core Product & Protocol Maintainers (`Qyoue/Qyou` maintainers / `devdeen213` — confirm final `D-060` entry and merge in `DECISIONS.md`)

## Explicit Launch Statement

**Qyou launches without Stellar rewards.** Phase 6 Stellar rewards remain an unshipped option gated behind the go/no-go criteria below; core marketplace flows do not depend on token or on-chain reward incentives.

## User Problem

Rewards are only justified if they solve a concrete marketplace failure mode rather than subsidizing unengaged traffic:

- **Repeat reporting & verification drop-off:** Users or queue buddies may stop submitting timely wait-time updates or completing fulfillment checks after initial novelty fades.
- **Cold-start liquidity gaps:** Specific locations or off-peak hours may lack enough active assistants to return timely quotes.

If organic UX, reputation, and direct quote/payment flows already sustain completion and repeat usage, rewards solve no real user problem.

## Success Metric (Go Criteria)

Advance from evaluation to a scoped pilot **only if all** of the following hold over a measured window:

1. **Retention gap:** A cohort with verified fulfillment/reporting deficits shows a statistically meaningful lift in 30-day repeat activity versus control without inflating Sybil/duplicate claims.
2. **Unit-economics headroom:** Reward cost per completed task stays strictly below net platform take-rate / contribution margin after fraud write-offs.
3. **Low abuse rate:** Automated anomaly checks and manual audits keep invalid/farmed reward claims below an agreed threshold (e.g., less than 2% of payouts).

## Kill Criterion (No-Go / Sunset Criteria)

Do **not** ship rewards—or immediately pause/sunset a pilot—if **any** of the following occur:

- **Sybil / farming dominates:** Reward claims outpace organic marketplace completions or require heavy manual KYC/friction that hurts normal users.
- **Margin erosion:** Incentives fail to self-fund or push unit economics negative past the agreed evaluation window.
- **Reliability / scope drag:** Stellar reward maintenance delays core marketplace reliability, dispute resolution, or compliance work.

## Decision Owner & Sign-Off

- **Who decides:** The Decision Owner listed above, based on a written metrics review at the end of the evaluation window (no unilateral merges without sign-off).
- **Follow-up:** If accepted, maintainers can copy the decision into [DECISIONS.md](../DECISIONS.md) as `D-060`.
