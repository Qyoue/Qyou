# Receipt format and anchoring

## Canonical receipt, version 1 (#1523)

Fields: `v`, `bookingRef` (random, not the database id), `completedAt` (UTC date),
`categoryId`, `salt` (32 random bytes, hex). No names, contact details, location or amounts.

Canonical form: JSON with keys sorted and no whitespace. The hash is SHA-256 of its UTF-8
bytes (`rewards/receipt.ts`). A format change gets a new `v`.

## Anchoring (#1524)

| Method                  | Per 1,000 receipts          | Notes                              |
| ----------------------- | --------------------------- | ---------------------------------- |
| memo, one tx each       | 1,000 tx, about 0.01 XLM    | exposes volume and timing          |
| `manageData`, one each  | plus about 500 XLM reserved | reserve returns on delete          |
| Merkle root, one per day| about 30 tx per month       | chosen; needs a stored proof       |

`rewards/merkle.ts` builds the root. Submitting it with `manageData` or a memo needs the SDK
package (#1480) and has not been tried on testnet.

## Cost conversions (#1521)

Money stays in integer kobo, points are integers and on-chain amounts are integer stroops
(1 unit = 10,000,000 stroops). `rewards/amounts.ts` uses `bigint` only and rounds down.
