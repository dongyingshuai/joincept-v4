import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { imageBytes, sameImage } from "@/server/media";
import { normalizeDoi } from "@/server/doi";
import { db } from "@/server/db";
import { deny, missing, read, RequestError, resourceId, type Input } from "@/server/http";
import { identityFields, identitySummary } from "@/server/profiles";
import { searchTerms } from "@/server/search-terms";
import { commentLink } from "@/lib/links";
import { cursorFilter, pageWindow, threadPageSize } from "@/server/pagination";
import { visibleThreadParents } from "@/server/thread-links";
import { notify } from "@/server/notifications";
import { discoveryInterest, rankDiscoveryPosts } from "@/server/discovery";

export const postTypes = {
  NOTE: "科研分享", METHOD: "技术经验", READING: "文献笔记", QUESTION: "学术提问", PAPER: "论文相关",
} as const;
export const postType = z.enum(["NOTE", "METHOD", "READING", "QUESTION", "PAPER"]);

const postFields = {
  id: true, title: true, body: true, topic: true, kind: true, createdAt: true, resolvedAt: true,
  author: { select: identityFields },
  image: { select: { id: true } },
  attachments: { select: { id: true }, orderBy: { position: "asc" } },
  paperLocation: true,
  paper: { select: { id: true, doi: true, title: true } },
  _count: { select: { comments: { where: { state: "VISIBLE" } }, reactions: true, bookmarks: true } },
} satisfies Prisma.PostSelect;

const commentFields = {
  id: true, postId: true, parentId: true, body: true, image: { select: { id: true } }, ipRegion: true, createdAt: true, author: { select: identityFields },
} satisfies Prisma.PostCommentSelect;

function postDTO(row: Prisma.PostGetPayload<{ select: typeof postFields }>) {
  return {
    id: row.id, title: row.title, body: row.body, topic: row.topic, kind: row.kind, createdAt: row.createdAt,
    resolvedAt: row.resolvedAt, paper: row.paper, author: identitySummary(row.author), imageId: row.image?.id ?? null,
    imageIds: row.attachments.length ? [...(row.image ? [row.image.id] : []), ...row.attachments.map(item => item.id)] : [],
    paperLocation: row.paperLocation,
    saveCount: row._count.bookmarks, replyCount: row._count.comments, likeCount: row._count.reactions,
  };
}

export type PublicPost = ReturnType<typeof postDTO>;

export const publicPosts = { state: "VISIBLE" } as const;

type FeedInput = { identityId?: string; tab?: string; topic?: string; authorId?: string; query?: string; questions?: boolean; before?: string; skip?: number; interest?: Awaited<ReturnType<typeof discoveryInterest>> | null };

function publicPostFilter(query: string | undefined, questions?: boolean): Prisma.PostWhereInput {
  const terms = query ? searchTerms(query) : [];
  return {
    ...publicPosts, kind: questions ? "QUESTION" : undefined,
    ...(terms.length && { OR: terms.flatMap((term) => ["title", "body", "topic"].map((key) => ({ [key]: { contains: term, mode: "insensitive" } }))) }),
  };
}

export function countSearchPosts(query: string, questions?: boolean) {
  return db().post.count({ where: publicPostFilter(query, questions) });
}

