import { z } from "zod";
import type { DiscoveryVisitKind, Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { db } from "@/server/db";
import { missing, read, resourceId, type Input } from "@/server/http";
import { cursorPosition, pageWindow } from "@/server/pagination";
import { identityFields, identitySummary } from "@/server/profiles";
import { searchTerms } from "@/server/search-terms";

const day = 86_400_000;
const historyDays = 60;
const weights = {
  POST_OPEN: 0.8, POST_READ: 2, PAPER_OPEN: 0.7, PAPER_READ: 2.4, PAPER_DISCUSSION: 3,
} satisfies Record<DiscoveryVisitKind, number>;
const visitKind = z.enum(["POST_OPEN", "POST_READ", "PAPER_OPEN", "PAPER_READ", "PAPER_DISCUSSION"]);
const activation = z.union([z.boolean(), z.enum(["true", "false"]).transform(value => value === "true")]);
const visible = { state: "VISIBLE" } as const;
const paperFields = { id: true, title: true, journal: true, doi: true } as const;
const signals = { id: true, authorId: true, paperId: true, topic: true } as const;

export async function recordDiscoveryVisit(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, kind } = read(z.object({ id: resourceId, kind: visitKind }), input);
  const target = kind.startsWith("POST_")
    ? await tx.post.findFirst({ where: { id, ...visible }, select: { id: true, authorId: true } })
    : await tx.paper.findUnique({ where: { id }, select: { id: true } });
  if (!target) missing();
  const identityId = actor.current.id;
  const cutoff = new Date(Date.now() - historyDays * day);
  if (kind === "POST_OPEN" || kind === "PAPER_OPEN") {
    const view = { identityId, kind: kind === "POST_OPEN" ? "POST" as const : "PAPER" as const, targetId: id };
    await tx.contentView.upsert({
      where: { identityId_kind_targetId: view }, create: { ...view, lastAt: new Date() }, update: { lastAt: new Date() },
    });
    await tx.contentView.deleteMany({ where: { identityId, lastAt: { lt: cutoff } } });
  }
  const [preference] = await tx.$queryRaw<{ personalizedDiscovery: boolean }[]>`
    SELECT "personalizedDiscovery" FROM "Identity" WHERE "id" = ${identityId} FOR UPDATE
  `;
  if (!preference?.personalizedDiscovery || ("authorId" in target && target.authorId === identityId)) return { id };
  await tx.discoveryVisit.deleteMany({ where: { identityId, lastAt: { lt: cutoff } } });
  await tx.$executeRaw`
    INSERT INTO "DiscoveryVisit" ("identityId", "targetId", "kind")
    VALUES (${identityId}, ${id}, ${kind}::"DiscoveryVisitKind")
    ON CONFLICT ("identityId", "targetId", "kind") DO UPDATE
    SET "lastAt" = EXCLUDED."lastAt", "count" = LEAST("DiscoveryVisit"."count" + 1, 5)
    WHERE "DiscoveryVisit"."lastAt" < EXCLUDED."lastAt" - interval '30 minutes'
  `;
  return { id };
}

export async function setDiscoveryPreference(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { active } = read(z.object({ active: activation }), input);
  await tx.identity.update({ where: { id: actor.current.id }, data: { personalizedDiscovery: active } });
  return {};
}

export async function togglePaperBookmark(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, active } = read(z.object({ id: resourceId, active: activation }), input);
  if (!await tx.paper.findUnique({ where: { id }, select: { id: true } })) missing();
  const key = { identityId: actor.current.id, paperId: id };
  if (active) await tx.paperBookmark.upsert({ where: { identityId_paperId: key }, create: key, update: {} });
  else await tx.paperBookmark.deleteMany({ where: key });
  return { id, active, saveCount: await tx.paperBookmark.count({ where: { paperId: id } }) };
}

export async function savedPapers(identityId: string | undefined, before?: string) {
  if (!identityId) return { items: [], next: null };
  const anchor = cursorPosition(before);
  const boundary = anchor
    ? { OR: [{ createdAt: { lt: anchor.createdAt } }, { createdAt: anchor.createdAt, paperId: { lt: anchor.id } }] }
    : undefined;
  const rows = await db().paperBookmark.findMany({
    where: { identityId, ...boundary }, take: 21, orderBy: [{ createdAt: "desc" }, { paperId: "desc" }],
    select: { createdAt: true, paper: { select: paperFields } },
  });
  const { items, next } = pageWindow(rows.map(row => ({ ...row, id: row.paper.id })), 20);
  return { items: items.map(({ paper }) => paper), next };
}

