BEGIN;

-- CreateEnum
CREATE TYPE "IdentityKind" AS ENUM ('ACADEMIC', 'COMMUNITY');

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "activeKind" "IdentityKind" NOT NULL DEFAULT 'COMMUNITY',
ADD COLUMN     "identityRevision" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Identity" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
    "accountId" TEXT NOT NULL,
    "kind" "IdentityKind" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Identity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicProfile" (
    "identityId" TEXT NOT NULL,
    "name" TEXT,
    "bio" TEXT NOT NULL DEFAULT '',
    "institution" TEXT NOT NULL DEFAULT '',
    "field" TEXT NOT NULL DEFAULT '',
    "orcid" TEXT,

    CONSTRAINT "AcademicProfile_pkey" PRIMARY KEY ("identityId")
);

-- CreateTable
CREATE TABLE "CommunityProfile" (
    "identityId" TEXT NOT NULL,
    "nickname" TEXT,
    "bio" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "CommunityProfile_pkey" PRIMARY KEY ("identityId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Identity_accountId_kind_key" ON "Identity"("accountId", "kind");

-- AddForeignKey
ALTER TABLE "Identity" ADD CONSTRAINT "Identity_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicProfile" ADD CONSTRAINT "AcademicProfile_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityProfile" ADD CONSTRAINT "CommunityProfile_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Create both slots and their profile records inside the account insert transaction.
CREATE FUNCTION provision_account_identities(account_key text) RETURNS void
LANGUAGE sql AS $$
  WITH slots AS (
    INSERT INTO "Identity" ("accountId", "kind")
    VALUES (account_key, 'ACADEMIC'), (account_key, 'COMMUNITY')
    ON CONFLICT ("accountId", "kind") DO UPDATE SET "kind" = EXCLUDED."kind"
    RETURNING "id", "kind"
  ), academic AS (
    INSERT INTO "AcademicProfile" ("identityId")
    SELECT "id" FROM slots WHERE "kind" = 'ACADEMIC'
    ON CONFLICT DO NOTHING
  )
  INSERT INTO "CommunityProfile" ("identityId")
  SELECT "id" FROM slots WHERE "kind" = 'COMMUNITY'
  ON CONFLICT DO NOTHING;
$$;

CREATE FUNCTION after_account_insert() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM provision_account_identities(NEW."id");
  RETURN NEW;
END;
$$;

CREATE TRIGGER account_provisions_identities
AFTER INSERT ON "Account"
FOR EACH ROW EXECUTE FUNCTION after_account_insert();

SELECT provision_account_identities("id") FROM "Account";
COMMIT;
