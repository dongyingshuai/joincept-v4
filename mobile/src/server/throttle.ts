import type { Prisma } from "@/generated/prisma/client";
import { RequestError } from "@/server/http";

const limits = {
  publish: 12,
  participate: 60,
  profile: 8,
  reports: 8,
  import: 8,
  discovery: 100,
} as const;

type Category = keyof typeof limits;

const categories: Partial<Record<string, Category>> = {
  "posts/save": "publish",
  "groups/create": "publish",
  "groups/edit": "participate",
  "groups/posts": "publish",
  "posts/comment": "participate",
  "comments/like": "participate",
  "posts/like": "participate",
  "papers/bookmark": "participate",
  "papers/like": "participate",
  "discovery/visit": "discovery",
  "discovery/preference": "profile",
  "notifications/preferences": "profile",
  "profiles/follow": "participate",
  "profiles/connection-privacy": "profile",
  "papers/comment": "participate",
  "groups/comments": "participate",
  "groups/chat": "participate",
  "groups/chat-settings": "participate",
  "groups/invite": "participate",
  "messages/send": "participate",
  "messages/preferences": "participate",
  "messages/conversation": "participate",
  "messages/clear": "participate",
  "profiles/edit": "profile",
  "reports/create": "reports",
  "papers/import": "import",
};

export async function enforceWriteLimit(tx: Prisma.TransactionClient, accountId: string, command: string) {
  if (!Object.hasOwn(categories, command)) return;
  const category = categories[command]!;
  const limit = limits[category];
  const count = await tx.$executeRaw`
    INSERT INTO "ActionThrottle" ("accountId", "category", "windowStart", "count")
    VALUES (${accountId}, ${category}, date_trunc('minute', statement_timestamp() AT TIME ZONE 'UTC'), 1)
    ON CONFLICT ("accountId", "category") DO UPDATE
    SET "windowStart" = EXCLUDED."windowStart", "count" = CASE
      WHEN "ActionThrottle"."windowStart" < EXCLUDED."windowStart" THEN 1
      ELSE "ActionThrottle"."count" + 1
    END
    WHERE "ActionThrottle"."windowStart" < EXCLUDED."windowStart" OR "ActionThrottle"."count" < ${limit}
  `;
  if (!count) throw new RequestError(429, "rate_limited");
}