type Interest = {
  enabled: boolean;
  identityId: string;
  topics: Map<string, number>;
  authors: Map<string, number>;
  papers: Map<string, number>;
  follows: Set<string>;
  seen: Set<string>;
  journalScores: Map<string, number>;
  terms: string[];
};

function add(map: Map<string, number>, key: string | null, value: number) {
  if (key) map.set(key, Math.min(14, (map.get(key) ?? 0) + value));
}
const freshness = (at: Date, now: number) => Math.pow(2, -Math.max(0, now - at.getTime()) / (21 * day));
const strongest = (map: Map<string, number>, length: number) =>
  [...map.entries()].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0,length).map(([key]) => key);

export async function discoveryInterest(identityId: string): Promise<Interest> {
  const database = db();
  const preference = await database.identity.findUnique({
    where: { id: identityId }, select: { personalizedDiscovery: true },
  });
  const interest: Interest = {
    enabled: Boolean(preference?.personalizedDiscovery), identityId, topics: new Map(), authors: new Map(),
    papers: new Map(), follows: new Set(), seen: new Set(), journalScores: new Map(), terms: [],
  };
  if (!interest.enabled) return interest;
  const now = Date.now();
  const recent = new Date(now - historyDays * day);
  const [reads, likes, bookmarks, saved, follows] = await Promise.all([
    database.discoveryVisit.findMany({ where: { identityId, lastAt: { gte: recent } }, orderBy: { lastAt: "desc" }, take: 150 }),
    database.reaction.findMany({
      where: { actorId: identityId, post: visible }, orderBy: { createdAt: "desc" }, take: 60,
      select: { createdAt: true, post: { select: signals } },
    }),
    database.bookmark.findMany({
      where: { actorId: identityId, post: visible }, orderBy: { createdAt: "desc" }, take: 60,
      select: { createdAt: true, post: { select: signals } },
    }),
    database.paperBookmark.findMany({ where: { identityId }, orderBy: { createdAt: "desc" }, take: 60 }),
    database.follow.findMany({ where: { followerId: identityId }, orderBy: { createdAt: "desc" }, take: 150, select: { followingId: true } }),
  ]);
  const followed = follows.map(row => row.followingId);
  for (const id of followed) {
    interest.follows.add(id);
    add(interest.authors, id, 5);
  }
  const [opened, authored] = await Promise.all([
    database.post.findMany({
      where: { ...visible, id: { in: reads.filter(row => row.kind.startsWith("POST_")).map(row => row.targetId) } }, select: signals,
    }),
    database.post.findMany({
      where: { ...visible, authorId: { in: followed }, createdAt: { gte: recent } },
      orderBy: { createdAt: "desc" }, select: signals, take: 40,
    }),
  ]);
  const postSignals = new Map(opened.map(post => [post.id, post]));
  const learnPost = (post: typeof opened[number], value: number) => {
    if (post.authorId === identityId) return;
    add(interest.topics, post.topic, value);
    add(interest.authors, post.authorId, value / 2);
    add(interest.papers, post.paperId, value);
  };
  for (const read of reads) {
    const value = weights[read.kind] * freshness(read.lastAt, now) * (1 + (read.count - 1) * 0.12);
    if (read.kind.startsWith("PAPER_")) add(interest.papers, read.targetId, value);
    else {
      const post = postSignals.get(read.targetId);
      if (!post) continue;
      interest.seen.add(post.id);
      learnPost(post, value);
    }
  }
  for (const item of likes) learnPost(item.post, 3 * freshness(item.createdAt, now));
  for (const item of bookmarks) learnPost(item.post, 6 * Math.max(0.2, freshness(item.createdAt, now)));
  for (const item of saved) add(interest.papers, item.paperId, 7 * Math.max(0.2, freshness(item.createdAt, now)));
  for (const post of authored) learnPost(post, 0.7);
  const papers = await database.paper.findMany({
    where: { id: { in: strongest(interest.papers, 12) } }, select: paperFields,
  });
  for (const paper of papers) add(interest.journalScores, paper.journal, interest.papers.get(paper.id) ?? 0);
  const text = [...strongest(interest.topics, 5), ...papers.map(paper => paper.title)].join(" ");
  const words = text.normalize("NFKC").toLowerCase().match(/[一-鿿]{2,8}|[a-z][a-z0-9-]{3,}/g) ?? [];
  const common = new Set(["with", "from", "using", "based", "study", "between", "analysis", "research", "which", "their"]);
  interest.terms = [...new Set(words.filter(word => !common.has(word)).flatMap(searchTerms))].slice(0,8);
  return interest;
}

