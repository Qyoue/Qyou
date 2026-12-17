# Wallet linking: status endpoint and web flows

Design for #1501 to #1504. No wallet model, endpoint or page exists yet; they depend on the
link model and challenge endpoints (#1494 to #1497). The wallet is always optional.

## Status endpoint (#1501)

`GET /wallet/status`, session-authenticated, returns only the caller's own wallet.

| Field       | Type                                | Notes                                  |
| ----------- | ----------------------------------- | -------------------------------------- |
| `linked`    | boolean                             |                                        |
| `publicKey` | `G...` or null                      | never a secret key                     |
| `funded`    | boolean or null                     | null when Horizon cannot be reached    |
| `trustline` | `present`, `missing` or `unknown`   |                                        |
| `balances`  | list of `{ asset, amount: string }` | decimal strings, seven places          |

The response is a zod schema in the API, following `apps/api/src/common/zod`. A Horizon failure
is reported as unknown, never as missing.

## Settings page (#1502)

- States: not linked, linking, linked, unlink confirmation, error.
- Copy says that Qyou works fully without a wallet.
- Dialogs use `role="dialog"` with a labelled title, trap focus, close on Escape and return
  focus to the opener.
- Unlinking requires re-authentication (#1498).

## Wallet kit (#1503)

- Detect Freighter, xBull and Albedo inside effects only, so server rendering never touches
  `window`.
- States to show: no extension found (with install links), request rejected by the user,
  locked wallet, wrong network.
- The kit is loaded only on the settings page. Adding it needs a new dependency and a CSP
  review.

## Manual public key (#1504)

1. The user pastes a `G...` key. `apps/web/src/lib/stellar-public-key.ts` checks the version
   byte and checksum before anything is sent.
2. The user requests a challenge (#1495) and signs it with their own tool.
3. The user pastes the signature; the server verifies it with `Keypair.verify` (#1496).

The page never asks for a secret key, and rejects one if pasted.
