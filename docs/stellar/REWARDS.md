# Rewards — User Explainer, Terms and Privacy Notice

## User-facing rewards explainer (#1570)

Qyou rewards are small XLM (Stellar Lumens) payments sent to your linked
Stellar wallet when you complete qualifying bookings. Here is how they work:

1. **Earn** — a reward is created when your booking status changes to
   `completed` and meets the eligibility criteria for the current reward program.
2. **Settle** — the reward is sent on-chain from the Qyou reward pool to your
   wallet address. This happens automatically, usually within a few minutes.
3. **Receive** — the XLM appears in your Stellar wallet. You can send, trade, or
   hold it like any other Stellar asset.

**Limits and eligibility:**
- Only accounts with a linked Stellar wallet address receive rewards.
- Each booking is eligible for at most one reward (duplicate events are
  deduplicated automatically).
- Reward amounts are set by the active reward program and may change.
- The rewards feature may be paused or discontinued; you will be notified in
  advance where possible.

## Terms

- Rewards have no guaranteed value and are not redeemable for cash by Qyou.
- XLM is a third-party asset; Qyou is not responsible for Stellar network
  availability, fees, or any change in XLM value.
- Qyou reserves the right to cancel rewards earned through fraudulent or
  manipulated bookings.

## Privacy notice for wallet data and on-chain permanence (#1571)

**What we store:** your Stellar public key (wallet address), linked at account
settings. We do not store or ever log your secret key.

**What goes on-chain:** your Stellar public key and the XLM amount of each
reward are recorded permanently on the Stellar blockchain as part of the
settlement transaction. On-chain data is public and cannot be deleted.

**Retention:** your wallet address is retained as long as your Qyou account
exists. You can unlink your wallet at any time; this stops future rewards but
does not affect already-confirmed on-chain transactions.

**No third-party sharing:** your wallet address is not sold or shared with
advertisers. It is shared with the Stellar network (the distributed ledger)
solely to execute the payment.

## Closing review gate (#1572)

Before the rewards feature is enabled in production (`STELLAR_REWARDS_ENABLED=true`),
the following sign-offs are required:

- [ ] External smart-contract audit completed and all findings resolved (see `AUDIT.md`).
- [ ] Privacy notice reviewed and approved by the designated data controller.
- [ ] Rewards explainer and terms reviewed by legal.
- [ ] Pre-launch preflight passes on the release branch (`pnpm stellar:preflight`).
- [ ] Product owner sign-off on reward amounts and eligibility criteria.
- [ ] Runbook reviewed by on-call team.

The rewards module remains disabled (`STELLAR_REWARDS_ENABLED=false`) until
all boxes are checked and this list is updated with dates and names.