export async function feedPage(input: FeedInput) {
  const { identityId, tab, topic, authorId, query, questions, before, skip } = input;
  if ((tab === "following" || tab === "saved") && !identityId) return { items: [], next: null };
  const boundary = cursorFilter(before);
  const where: Prisma.PostWhereInput = {
    ...publicPostFilter(query, questions), authorId, topic: topic || undefined,
    ...(tab === "following" && { author: { followers: { some: { followerId: identityId } } } }),
    ...(tab === "saved" && { bookmarks: { some: { actorId: identityId } } }),
    AND: boundary,
  };
  const rows = await db().post.findMany({
    where, select: postFields, take: 21, skip, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const { items, next } = pageWindow(rows, 20);
  const posts = items.map(postDTO);
  const interest = tab === "recommended" && identityId && input.interest === undefined ? await discoveryInterest(identityId) : input.interest;
  return { items: rankDiscoveryPosts(posts, interest), next };
}

export async function postInteractionState(identityId: string, postIds: string[]) {
  const where = { actorId: identityId, postId: { in: postIds } };
  const select = { postId: true };
  const [reactions, bookmarks] = await Promise.all([
    db().reaction.findMany({ where, select }),
    db().bookmark.findMany({ where, select }),
  ]);
  return {
    liked: new Set(reactions.map(({ postId }) => postId)),
    saved: new Set(bookmarks.map(({ postId }) => postId)),
  };
}

export async function topics(query?: string, window?: { skip: number; take: number }) {
  const terms = query ? searchTerms(query) : [];
  const rows = await db().post.groupBy({
    by: ["topic"], where: { ...publicPosts, ...(terms.length && { OR: terms.map((term) => ({ topic: { contains: term, mode: "insensitive" } })) }) },
    _count: { topic: true }, orderBy: [{ _count: { topic: "desc" } }, { topic: "asc" }], take: window?.take ?? 12, skip: window?.skip,
  });
  return rows.map((row) => ({ name: row.topic, count: row._count.topic }));
}

export async function countSearchTopics(terms: string[]) {
  const conditions = Prisma.join(terms.map((term) => Prisma.sql`"topic" ILIKE ${`%${term}%`}`), " OR ");
  const [result] = await db().$queryRaw<{ total: bigint }[]>`
    SELECT count(DISTINCT "topic") AS total FROM "Post"
    WHERE "state" = ${publicPosts.state}::"ContentState" AND (${conditions})
  `;
  return Number(result.total);
}

export type PostComment = {
  id: string; postId: string; parentId: string | null; body: string; createdAt: Date;
  author: ReturnType<typeof identitySummary>;
};

export async function getPost(id: string, identityId?: string, before?: string, anchor?: string) {
  if (!resourceId.safeParse(id).success) missing();
  const row = await db().post.findFirst({ where: { id, ...publicPosts }, select: postFields });
  if (!row) missing();
  const fields = { ...commentFields, _count: { select: { likes: true } },
    likes: { where: { actorId: identityId ?? "" }, select: { actorId: true } },
  } as const;
  const [comments, reaction, bookmark] = await Promise.all([
    db().postComment.findMany({ where: { postId: id, state: "VISIBLE", AND: cursorFilter(before) }, select: fields, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: threadPageSize + 1 }),
    identityId && db().reaction.findUnique({ where: { actorId_postId: { actorId: identityId, postId: id } }, select: { actorId: true } }),
    identityId && db().bookmark.findUnique({ where: { actorId_postId: { actorId: identityId, postId: id } }, select: { actorId: true } }),
  ]);
  const { items, next } = pageWindow(comments, threadPageSize);
  if (resourceId.safeParse(anchor).success && !items.some((item) => item.id === anchor)) {
    const focus = await db().postComment.findFirst({ where: { id: anchor, postId: id, state: "VISIBLE" }, select: fields });
    if (focus) items.push(focus);
  }
  const thread = await visibleThreadParents(items, (ids) => db().postComment.findMany({
    where: { id: { in: ids }, postId: id, state: "VISIBLE", post: publicPosts }, select: { id: true },
  }));
  return {
    next,
    post: postDTO(row), liked: Boolean(reaction), saved: Boolean(bookmark),
    comments: thread.reverse().map(({ author, likes, _count, ...comment }) => ({
      ...comment, liked: likes.length > 0, likeCount: _count.likes, author: identitySummary(author),
    })),
  };
}

export async function socialGraph(id: string, active?: string) {
  const [followers, following, relationship] = await Promise.all([
    socialPage(id, "followers", undefined, active), socialPage(id, "following", undefined, active),
    active && db().follow.findUnique({ where: { followerId_followingId: { followerId: active, followingId: id } }, select: { id: true } }),
  ]);
  return {
    followers: followers.items,
    following: following.items,
    isFollowing: Boolean(relationship),
    canViewConnections: followers.canView && following.canView,
  };
}

export async function socialPage(id: string, type: "followers" | "following", before?: string, viewerId?: string) {
  return db().$transaction(async (tx) => {
    const target = await tx.identity.findUnique({ where: { id }, select: { followListsPrivate: true } });
    if (!target) missing();
    if (target.followListsPrivate && viewerId !== id) return { items: [], next: null, canView: false };
    const where = type === "followers" ? { followingId: id } : { followerId: id };
    const rows = await tx.follow.findMany({
      where: { ...where, AND: cursorFilter(before) },
      select: { id: true, createdAt: true, follower: { select: identityFields }, following: { select: identityFields } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 31,
    });
    const { items, next } = pageWindow(rows, 30);
    return { items: items.map((row) => identitySummary(type === "followers" ? row.follower : row.following)), next, canView: true };
  }, { isolationLevel: "RepeatableRead" });
}

export async function setConnectionPrivacy(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { enabled } = read(z.object({ enabled: z.boolean() }), input);
  await tx.identity.update({ where: { id: actor.current.id }, data: { followListsPrivate: enabled } });
  return {};
}

export function requirePublished(actor: Actor) {
  if (!actor.current.name) throw new RequestError(409, "profile_needed");
}

const edit = z.object({
  id: resourceId.optional(),
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(1).max(8000),
  topic: z.string().trim().min(1).max(32),
  kind: postType,
  doi: z.string().trim().max(500).optional(),
  paperLocation: z.string().trim().max(80).optional(),
});

async function postForWrite(tx: Prisma.TransactionClient, id: string) {
  const [visible] = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Post" WHERE "id" = ${id} AND "state" = 'VISIBLE' FOR UPDATE
  `;
  if (!visible) missing();
  return tx.post.findUniqueOrThrow({ where: { id }, select: { id: true, authorId: true, kind: true, author: { select: { accountId: true } } } });
}

export async function savePost(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id, doi, ...content } = read(edit, input);
  let paperId: string | null | undefined = doi === "" ? null : undefined;
  if (doi) {
    const normalized = normalizeDoi(doi);
    if (!normalized) throw new RequestError(400, "invalid");
    const paper = await tx.paper.findUnique({ where: { doi: normalized }, select: { id: true } });
    if (!paper) throw new RequestError(404, "paper_needed");
    paperId = paper.id;
  }
  const post = id ? await postForWrite(tx, id) : null;
  if (post && post.authorId !== actor.current.id) deny();
  const bytes = await imageBytes(input.image);
  const attachments: { position: number; bytes: Uint8Array<ArrayBuffer> }[] = [];
  for (let position = 1; position < 18; position++) {
    if (input["image" + position] == null) continue;
    const image = await imageBytes(input["image" + position]);
    if (!image) throw new RequestError(400, "invalid");
    attachments.push({ position, bytes: image });
  }

  if (post) {
    await tx.post.update({ where: { id: post.id }, data: {
      ...content, paperId,
      ...(post.kind !== content.kind && { resolvedAt: null }),
      ...(bytes && { image: { upsert: { update: { bytes }, create: { bytes } } } }),
      ...(attachments.length && { attachments: { deleteMany: {}, create: attachments } }),
    } });
    return { id: post.id };
  }

  return tx.post.create({
    data: { ...content, paperId, authorId: actor.current.id, ...(bytes && { image: { create: { bytes } } }),
      ...(attachments.length && { attachments: { create: attachments } }), createdAt: new Date() },
    select: { id: true },
  });
}

export async function changePost(tx: Prisma.TransactionClient, actor: Actor, input: Input, action: "withdraw" | "resolve") {
  const { id } = read(z.object({ id: resourceId }), input);
  const post = await postForWrite(tx, id);
  if (post.authorId !== actor.current.id) deny();
  if (action === "resolve" && post.kind !== "QUESTION") throw new RequestError(400, "invalid");
  await tx.post.update({ where: { id }, data: action === "withdraw" ? { state: "WITHDRAWN" } : { resolvedAt: new Date() } });
  return { id };
}

export async function addPostComment(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id, parentId, body, requestKey } = read(z.object({
    id: resourceId, parentId: resourceId.optional(), requestKey: resourceId.optional(), body: z.string().trim().max(2500),
  }), input);
  const bytes = await imageBytes(input.image);
  if (!body && !bytes) throw new RequestError(400, "invalid");
  const post = await postForWrite(tx, id);
  const parent = parentId ? await tx.postComment.findFirst({
    where: { id: parentId, postId: id, state: "VISIBLE" }, select: { authorId: true },
  }) : null;
  if (parentId && !parent) missing();
  const previous = requestKey ? await tx.postComment.findUnique({
    where: { id: requestKey }, select: { id: true, postId: true, authorId: true, body: true, parentId: true, image: { select: { bytes: true } } },
  }) : null;
  if (previous) {
    if (previous.authorId !== actor.current.id || previous.postId !== id ||
      previous.parentId !== (parentId ?? null) || previous.body !== body || !sameImage(previous.image?.bytes, bytes)) throw new RequestError(409, "state_changed");
    return { id: previous.id };
  }
  const comment = await tx.postComment.create({
    data: { ipRegion: typeof input.ipRegion === "string" ? input.ipRegion : null, id: requestKey, postId: id, parentId, body, authorId: actor.current.id, ...(bytes && { image: { create: { bytes } } }) }, select: { id: true },
  });
  const recipient = parent?.authorId ?? post.authorId;
  await notify(tx, {
    eventId: comment.id, recipients: recipient === actor.current.id ? [] : [recipient],
    kind: "POST_REPLY", targetPath: commentLink(`/posts/${id}`, comment.id),
  });
  return comment;
}

const toggled = z.object({ id: resourceId, active: z.union([z.boolean(), z.enum(["true", "false"]).transform((value) => value === "true")]) });

export async function setCommentLike(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, active, kind } = read(toggled.extend({ kind: z.enum(["post", "paper"]) }), input);
  const post = kind === "post";
  const table = post ? Prisma.sql`"PostCommentLike"` : Prisma.sql`"PaperCommentLike"`;
  const visible = post
    ? Prisma.sql`FROM "PostComment" c JOIN "Post" p ON p.id=c."postId" AND p.state='VISIBLE'`
    : Prisma.sql`FROM "PaperComment" c`;
  const [comment] = await tx.$queryRaw<{ accountId: string }[]>`
    SELECT author."accountId" ${visible} JOIN "Identity" author ON author.id=c."authorId"
    WHERE c.id=${id} AND c.state='VISIBLE' FOR UPDATE OF c
  `;
  if (!comment) missing();
  if (active) {
    requirePublished(actor);
    if (comment.accountId !== actor.accountId) {
      await tx.$executeRaw`
        INSERT INTO ${table} ("actorId","commentId")
        SELECT ${actor.current.id}, ${id} WHERE NOT EXISTS (
          SELECT 1 FROM ${table} likes JOIN "Identity" i ON i.id=likes."actorId"
          WHERE likes."commentId"=${id} AND i."accountId"=${actor.accountId}
        ) ON CONFLICT DO NOTHING
      `;
    }
  } else {
    await tx.$executeRaw`DELETE FROM ${table} WHERE "actorId"=${actor.current.id} AND "commentId"=${id}`;
  }
  const [state] = await tx.$queryRaw<{ likeCount: number; active: boolean }[]>`
    SELECT count(*)::int AS "likeCount", count(*) FILTER (WHERE "actorId"=${actor.current.id}) > 0 AS active
    FROM ${table} WHERE "commentId"=${id}
  `;
  return { id, ...state };
}

export async function togglePost(tx: Prisma.TransactionClient, actor: Actor, input: Input, action: "like" | "bookmark") {
  const { id, active } = read(toggled, input);
  const post = await postForWrite(tx, id);
  const key = { actorId: actor.current.id, postId: id };
  const likeEvent = id + ":" + actor.current.id;
  if (action === "bookmark") {
    if (active) await tx.bookmark.upsert({ where: { actorId_postId: key }, create: key, update: {} });
    else await tx.bookmark.deleteMany({ where: key });
  } else if (!active) {
    await tx.reaction.deleteMany({ where: key });
    await tx.notification.deleteMany({ where: { eventId: likeEvent, kind: "POST_LIKE", recipientId: post.authorId } });
  } else {
    requirePublished(actor);
    if (post.author.accountId !== actor.accountId) {
      const counted = await tx.reaction.findFirst({ where: { postId: id, actor: { accountId: actor.accountId } }, select: { actorId: true } });
      if (!counted) {
        await tx.reaction.create({ data: key });
        await notify(tx, { eventId: likeEvent, kind: "POST_LIKE", recipients: [post.authorId],
          likedPostId: id, targetPath: `/posts/${id}` });
      }
    }
  }
  if (action === "bookmark") return { id, active, saveCount: await tx.bookmark.count({ where: { postId: id } }) };
  const [likeCount, reaction] = await Promise.all([
    tx.reaction.count({ where: { postId: id } }),
    tx.reaction.findUnique({ where: { actorId_postId: key }, select: { actorId: true } }),
  ]);
  return { id, likeCount, active: Boolean(reaction) };
}

export async function follow(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id, active } = read(toggled, input);
  const target = await tx.identity.findUnique({ where: { id }, select: { ...identityFields, accountId: true } });
  if (!target || !identitySummary(target).name) missing();
  const key = { followerId: actor.current.id, followingId: id };
  if (!active) await tx.follow.deleteMany({ where: key });
  else if (target.accountId !== actor.accountId) {
    const edge = await tx.follow.upsert({ where: { followerId_followingId: key }, create: key, update: {}, select: { id: true } });
    await notify(tx, { eventId: edge.id, recipients: [id], kind: "FOLLOW", targetPath: `/profiles/${actor.current.id}` });
  }
  return { id };
}

export async function changePostComment(tx: Prisma.TransactionClient, actor: Actor, input: Input, withdraw: boolean) {
  const { id, body } = read(z.object({ id: resourceId, body: z.string().trim().min(1).max(2500).optional() }), input);
  const comment = await tx.postComment.findFirst({ where: { id, state: "VISIBLE" }, select: { postId: true, authorId: true } });
  if (!comment) missing();
  await postForWrite(tx, comment.postId);
  if (comment.authorId !== actor.current.id) deny();
  if (!withdraw && !body) throw new RequestError(400, "invalid");
  const changed = await tx.postComment.updateMany({ where: { id, state: "VISIBLE" }, data: withdraw ? { state: "WITHDRAWN" } : { body } });
  if (!changed.count) missing();
  return { id };
}
