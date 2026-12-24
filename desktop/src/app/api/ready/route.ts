import { auth } from "@/server/auth";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    auth();
    const [check] = await db().$queryRaw<{ ready: boolean }[]>`
      SELECT to_regclass('"Account"') IS NOT NULL
         AND to_regclass('"Notification"') IS NOT NULL
         AND to_regclass('"MediaAsset"') IS NOT NULL
         AND to_regclass('"AuthRateLimit"') IS NOT NULL
         AND to_regclass('"ActionThrottle"') IS NOT NULL
         AND to_regclass('"DiscoveryVisit"') IS NOT NULL
         AND to_regclass('"PaperBookmark"') IS NOT NULL
         AND (SELECT COUNT(*) FROM pg_attribute WHERE attrelid = to_regclass('"Notification"')
           AND attname IN ('directMessageId', 'paperCommentId', 'postCommentId', 'groupPostCommentId') AND NOT attisdropped) = 4 AS "ready"
    `;
    if (check.ready) return Response.json({ status: "ready" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    // Database and authentication configuration details remain internal.
  }
  return Response.json({ status: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
