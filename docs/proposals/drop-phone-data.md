# Proposal: delete stored phone data (NOT APPROVED, NOT APPLIED)

Phone verification is no longer part of the product (D-057). The application has already stopped reading and writing
every structure below, so this change is optional cleanup and can wait. SQL: [`drop-phone-data.sql`](drop-phone-data.sql).

## What would be affected

| Object                                                                                                                                                           | What it holds                                                     | Effect                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------- |
| Table `phone_verification_tokens` (primary key, indexes on `(profileId, createdAt)` and `expiresAt`, foreign key to `assistant_profiles`, check `attempts >= 0`) | One row per code: phone number, HMAC of the code, attempts, times | **Dropped with all rows**     |
| `assistant_private_details."phoneE164"`                                                                                                                          | Applicant's phone number (personal data)                          | **Column and values dropped** |
| `assistant_private_details."phoneVerifiedAt"`                                                                                                                    | When the number was verified                                      | **Column and values dropped** |
| Index `assistant_private_details_verified_phone_key`                                                                                                             | One verified number per assistant                                 | Dropped                       |
| Checks `..._phone_format`, `..._verified_needs_phone`                                                                                                            | Format and consistency                                            | Dropped                       |

Not touched: `assistant_private_details` rows and `legalName`, accounts, applications, identity checks, requests, quotes.

**Records in the local databases (counted 2026-11-29):** `qyou` and `qyou_test` each hold 0 phone numbers, 0 verification
timestamps and 0 code rows. The repository has no production deployment. Before applying anywhere else, run:

```sql
SELECT count("phoneE164") AS numbers, count("phoneVerifiedAt") AS verified FROM assistant_private_details;
SELECT count(*) AS codes FROM phone_verification_tokens;
```

## Kept on purpose

- **`audit_logs`** may hold `assistant.phone.*` actions whose metadata includes the last four digits. The audit log is
  append-only; this proposal does not rewrite it.
- **`rate_limit_counters`** keys are SHA-256 hashes, so old SMS counters cannot be told apart from others. A hash of a phone
  number is guessable by brute force. If wanted, a separate approval could delete all counter rows older than a day (every
  window is one hour or less). Not part of this SQL.

## Existing accounts and applications

No change in behaviour: nothing reads these structures. Approved assistants stay eligible; drafts and submitted
applications continue without a phone number.

## Reversibility, backup and order

- **Irreversible** without a backup. Recreating the columns would not bring the values back.
- If the data exists anywhere: first decide whether it may be kept at all (it no longer has a purpose, which is itself a
  data-protection reason to delete it, backups included). If a short-lived safety copy is required:
  `pg_dump --data-only --table=phone_verification_tokens --table=assistant_private_details "$URL" > phone-backup.sql`,
  stored encrypted with a deletion date. (This also copies legal names.)
- Deploy the application **before** the migration. Rolling the application back to a pre-D-057 version is unsafe either
  way: the old code would treat assistants approved without a phone as ineligible, and after the drop it would not start
  querying correctly at all.

## If approved

1. Copy the SQL into `apps/api/prisma/migrations/<timestamp>_drop_phone_data/migration.sql`.
2. Remove the two deprecated fields, the `PhoneVerificationToken` model and its relation from `schema.prisma`.
3. Remove the table name from the truncate list in `apps/api/test/support/test-app.ts` and the legacy-data tests.
4. Run it on a clean database, then the full check.

**Verified 2026-11-29 on a throwaway Postgres 17 only:** all 7 migrations, then this SQL; `prisma migrate diff` against the
schema with those items removed reports no difference, and no phone column remains. The throwaway was then removed.
