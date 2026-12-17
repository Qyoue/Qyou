# Receipt verification, receipt UI, privacy and cost

Covers #1525 to #1528. Anchoring itself (#1522 to #1524) is not implemented.

## Verification endpoint (#1525)

`GET /bookings/:id/receipt/verification`, owner only (404 for anyone else). Recompute the
receipt hash from stored data, rebuild the root with the stored proof and compare with the
on-chain value (`rewards/verification.ts`). If Horizon cannot be reached the result is
`unavailable`, never `mismatch`.

## Booking page (#1526)

A receipt section renders only when anchoring is enabled **and** this booking is anchored. It
shows the status, an explorer link and the permanent-record notice. Bookings do not exist yet.

## Privacy checklist (#1527)

Needs a named reviewer before anchoring is enabled.

- [ ] Only a hash or Merkle root goes on chain.
- [ ] The hashed receipt holds no name, contact detail, location, amount or free text.
- [ ] Each receipt has a random salt, so it cannot be guessed from public facts.
- [ ] Transaction timing does not reveal individual bookings (daily batching).
- [ ] Source accounts are Qyou's, never a user's.
- [ ] Users see that the record is permanent before it is created.
- [ ] Erasing the salt and receipt is part of account deletion.

Reviewer: ______ Date: ______

## Cost model per 1,000 bookings (#1528)

Base fee 100 stroops (0.00001 XLM) per operation; base reserve 0.5 XLM. Fees rise under
network load, so these are floors.

| Method                   | Transactions | Fees (XLM) | Reserve locked (XLM) |
| ------------------------ | ------------ | ---------- | -------------------- |
| memo per booking         | 1,000        | 0.01       | 0                    |
| `manageData` per booking | 1,000        | 0.01       | 500                  |
| daily Merkle root        | about 30     | 0.0003     | 0.5 if reused entry  |

The daily root assumes 1,000 bookings a month.

### When to turn anchoring off

- the observed fee per transaction exceeds 100 times the base fee for a day, or
- monthly fees exceed the budget set by the owner, or
- the source account holds less than 30 days of fees and reserve.
