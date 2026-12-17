# Settlement lifecycle, fees, trustlines and asset issuance

Covers #1513 to #1516. Nothing here submits to the network yet.

## State machine (#1513)

`rewards/settlement-state.ts` holds the only transition table.

| From        | Allowed next                     |
| ----------- | -------------------------------- |
| `pending`   | `submitted`, `failed`, `expired` |
| `submitted` | `confirmed`, `failed`, `expired` |
| `confirmed` | none                             |
| `failed`    | none                             |
| `expired`   | none                             |

A retry creates a new settlement; a finished one is never reopened.

## Fee bumps (#1514)

A transaction stuck because of a low fee is wrapped in a fee-bump transaction. Replacing a
queued transaction needs at least ten times its fee, so each step is multiplied by ten and
capped by a configured ceiling (`rewards/fee-bump.ts`). The fee actually charged, read from
the result, is stored on the settlement.

## Trustline preflight (#1515)

Before paying an issued asset, load the recipient account (`rewards/payout-route.ts`):

| Situation                                | Route             |
| ---------------------------------------- | ----------------- |
| trustline present and authorised         | payment           |
| no trustline, claimable balances allowed | claimable balance |
| no trustline, not allowed                | deferred          |
| account does not exist                   | deferred          |

A claimable balance locks a 0.5 XLM reserve per claimant on the distributor. Whether it is
allowed is ADR 8 (#1455). A deferred payout is shown to the user as waiting, with the reason.

## Asset issuance (#1516)

The testnet setup script needs the SDK package (#1480, #1481), so it is not included. It must:

1. Create an issuer and a distributor account.
2. Set issuer flags as ADR 4 (#1451) decides: `AUTH_REQUIRED`, `AUTH_REVOCABLE`,
   `AUTH_CLAWBACK_ENABLED`. Clawback needs revocable, and must be set before any trustline.
3. Open the distributor trustline, authorise it, and issue the initial supply.

### Mainnet runbook

1. Two operators, each with their own signer; no key on a shared machine.
2. Record the supply cap in the ADR. Issue only that amount.
3. Set the issuer master weight to 0 once supply and flags are final. **This cannot be undone**
   and also ends the ability to authorise or claw back, so decide the flags first.
4. Publish the issuer address and cap, and verify both on an explorer.
