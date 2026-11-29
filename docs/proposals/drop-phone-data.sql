-- PROPOSAL ONLY. NOT APPLIED. DESTRUCTIVE AND IRREVERSIBLE WITHOUT A BACKUP. (D-057)
-- Deliberately kept outside apps/api/prisma/migrations so no migrate command can run it.
-- Needs the owner's explicit approval. See docs/proposals/drop-phone-data.md.

-- 1. One-time-code records: whole table (with its primary key, two indexes, foreign key and check).
DROP TABLE "phone_verification_tokens";

-- 2. "One verified number per assistant" rule.
DROP INDEX "assistant_private_details_verified_phone_key";

-- 3. The two phone columns and their checks. The table and "legalName" stay.
ALTER TABLE "assistant_private_details"
  DROP CONSTRAINT "assistant_private_details_verified_needs_phone",
  DROP CONSTRAINT "assistant_private_details_phone_format",
  DROP COLUMN "phoneVerifiedAt",
  DROP COLUMN "phoneE164";
