CREATE TYPE "DirectMessagePolicy" AS ENUM ('ANYONE', 'FOLLOWERS', 'MUTUAL');
ALTER TABLE "Identity" ADD COLUMN "directMessagePolicy" "DirectMessagePolicy" NOT NULL DEFAULT 'FOLLOWERS';
