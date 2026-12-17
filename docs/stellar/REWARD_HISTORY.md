# Reversals, reward history and notifications

Design for #1517 to #1520. The ledger (#1473), outbox (#1458) and history endpoint do not exist
yet.

## Reversal and clawback (#1517)

- The ledger is append-only. A reversal is a new entry with the negated amount that points at the
  original (`rewards/reversal.ts`); an entry is reversed at most once.
- A disputed booking holds unsettled rewards; a refund reverses them.
- Already settled rewards are clawed back on chain **only** if the asset was issued with clawback
  enabled. Otherwise the reversal stays off chain and offsets future rewards.

## History API (#1518)

`GET /rewards/history?cursor=&limit=`, session-authenticated. The user id comes from the
session, never from the request. Ordered by `(createdAt, id)` descending; the cursor encodes
that pair (`rewards/history-cursor.ts`). Limit defaults to 20, maximum 100.

## Web page (#1519)

States: loading, empty, error with retry, and a list. Each settled row links to the explorer
using `apps/web/src/lib/stellar-explorer.ts`, which follows the configured network.

## Email (#1520)

Sent through the outbox (D-020 explains why the current mail path has none). The template
(`rewards/reward-email.ts`) takes points and a shortened address only, and nothing is sent to a
user who unsubscribed.