type RankedPost = { id: string; createdAt: Date; topic: string; author: { id: string }; paper: { id: string } | null };

export function rankDiscoveryPosts<T extends RankedPost>(posts: T[], interest: Interest | null | undefined) {
  if (!interest?.topics.size && !interest?.authors.size && !interest?.papers.size) return posts;
  const remaining = posts.map((post, index) => ({
    post, index,
    score: (interest.topics.get(post.topic) ?? 0) +
      (interest.authors.get(post.author.id) ?? 0) +
      (post.paper ? interest.papers.get(post.paper.id) ?? 0 : 0) +
      Math.max(0, 2 - index / 5) - (interest.seen.has(post.id) ? 7 : 0) -
      (post.author.id === interest.identityId ? 12 : 0),
  })).sort((a,b) => b.score-a.score || a.index-b.index);
  const result: T[] = [];
  while (remaining.length) {
    const last = result.slice(-2);
    const explore = result.length % 5 === 4;
    const distant = explore && remaining.findIndex(({post}) =>
      !interest.topics.has(post.topic) && !interest.authors.has(post.author.id) && !interest.seen.has(post.id));
    const varied = remaining.findIndex(({ post }) =>
      !last.some(item => item.author.id === post.author.id) && (last.length < 2 || !last.every(item => item.topic === post.topic)));
    const index = typeof distant === "number" && distant >= 0 ? distant : Math.max(0,varied);
    result.push(remaining.splice(index,1)[0].post);
  }
  return result;
}

export async function discoverySuggestions(interest: Interest | null) {
  const empty = { topics: [], posts: [], papers: [], people: [] };
  if (!interest?.enabled || (!interest.authors.size && !interest.papers.size && !interest.topics.size)) return empty;
  const database = db();
  const topics = strongest(interest.topics, 8);
  const paperIds = strongest(interest.papers, 12);
  const authors = strongest(interest.authors, 12);
  const journals = strongest(interest.journalScores, 5);
  const postMatches: Prisma.PostWhereInput[] = [
    { topic: { in: topics } }, { authorId: { in: authors } }, { paperId: { in: paperIds } },
  ];
  const paperMatches: Prisma.PaperWhereInput[] = [
    { journal: { in: journals } },
    { posts: { some: { ...visible, OR: postMatches } } },
    ...interest.terms.map(term => ({ title: { contains: term, mode: "insensitive" as const } })),
  ];
  const [posts, papers] = await Promise.all([
    database.post.findMany({
      where: { ...visible, OR: postMatches }, orderBy: { createdAt: "desc" }, take: 80,
      select: { id: true, title: true, topic: true, createdAt: true, author: { select: identityFields }, paper: { select: paperFields } },
    }),
    database.paper.findMany({
      where: { id: { notIn: [...interest.papers.keys()] }, OR: paperMatches },
      orderBy: [{ acquiredAt:"desc" },{ id:"desc" }], select: paperFields, take: 50,
    }),
  ]);
  const order = rankDiscoveryPosts(posts, interest);
  const topicOrder = [...new Set([...topics, ...order.map(post => post.topic)])]
    .filter(topic => posts.some(post => post.topic === topic)).slice(0,5);
  const people = [...new Map(order.filter(post => post.author.id !== interest.identityId && !interest.follows.has(post.author.id))
    .map(post => [post.author.id, identitySummary(post.author)])).values()]
    .filter(person => person.name).slice(0,4);
  const relatedPapers = new Set(order.flatMap(post => post.paper ? [post.paper.id] : []));
  const score = (paper: typeof papers[number]) => (paper.journal ? interest.journalScores.get(paper.journal) ?? 0 : 0) +
    (relatedPapers.has(paper.id) ? 3 : 0) + interest.terms.filter(term => paper.title.toLowerCase().includes(term.toLowerCase())).length;
  const related = order.filter(post => post.author.id !== interest.identityId && !interest.seen.has(post.id))
    .slice(0,24).map(({ id, title, topic }) => ({ id, title, topic }));
  return { topics: topicOrder.map(name => ({ name })), posts: related,
    papers: papers.sort((a,b)=>score(b)-score(a)).slice(0,4), people };
}
