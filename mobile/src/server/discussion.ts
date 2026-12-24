import { imageBytes, sameImage } from "@/server/media";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { requirePublished } from "@/server/community";
import { db } from "@/server/db";
import { deny, missing, read, RequestError, resourceId, type Input } from "@/server/http";
import { commentLink } from "@/lib/links";
import { cursorFilter, pageWindow, threadPageSize } from "@/server/pagination";
import { notify } from "@/server/notifications";
import { lockPaper } from "@/server/papers";
import { identityFields, identitySummary } from "@/server/profiles";
import { visibleThreadParents } from "@/server/thread-links";

export const discussionLabels = {
  QUESTION: "学术请教", METHOD: "方法讨论", REPRODUCTION: "复现交流", CHECKABLE: "可核查疑点", UNCONFIRMED: "尚待证实的主张",
} as const;

const commentInput = z.object({
  id: resourceId, parentId: resourceId.optional(), requestKey: resourceId,
  body: z.string().trim().max(2500).refine(text => !/\p{Emoji_Presentation}|\p{Emoji}\uFE0F|[☺☹♥❤\u20e3]/u.test(text)),
  figure: z.string().trim().max(64).optional(),
  category: z.enum(["QUESTION", "METHOD", "REPRODUCTION", "CHECKABLE", "UNCONFIRMED"]),
});

export async function addPaperComment(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id: paperId, parentId, requestKey, body, figure, category } = read(commentInput, input);
  const bytes = await imageBytes(input.image);
  if (!body && !bytes) throw new RequestError(400, "invalid");
  const authorId = actor.current.id;
  await lockPaper(tx, paperId);
  const parent = parentId ? await tx.paperComment.findFirst({
    where: { id: parentId, paperId, state: "VISIBLE" }, select: { authorId: true },
  }) : null;
  if (parentId && !parent) missing();

  const where = { authorId_requestKey: { authorId, requestKey } };
  const created = await tx.paperComment.createMany({
    data: { ipRegion: typeof input.ipRegion === "string" ? input.ipRegion : null, paperId, parentId, requestKey, body, figure: figure || null, category, authorId },
    skipDuplicates: true,
  });
  const comment = await tx.paperComment.findUniqueOrThrow({ where, select: {
    id: true, paperId: true, parentId: true, body: true, figure: true, category: true,
  } });
  if (!created.count) {
    const image = await tx.mediaAsset.findUnique({ where: { paperCommentId: comment.id }, select: { bytes: true } });
    if (!sameImage(image?.bytes, bytes) || comment.paperId !== paperId || comment.parentId !== (parentId ?? null) || comment.body !== body ||
        comment.category !== category || comment.figure !== (figure || null)) throw new RequestError(409, "state_changed");
    return { id: comment.id };
  }

  if (bytes) await tx.mediaAsset.create({ data: { paperCommentId: comment.id, bytes } });

  const muted = await tx.notificationPreference.findMany({ where: { paperId, mode: "MUTE" }, select: { identityId: true } });
  const excluded = new Set(muted.map((item) => item.identityId));
  const recipients = parent ? [parent.authorId] : (await tx.paperClaim.findMany({
    where: { paperId, status: "APPROVED", identity: { kind: "ACADEMIC" } },
    select: { identityId: true },
  })).map((item) => item.identityId);
  await notify(tx, {
    eventId: comment.id, recipients: recipients.filter((id) => !excluded.has(id)),
    kind: parent ? "PAPER_REPLY" : "PAPER_COMMENT",
    targetPath: commentLink(`/papers/${paperId}`, comment.id), paperId, queued: true,
  });
  return { id: comment.id };
}

export async function withdrawPaperComment(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id } = read(z.object({ id: resourceId }), input);
  const comment = await tx.paperComment.findFirst({ where: { id, state: "VISIBLE" }, select: { id: true, authorId: true, paperId: true } });
  if (!comment) missing();
  if (comment.authorId !== actor.current.id) deny();
  await lockPaper(tx, comment.paperId);
  const updated = await tx.paperComment.updateMany({ where: { id, state: "VISIBLE" }, data: { state: "WITHDRAWN" } });
  if (!updated.count) missing();
  return { id };
}

const commentFields = {
  id: true, parentId: true, body: true, image: { select: { id: true } }, ipRegion: true, createdAt: true, category: true, figure: true, author: { select: identityFields },
} satisfies Prisma.PaperCommentSelect;

export async function discussion(paperId: string, sort?: string, anchor?: string, before?: string, identityId?: string) {
  const fields = { ...commentFields, _count: { select: { likes: true } },
    likes: { where: { actorId: identityId ?? "" }, select: { actorId: true } },
  } as const;
  const direction = sort === "oldest" ? "asc" : "desc";
  const [rows, claims] = await Promise.all([
    db().paperComment.findMany({
      where: { paperId, state: "VISIBLE", AND: cursorFilter(before, direction) }, select: fields,
      orderBy: [{ createdAt: direction }, { id: direction }], take: threadPageSize + 1,
    }),
    db().paperClaim.findMany({ where: { paperId, status: "APPROVED" }, select: { identityId: true } }),
  ]);
  const { items: base, next } = pageWindow(rows, threadPageSize);
  if (anchor && resourceId.safeParse(anchor).success && !base.some((comment) => comment.id === anchor)) {
    const selected = await db().paperComment.findFirst({ where: { id: anchor, paperId, state: "VISIBLE" }, select: fields });
    if (selected) base.push(selected);
  }
  const thread = await visibleThreadParents(base, (ids) => db().paperComment.findMany({
    where: { id: { in: ids }, paperId, state: "VISIBLE" }, select: { id: true },
  }));
  const verified = new Set(claims.map((review) => review.identityId));
  return { next, comments: thread.map(({ author, likes, _count, ...comment }) => ({
    ...comment, liked: likes.length > 0, likeCount: _count.likes,
    author: identitySummary(author),
    badge: author.kind === "ACADEMIC" && verified.has(author.id) ? "已认证作者" : undefined,
    category: discussionLabels[comment.category],
  })) };
}

export async function paperPreferences(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id: paperId, mode } = read(z.object({ id: resourceId, mode: z.enum(["IMMEDIATE", "MUTE", "SUMMARY"]) }), input);
  await lockPaper(tx, paperId);
  const key = { paperId, identityId: actor.current.id };
  await tx.notificationPreference.upsert({ where: { paperId_identityId: key }, create: { ...key, mode }, update: { mode } });
  return { id: paperId };
}
