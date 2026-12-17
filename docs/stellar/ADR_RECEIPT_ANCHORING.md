# ADR: anchoring completion receipts on chain

Status: proposed (#1522). The maintainer decides.

## Question

Should Qyou publish a hash of each completed booking's receipt to Stellar?

## Options

1. **None.** Receipts live in the database, protected by the existing immutable audit rows.
2. **One transaction per booking** with the hash in a memo.
3. **Daily Merkle root**: one transaction per day covering all receipts.

## Decision

Do not anchor at launch. If a partner or dispute process asks for independent proof, use
option 3, disabled by default.

Anchoring only proves that a record existed at a time and was not changed since. It does not
prove the service happened. Today no user or partner needs that proof, and it adds a permanent
public record, key management and cost.

## Privacy analysis

- Only a SHA-256 hash (or Merkle root) goes on chain: no names, ids, addresses, places, amounts
  or free text.
- A hash of guessable fields could be matched by trial. The receipt therefore includes a random
  32-byte salt kept off chain.
- One transaction per booking exposes volume and timing; a daily root hides both within a day.
- On-chain data cannot be erased. Deleting the salt and receipt leaves a hash that no longer
  links to anyone.

## Consequences

The format and tree below are ready if the decision changes.
