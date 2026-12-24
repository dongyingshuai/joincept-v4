import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Actor } from "@/server/actor";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { searchTerms } from "@/server/search-terms";
import { crossref } from "@/server/crossref";
import { doiUrl, normalizeDoi } from "@/server/doi";
import { missing, read, RequestError, resourceId, type Input } from "@/server/http";
import { pageNumber } from "@/server/pagination";

const paperFields = {
  id: true, doi: true, title: true, journal: true, publishedOn: true, source: true,
  _count: { select: { likes: true, bookmarks: true, comments: { where: { state: "VISIBLE" } } } },
  authors: {
    select: { id: true, position: true, name: true, affiliation: true },
    orderBy: { position: "asc" },
  },
} satisfies Prisma.PaperSelect;

type PaperRecord = Prisma.PaperGetPayload<{ select: typeof paperFields }>;
const libraryPageSize = 20;

function paperDTO({ _count, ...paper }: PaperRecord) {
  return { ...paper, likeCount: _count.likes, saveCount: _count.bookmarks, replyCount: _count.comments, originalUrl: paper.doi ? doiUrl(paper.doi) : null };
}

export type PublicPaper = ReturnType<typeof paperDTO>;

function paperSearchFilter(query: string): Prisma.PaperWhereInput {
  const doi = query ? normalizeDoi(query) : null;
  const terms = query && !doi ? searchTerms(query) : [];
  const matches = terms.map((term) => ({ contains: term, mode: "insensitive" as const }));
  return doi ? { doi } : matches.length ? { OR: matches.flatMap((match) => [{ title: match }, { authors: { some: { name: match } } }]) } : {};
}

export function suggestPapers(query: string) {
  return db().paper.findMany({
    where: paperSearchFilter(query), select: { id: true, title: true },
    orderBy: [{ acquiredAt: "desc" }, { id: "asc" }], take: 3,
  });
}

export function countSearchPapers(query: string) {
  return db().paper.count({ where: paperSearchFilter(query) });
}

export async function papers(query: string, { skip, take }: { skip: number; take: number }) {
  const rows = await db().paper.findMany({
    where: paperSearchFilter(query),
    select: paperFields, orderBy: [{ acquiredAt: "desc" }, { id: "asc" }], take, skip,
  });
  return rows.map(paperDTO);
}

export async function paperLibrary(query: string, requestedPage?: string | null) {
  const page = normalizeDoi(query) ? 1 : pageNumber(requestedPage, libraryPageSize);
  const rows = await papers(query, { take: libraryPageSize + 1, skip: (page - 1) * libraryPageSize });
  return { items: rows.slice(0, libraryPageSize), page, next: rows.length > libraryPageSize ? page + 1 : null };
}

export async function getPaper(id: string, viewer?: string) {
  if (!resourceId.safeParse(id).success) missing();
  const paper = await db().paper.findUnique({ where: { id }, select: paperFields });
  if (!paper) missing();
  const state = viewer ? await paperInteractionState(viewer, [id]) : null;
  return { ...paperDTO(paper), liked: state?.liked.has(id) ?? false, saved: state?.saved.has(id) ?? false };
}

export async function paperInteractionState(identityId: string, ids: string[]) {
  const where = { identityId, paperId: { in: ids } };
  const select = { paperId: true };
  const [likes, saves] = await Promise.all([
    db().paperLike.findMany({ where, select }), db().paperBookmark.findMany({ where, select }),
  ]);
  return { liked: new Set(likes.map(row => row.paperId)), saved: new Set(saves.map(row => row.paperId)) };
}

export async function togglePaperLike(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, active } = read(z.object({ id: resourceId, active: z.boolean() }), input);
  await lockPaper(tx, id);
  const key = { identityId: actor.current.id, paperId: id };
  if (active) {
    const counted = await tx.paperLike.findFirst({
      where: { paperId: id, identity: { accountId: actor.accountId } }, select: { identityId: true },
    });
    if (!counted) await tx.paperLike.create({ data: key });
  } else await tx.paperLike.deleteMany({ where: key });
  const [likeCount, reaction] = await Promise.all([
    tx.paperLike.count({ where: { paperId: id } }),
    tx.paperLike.findUnique({ where: { identityId_paperId: key }, select: { identityId: true } }),
  ]);
  return { id, likeCount, active: Boolean(reaction) };
}

export async function prepareImport(input: Input) {
  const doi = normalizeDoi(read(z.object({ doi: z.string().max(500) }), input).doi);
  if (!doi) throw new RequestError(400, "invalid");
  const exists = await db().paper.findUnique({ where: { doi }, select: { id: true } });
  return { doi, metadata: exists ? null : await crossref(doi) };
}

export async function importPaper(tx: Prisma.TransactionClient, prepared: Awaited<ReturnType<typeof prepareImport>>) {
  const { doi, metadata } = prepared;
  if (metadata) {
    const id = randomUUID();
    const inserted = await tx.$queryRaw<{ id: string }[]>`
      INSERT INTO "Paper" ("id", "doi", "source", "sourceId", "title", "journal", "publishedOn")
      VALUES (${id}, ${doi}, 'Crossref', ${doi}, ${metadata.title}, ${metadata.journal}, ${metadata.publishedOn})
      ON CONFLICT DO NOTHING
      RETURNING "id"
    `;
    if (inserted.length && metadata.authors.length) {
      await tx.paperAuthor.createMany({ data: metadata.authors.map((author) => ({ ...author, paperId: id })) });
    }
  }
  return tx.paper.findUniqueOrThrow({ where: { doi }, select: { id: true } });
}

export async function lockPaper(tx: Prisma.TransactionClient, id: string) {
  const [row] = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Paper" WHERE "id" = ${id} FOR UPDATE`;
  if (!row) missing();
}

export async function verifiedPapers(identityId: string, requestedPage?: string, size = 50, query = "") {
  const page = pageNumber(requestedPage, size);
  const rows = await db().paper.findMany({
    where: { ...paperSearchFilter(query), claims: { some: { identityId, status: "APPROVED" } } },
    select: paperFields, orderBy: [{ publishedOn: "desc" }, { id: "asc" }], skip: (page - 1) * size, take: size + 1,
  });
  return { items: rows.slice(0, size).map(paperDTO), page, next: rows.length > size ? page + 1 : null };
}
