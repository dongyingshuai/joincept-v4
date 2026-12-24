import { Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { db } from "@/server/db";
import { privateNotificationMatches } from "@/server/notifications";
import { pageNumber } from "@/server/pagination";
import { identityFields, identitySummary } from "@/server/profiles";
import { searchTerms } from "@/server/search-terms";

export const personalScopes = ["posts", "papers", "saved", "liked", "history"] as const;
type PersonalScope = (typeof personalScopes)[number];
const pageSize = 12;
const orderBy = [{ createdAt: "desc" }, { id: "desc" }] as const;
const contains = (terms: string[]) => terms.map(term => ({ contains: term, mode: "insensitive" as const }));

export async function searchMyMessages(actor: Actor, query: string, requestedPage: string | null) {
  const terms = contains(searchTerms(query));
  if (!terms.length) return { people: [], messages: [], notifications: [], more: false };
  const me = actor.current.id;
  const page = pageNumber(requestedPage, pageSize);
  const skip = (page - 1) * pageSize;
  const [contacts, messages, notifications] = await Promise.all([
    db().identity.findMany({
      where: { AND: [
        { OR: [{ sentMessages: { some: { recipientId: me, state: "VISIBLE", clearedForRecipient: false } } },
          { receivedMessages: { some: { senderId: me, state: "VISIBLE", clearedForSender: false } } }] },
        { OR: terms.flatMap(term => [
          { academicProfile: { name: term } }, { communityProfile: { nickname: term } },
        ]) },
      ] },
      orderBy: { id: "asc" }, skip, take: pageSize + 1, select: identityFields,
    }),
    db().directMessage.findMany({
      where: { state: "VISIBLE", AND: [
        { OR: [{ senderId: me, clearedForSender: false }, { recipientId: me, clearedForRecipient: false }] },
        { OR: terms.map(body => ({ body })) },
      ] },
      orderBy: [...orderBy], skip, take: pageSize + 1,
      select: { id: true, body: true, createdAt: true, senderId: true,
        sender: { select: identityFields }, recipient: { select: identityFields } },
    }),
    privateNotificationMatches(actor, terms, skip, pageSize + 1),
  ]);
  return {
    people: contacts.slice(0, pageSize).map(identitySummary),
    messages: messages.slice(0, pageSize).map(({ sender, recipient, senderId, ...row }) => ({
      ...row, outgoing: senderId === me, person: identitySummary(senderId === me ? recipient : sender),
    })),
    notifications: notifications.slice(0, pageSize),
    more: [contacts, messages, notifications].some(rows => rows.length > pageSize),
  };
}

type ContentKind = "post" | "paper";
type PersonalRow = { kind: ContentKind; id: string; title: string; detail: string | null;
  date?: string | Date | null; likeCount?: number; replyCount?: number };
const postFields = { id: true, title: true, topic: true } as const;
const paperFields = { id: true, title: true, journal: true, doi: true } as const;
const postRow = ({ topic, ...post }: { id: string; title: string; topic: string }): PersonalRow =>
  ({ ...post, kind: "post", detail: topic });
const paperRow = ({ journal, doi, ...paper }: { id: string; title: string; journal: string | null; doi: string | null }): PersonalRow =>
  ({ ...paper, kind: "paper", detail: [journal, doi].filter(Boolean).join(" · ") });

async function history(identityId: string, terms: string[], skip: number, kind: ContentKind | null) {
  const patterns = Prisma.join((terms.length ? terms : [""]).map(term => `%${term}%`));
  return db().$queryRaw<PersonalRow[]>`
    SELECT result.kind, result.id, result.title, result.detail
    FROM (
      SELECT 'post' AS kind, p.id, p.title, p.topic AS detail, v."lastAt" AS seen
      FROM "ContentView" v JOIN "Post" p ON p.id = v."targetId"
      WHERE v."identityId" = ${identityId} AND v.kind = 'POST'
        AND v."lastAt" >= CURRENT_TIMESTAMP - interval '60 days' AND p.state = 'VISIBLE'
        AND (p.title ILIKE ANY(ARRAY[${patterns}]) OR p.body ILIKE ANY(ARRAY[${patterns}])
          OR p.topic ILIKE ANY(ARRAY[${patterns}]))
      UNION ALL
      SELECT 'paper' AS kind, p.id, p.title, p.journal AS detail, v."lastAt" AS seen
      FROM "ContentView" v JOIN "Paper" p ON p.id = v."targetId"
      WHERE v."identityId" = ${identityId} AND v.kind = 'PAPER'
        AND v."lastAt" >= CURRENT_TIMESTAMP - interval '60 days'
        AND (p.title ILIKE ANY(ARRAY[${patterns}]) OR p.doi ILIKE ANY(ARRAY[${patterns}])
          OR p.journal ILIKE ANY(ARRAY[${patterns}]))
    ) AS result
    ${kind ? Prisma.sql`WHERE result.kind = ${kind}` : Prisma.empty}
    ORDER BY result.seen DESC, result.id DESC, result.kind
    LIMIT ${pageSize + 1} OFFSET ${skip}
  `;
}

export async function searchMyContent(actor: Actor, query: string, scope: string | null, requestedPage: string | null, requestedKind: string | null = null) {
  const terms = searchTerms(query);
  const kind = requestedKind === "post" || requestedKind === "paper" ? requestedKind : null;
  const identityId = actor.current.id;
  const allowed = personalScopes.filter(key => key !== "papers" || actor.current.kind === "ACADEMIC");
  const scopes = !scope || scope === "all" ? allowed : allowed.filter(key => key === scope);
  if ((!terms.length && (!kind || !scope || !["liked", "saved", "history"].includes(scope))) || !scopes.length) return [];
  const matches = contains(terms);
  const take = pageSize + 1;
  const skip = (pageNumber(requestedPage, pageSize) - 1) * pageSize;
  const post: Prisma.PostWhereInput = {
    state: "VISIBLE",
    ...(matches.length && { OR: matches.flatMap(term => [{ title: term }, { body: term }, { topic: term }]) }),
  };
  const paper: Prisma.PaperWhereInput = matches.length ? {
    OR: matches.flatMap(term => [{ title: term }, { doi: term }, { journal: term }, { authors: { some: { name: term } } }]),
  } : {};

  async function postReactions(key: "saved" | "liked") {
    const args = { where: { actorId: identityId, post }, select: { post: { select: postFields } },
      orderBy: [{ createdAt: "desc" }, { postId: "desc" }], skip, take } as const;
    const query = { ...args, orderBy: [...args.orderBy] };
    const rows = key === "saved" ? await db().bookmark.findMany(query) : await db().reaction.findMany(query);
    return rows.map(row => postRow(row.post));
  }

  async function paperReactions(key: "saved" | "liked") {
    const args = { where: { identityId, paper }, select: { paper: { select: paperFields } },
      orderBy: [{ createdAt: "desc" }, { paperId: "desc" }], skip, take } as const;
    const query = { ...args, orderBy: [...args.orderBy] };
    const rows = key === "saved" ? await db().paperBookmark.findMany(query) : await db().paperLike.findMany(query);
    return rows.map(row => paperRow(row.paper));
  }

  async function result(key: PersonalScope, type: ContentKind | null) {
    let items: PersonalRow[];
    if (key === "history") items = await history(identityId, terms, skip, type);
    else if (key === "saved" || key === "liked") items = type === "paper" ? await paperReactions(key) : await postReactions(key);
    else if (key === "papers") items = (await db().paper.findMany({
      where: { ...paper, claims: { some: { identityId, status: "APPROVED" } } },
      select: paperFields, orderBy: [{ publishedOn: "desc" }, { id: "desc" }], skip, take,
    })).map(paperRow);
    else items = (await db().post.findMany({ where: { ...post, authorId: identityId },
      select: postFields, orderBy: [...orderBy], skip, take })).map(postRow);
    const visibleItems = items.slice(0, pageSize);
    return { scope: key, kind: type, items: type && visibleItems.length
      ? await addActivityStats(type, visibleItems) : visibleItems, more: items.length > pageSize };
  }

  const results = await Promise.all(scopes.map(async key => {
    if (key !== "saved" && key !== "liked") return result(key, kind);
    if (kind) return result(key, kind);
    const [posts, papers] = await Promise.all([result(key, "post"), result(key, "paper")]);
    return { scope: key, kind: null, items: [...posts.items, ...papers.items], more: posts.more || papers.more };
  }));
  return results;
}

async function addActivityStats(kind: ContentKind, rows: PersonalRow[]) {
  const where = { id: { in: rows.map(row => row.id) } };
  const stats = kind === "post" ? (await db().post.findMany({
    where: { ...where, state: "VISIBLE" }, select: { id: true, createdAt: true,
      _count: { select: { reactions: true, bookmarks: true, comments: { where: { state: "VISIBLE" } } } } },
  })).map(row => [row.id, { date: row.createdAt as string | Date | null,
    likeCount: row._count.reactions, saveCount: row._count.bookmarks, replyCount: row._count.comments }] as const) : (await db().paper.findMany({
    where, select: { id: true, publishedOn: true, _count: { select: { likes: true, bookmarks: true, comments: { where: { state: "VISIBLE" } } } } },
  })).map(row => [row.id, { date: row.publishedOn as string | Date | null,
    likeCount: row._count.likes, saveCount: row._count.bookmarks, replyCount: row._count.comments }] as const);
  const byId = new Map(stats);
  return rows.flatMap(row => {
    const extra = byId.get(row.id);
    return extra ? [{ ...row, ...extra }] : [];
  });
}
