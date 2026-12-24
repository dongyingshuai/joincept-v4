import { z } from "zod";
import type { NotificationKind, Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { cursorFilter, pageWindow } from "@/server/pagination";
import { commentLink, groupRejectionSearch } from "@/lib/links";
import { db } from "@/server/db";
import { missing, read, resourceId, type Input } from "@/server/http";

export const notificationLabels = {
  POST_REPLY: "帖子收到回复", FOLLOW: "有人关注了你", PAPER_COMMENT: "已认领的论文有新评论",
  PAPER_REPLY: "你的论文评论有新回复", GROUP: "科研群组动态", MODERATION: "审核进展", DIRECT_MESSAGE: "收到私信",
  POST_LIKE: "帖子收到点赞",
} as const;
const paperKinds: NotificationKind[] = ["PAPER_COMMENT", "PAPER_REPLY"];
const categories: Record<"messages" | "comments" | "likes", {
  field: "notifyMessages" | "notifyComments" | "notifyLikes"; kinds: NotificationKind[];
}> = {
  messages: { field: "notifyMessages", kinds: ["DIRECT_MESSAGE", "GROUP"] },
  comments: { field: "notifyComments", kinds: ["POST_REPLY", ...paperKinds] },
  likes: { field: "notifyLikes", kinds: ["POST_LIKE"] },
};

export function notificationPreferences(actor: Actor) {
  return {
    identityId: actor.current.id, revision: actor.revision, kind: actor.current.kind,
    preferences: { messages: actor.profile.notifyMessages, comments: actor.profile.notifyComments, likes: actor.profile.notifyLikes },
  };
}

export async function setNotificationPreference(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { category, enabled } = read(z.object({
    category: z.enum(["messages", "comments", "likes"]), enabled: z.boolean(),
  }), input);
  await tx.identity.update({ where: { id: actor.current.id }, data: { [categories[category].field]: enabled } });
  return {};
}

export async function notify(tx: Prisma.TransactionClient, input: {
  eventId: string; recipients: string[]; kind: NotificationKind; targetPath: string;
  paperId?: string; groupId?: string; groupPostCommentId?: string; likedPostId?: string; queued?: boolean;
}) {
  if (!input.recipients.length) return;
  const preference = Object.values(categories).find(({ kinds }) => kinds.includes(input.kind))?.field;
  const muted = preference ? new Set((await tx.identity.findMany({
    where: { id: { in: input.recipients }, [preference]: false }, select: { id: true },
  })).map(({ id }) => id)) : new Set<string>();
  const now = new Date();
  await tx.notification.createMany({
    data: input.recipients.map((recipientId) => ({
      recipientId, eventId: input.eventId, kind: input.kind, targetPath: input.targetPath,
      paperId: input.paperId, groupId: input.groupId, deliveredAt: input.queued ? null : now,
      readAt: muted.has(recipientId) ? now : undefined,
      directMessageId: input.kind === "DIRECT_MESSAGE" ? input.eventId : undefined,
      paperCommentId: paperKinds.includes(input.kind) ? input.eventId : undefined,
      postCommentId: input.kind === "POST_REPLY" ? input.eventId : undefined,
      groupPostCommentId: input.groupPostCommentId,
      likedPostId: input.likedPostId,
    })),
    skipDuplicates: true,
  });
}

export async function dispatchPending() {
  return db().$executeRaw`
    WITH pending AS (
      SELECT n."id"
      FROM "Notification" n
      WHERE n."deliveredAt" IS NULL AND n."skippedAt" IS NULL AND n."paperId" IS NOT NULL
      ORDER BY n."createdAt"
      LIMIT 100
      FOR UPDATE SKIP LOCKED
    ), decisions AS (
      SELECT n."id", pref."mode" = 'SUMMARY' AS "summarized", NOT recipient."notifyComments" AS "muted",
        (c."id" IS NOT NULL AND COALESCE(pref."mode" <> 'MUTE', true) AND
         (n."kind" = 'PAPER_REPLY' OR EXISTS (
           SELECT 1 FROM "PaperClaim" claim WHERE claim."identityId" = n."recipientId"
              AND claim."paperId" = n."paperId" AND claim."status" = 'APPROVED'
        ))) AS "deliver"
      FROM pending
      JOIN "Notification" n USING ("id")
      JOIN "Identity" recipient ON recipient."id" = n."recipientId"
      LEFT JOIN "PaperComment" c ON c."id" = n."paperCommentId" AND c."paperId" = n."paperId" AND c."state" = 'VISIBLE'
      LEFT JOIN "NotificationPreference" pref ON pref."paperId" = n."paperId" AND pref."identityId" = n."recipientId"
    )
    UPDATE "Notification" n
    SET "deliveredAt" = CASE WHEN d."deliver" THEN now() ELSE NULL END,
      "skippedAt" = CASE WHEN NOT d."deliver" THEN now() ELSE NULL END,
      "readAt" = COALESCE(n."readAt", CASE WHEN d."muted" THEN now() ELSE NULL END),
      "summarized" = COALESCE(d."summarized", false)
    FROM decisions d WHERE d."id" = n."id"
  `;
}

export function backgroundDelivery() {
  return dispatchPending().catch(() => {
    console.error("Academic platform notification delivery will retry");
  });
}

function visibleNotifications(actor: Actor): Prisma.NotificationWhereInput {
  return {
    recipientId: actor.current.id, deliveredAt: { not: null }, skippedAt: null,
    OR: [
      { groupId: null, kind: { not: "GROUP" } },
      { groupId: null, kind: "GROUP", targetPath: "/inbox/invitations" },
      { group: { state: "VISIBLE", memberships: { some: { identityId: actor.current.id, status: "ACTIVE" } } } },
      { kind: "GROUP", targetPath: { endsWith: groupRejectionSearch }, group: { state: "VISIBLE", visibility: "APPLY" } },
    ],
    AND: [
      { OR: [{ kind: { not: "DIRECT_MESSAGE" } }, { directMessage: { recipientId: actor.current.id, state: "VISIBLE", clearedForRecipient: false } }] },
      { OR: [{ kind: { notIn: paperKinds } }, { paperComment: { state: "VISIBLE" } }] },
      { OR: [{ kind: { not: "POST_REPLY" } }, { postComment: { state: "VISIBLE", post: { state: "VISIBLE" } } }] },
      { OR: [{ kind: { not: "POST_LIKE" } }, { likedPost: { state: "VISIBLE" } }] },
      { OR: [
        { kind: { not: "GROUP" } },
        { targetPath: { not: { contains: "/posts/" } } },
        { groupPostComment: { state: "VISIBLE", post: { state: "VISIBLE" } } },
      ] },
    ],
  };
}

export async function inbox(actor: Actor, before?: string) {
  await backgroundDelivery();
  const where = visibleNotifications(actor);
  const mutedKinds = Object.values(categories).flatMap(({ field, kinds }) => actor.profile[field] ? [] : kinds);
  const [rows, unreadCount] = await Promise.all([
    db().notification.findMany({
      where: { AND: [where, cursorFilter(before) ?? {}] }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 81,
      select: {
        id: true, kind: true, targetPath: true, createdAt: true, readAt: true, summarized: true, paperId: true,
        paper: { select: { title: true } },
      },
    }),
    db().notification.count({ where: { AND: [where, { readAt: null, kind: { notIn: mutedKinds } }] } }),
  ]);
  const { items, next } = pageWindow(rows, 80);
  return {
    ...(next && { next }),
    items: items.map(({ paper, ...item }) => {
      if (!item.readAt && mutedKinds.includes(item.kind)) item.readAt = item.createdAt;
      const groupApplication = item.kind === "GROUP" && /^(\/groups\/[\w-]+)#members$/.exec(item.targetPath);
      if (groupApplication) return { ...item, targetPath: `${groupApplication[1]}?members=pending#members` };
      const oldLink = /^(\/posts\/[\w-]+|\/groups\/[\w-]+\/posts\/[\w-]+)#comment-([\w-]+)$/.exec(item.targetPath);
      if (oldLink) return { ...item, targetPath: commentLink(oldLink[1], oldLink[2]) };
      return { ...item, ...(item.summarized && paper && { paperTitle: paper.title }) };
    }),
    unreadCount,
  };
}

export async function privateNotificationMatches(
  actor: Actor, terms: Prisma.StringFilter[], skip: number, take: number,
) {
  await backgroundDelivery();
  // Match related content only when the same notice is eligible in the inbox.
  const rows = await db().notification.findMany({
    where: { AND: [
      visibleNotifications(actor),
      { kind: { in: ["GROUP", "PAPER_COMMENT", "PAPER_REPLY", "POST_REPLY"] },
        OR: terms.flatMap(term => [
          { group: { name: term } },
          { groupPostComment: { state: "VISIBLE", body: term } },
          { paper: { title: term } },
          { paperComment: { state: "VISIBLE", body: term } },
          { postComment: { state: "VISIBLE", body: term } },
        ]) },
    ] },
    skip, take, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, kind: true, createdAt: true, group: { select: { name: true } },
      paper: { select: { id: true, title: true } },
      groupPostComment: { select: { body: true, state: true, post: { select: { state: true } } } },
      paperComment: { select: { body: true, state: true } },
      postComment: { select: { body: true, state: true, postId: true, post: { select: { title: true, state: true } } } },
    },
  });
  return rows.map(({ group, paper, groupPostComment, paperComment, postComment, ...item }) => ({
    ...item,
    title: group?.name ?? paper?.title ?? postComment?.post.title ?? null,
    detail: (groupPostComment?.state === "VISIBLE" && groupPostComment.post.state === "VISIBLE" ? groupPostComment.body :
      paperComment?.state === "VISIBLE" ? paperComment.body :
      postComment?.state === "VISIBLE" && postComment.post.state === "VISIBLE" ? postComment.body : null),
    postId: item.kind === "POST_REPLY" ? postComment?.postId : undefined,
    paperId: item.kind === "PAPER_COMMENT" || item.kind === "PAPER_REPLY" ? paper?.id : undefined,
  }));
}

export async function readNotifications(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id } = read(z.object({ id: resourceId.optional() }), input);
  const updated = await tx.notification.updateMany({
    where: { ...visibleNotifications(actor), id, readAt: null }, data: { readAt: new Date() },
  });
  if (id && !updated.count) {
    const existing = await tx.notification.findFirst({ where: { ...visibleNotifications(actor), id }, select: { id: true } });
    if (!existing) missing();
  }
  return { updated: updated.count };
}
