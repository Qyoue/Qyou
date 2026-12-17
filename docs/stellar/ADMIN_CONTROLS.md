# Admin permissions, signer changes, redaction and farming controls

Covers #1533 to #1536. There is no rewards admin API yet.

## Permissions and audit (#1533)

New permissions, checked by the existing role guards and each writing an audit row:

| Permission                   | Actions                      |
| ---------------------------- | ---------------------------- |
| `rewards.rules.write`        | create, edit, disable a rule |
| `rewards.killswitch.write`   | pause and resume settlement  |
| `rewards.settlement.requeue` | requeue a failed settlement  |

`rewards/permissions.ts` lists them. None is granted by default.

## Changing the distributor signer set (#1534)

No single key may change signers: give each operator weight 1 and set the high threshold to 2.

1. Operator A builds the `set_options` transaction with a short timebound and signs it.
2. A sends the XDR to operator B over a separate channel.
3. B decodes it, checks every signer, weight and threshold, then signs and submits.
4. Both record the transaction hash and confirm the account on an explorer.

Never remove a signer before its replacement is confirmed to sign. Signing tooling needs the SDK
package and is not included.

## Log redaction (#1535)

`rewards/redact.ts` removes `S...` seeds and long base64 runs (XDR envelopes and signatures).
It is not yet wired into the API logger; that belongs with the first code that handles keys.

## Farming controls (#1536)

Rules proposed for ADR 2 (#1449), implemented in `rewards/farming.ts`:

- no reward when customer and assistant are the same account or share a wallet;
- no reward when two accounts have been each other's customer within 30 days (a ring of two);
- longer rings and duplicate accounts need the booking data and stay open.
