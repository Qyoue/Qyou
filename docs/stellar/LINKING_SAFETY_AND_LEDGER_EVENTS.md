# Linking safety, retention and ledger events

Design for #1505 to #1508. The link model, outbox and ledger tables do not exist yet
(#1458, #1473, #1494).

## Browser test for linking (#1505)

A test in `apps/e2e` against local Quickstart (#1492):

1. Register and verify a customer with the existing helpers.
2. Derive a fixed test keypair from a seed kept in the test file. It is a throwaway testnet key.
3. Enter the public key, sign the challenge in the test, submit, and expect the linked state.
4. Run an axe check on the settings page, linked and unlinked.

## Abuse detection (#1506)

- A unique constraint on the public key: one key links to one account at a time.
- Velocity rules (`rewards/link-velocity.ts`): flag an account with more than 3 link or unlink
  actions in 24 hours, or a key used by more than 2 accounts in 30 days.
- A flag does not block silently; it is listed for admins and audited.

## Retention and erasure (#1507)

| Data                  | Kept                      | On account deletion                       |
| --------------------- | ------------------------- | ----------------------------------------- |
| Wallet link           | while linked              | deleted                                   |
| Link and unlink audit | 12 months                 | user id replaced by a tombstone           |
| Reward ledger         | as required for accounts  | kept, without a link to the person        |
| On-chain transactions | permanent                 | **cannot be erased**                      |

The permanence of on-chain history is shown before the first link.

## Ledger entries from events (#1508)

The consumer handles each event once per rule, keyed by `(eventId, ruleId)`
(`rewards/ledger-from-event.ts`). The ledger table needs a unique index on that pair, and the
entry and its audit row are written in one database transaction.
