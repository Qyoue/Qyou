# ADR 0001: What is rewarded

- **Status:** Accepted (implementation gated on audited domain events)
- **Date:** 2026-12-18
- **Issue:** #1449
- **Deciders:** Product, Engineering, Risk

## Context

The product domain is expected to include **Booking**, **WaitReport**, and **VirtualQueueTicket**. Those concepts are **not yet implemented** as first-class, audited events in the codebase. Without stable domain events, any on-chain or points reward trigger would either be invented from UI actions (easy to game) or blocked forever.

This ADR lists candidate reward triggers, analyses abuse for each, and restricts the **in-scope** set to triggers that can be backed by implemented, audited server-side events only.

## Decision drivers

- Rewards must not create circular economies of fake activity.
- Only server-authoritative state transitions are eligible (not client “I clicked done”).
- Prefer triggers that already require multi-party confirmation or measurable cost.
- Keep the initial surface small; expand after domain models land and are audited.

## Candidate triggers

### 1. Booking completed

| Item | Detail |
|------|--------|
| **Intent** | Reward a guest (and optionally a venue) when a booking reaches a terminal *completed* state. |
| **Required event** | `booking.completed` emitted only after both sides confirm attendance / service delivered, or after an unambiguous terminal workflow (checked-in + no-show window elapsed with staff confirmation). |
| **Abuse vectors** | Self-bookings across colluding accounts; rapid create→complete without real attendance; venue staff completing phantom bookings; refunds after reward payout. |
| **Mitigations** | Unique constraint (one reward per booking id); cooldown per user–venue pair; require payment or deposit settlement before complete; claw back / reverse points if booking is refunded or disputed within N days; rate-limit completes per venue. |
| **In scope now?** | **No** — Booking domain not implemented / not audited. |

### 2. Review left

| Item | Detail |
|------|--------|
| **Intent** | Reward a verified patron for leaving a review after a completed booking. |
| **Required event** | `review.created` only when linked to a completed booking and author matches the booker. |
| **Abuse vectors** | Review farms; low-effort spam; multiple reviews via account rotation; reviews without patronage. |
| **Mitigations** | One review reward per booking; minimum content / rating rules are product policy not reward policy; delay reward until review passes moderation; no reward for edited-away content if moderation deletes it. |
| **In scope now?** | **No** — depends on Booking + Review models and moderation pipeline. |

### 3. Wait report accepted

| Item | Detail |
|------|--------|
| **Intent** | Reward users who submit accurate wait-time / queue reports that are accepted by the system or venue. |
| **Required event** | `wait_report.accepted` after validation (e.g. corroborated by other reports, staff acceptance, or sensor data)—not on raw submit. |
| **Abuse vectors** | Flooding false reports; Sybil accounts around a venue; accepting own reports. |
| **Mitigations** | Reward only on **accepted** state; stake or reputation threshold before eligibility; geographic / time proximity checks; diminishing returns for repeated reports at the same venue in a window. |
| **In scope now?** | **No** — WaitReport domain not implemented / not audited. |

### 4. Referral (successful)

| Item | Detail |
|------|--------|
| **Intent** | Reward an existing user when a referred user completes a meaningful activation milestone (not mere signup). |
| **Required event** | `referral.qualified` when the invitee reaches a defined activation event (e.g. first completed booking or first verified wait participation)—signup alone is insufficient. |
| **Abuse vectors** | Self-referrals; device / payment instrument farms; incentive-only accounts that never use the product. |
| **Mitigations** | Bind referral to durable identity signals (verified phone/email, wallet binding); block same KYC/payment instrument; qualify only after activation event; cap referrals per period; graph checks for dense clusters. |
| **In scope now?** | **No** as a paid reward — referral *tracking* may exist later, but payout requires an audited activation event that does not exist yet. |

### 5. (Out of list) Wallet linked / login only

Explicitly **not** rewarded. Linking a Stellar key or signing a login challenge is authentication, not value creation. Rewarding it subsidises Sybil farms.

## Decision

1. **Publish the trigger catalogue above** (this ADR) as the product reference.
2. **In-scope for engineering work right now:** *none* of the four payout triggers, until the corresponding domain events are implemented and pass an internal audit checklist (event schema, idempotency key, actor authentication, reverse/clawback path).
3. **When a domain event is audited**, enable its trigger behind the same feature flag as the rewards programme (see ADR 0004), with the mitigations in this document as acceptance criteria for the rewards worker.
4. Any new trigger requires an ADR amendment with abuse analysis before code ships.

## Audit checklist (per trigger, before enablement)

- [ ] Event is emitted only from trusted server code paths
- [ ] Idempotency key = stable domain id (booking id, review id, …)
- [ ] Actor authorization verified
- [ ] Reverse path defined (refund, dispute, moderation removal)
- [ ] Rate limits and anti-Sybil controls documented and tested
- [ ] Feature flag default **off** in production until ADR 0004 is cleared

## Consequences

- Product can communicate a clear rewards story without implementing payouts prematurely.
- Engineering avoids building a points ledger against unstable domain models.
- Growth experiments that need “something to earn” must use non-monetary UX (badges, progress) until triggers are unlocked.

## References

- Domain placeholders: Booking, WaitReport, VirtualQueueTicket (not yet implemented)
- ADR 0003 (asset), ADR 0004 (legal gate)
