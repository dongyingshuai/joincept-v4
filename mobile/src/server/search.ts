import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";
import { countSearchPosts, countSearchTopics, feedPage, topics } from "@/server/community";
import { countSearchGroups, searchGroups } from "@/server/groups";
import { countSearchPapers, papers, suggestPapers } from "@/server/papers";
import { identityFields, identitySummary } from "@/server/profiles";
import { searchTerms } from "@/server/search-terms";
import { pageNumber } from "@/server/pagination";

export const searchTypes = { all: "全部", posts: "动态", questions: "提问", papers: "论文", academics: "学者", groups: "群组", topics: "话题" } as const;
export type SearchType = keyof typeof searchTypes;
const pageSizes = { standard: 20, groups: 36, topics: 12 };

export function parseSearchType(value: string | null | undefined): SearchType {
  return typeof value === "string" && Object.hasOwn(searchTypes, value) ? value as SearchType : "all";
}

function academicSearchFilter(terms: string[]): Prisma.IdentityWhereInput {
  return {
    kind: "ACADEMIC",
    academicProfile: {
      name: { not: null },
      OR: terms.flatMap((term) => ["name", "institution", "field"].map((key) => ({ [key]: { contains: term, mode: "insensitive" } }))),
    },
  };
}

async function academics(terms: string[], take = 20, skip?: number) {
  const rows = await db().identity.findMany({
    where: academicSearchFilter(terms),
    select: identityFields, orderBy: { id: "asc" }, take, skip,
  });
  return rows.map((row) => ({ ...identitySummary(row), institution: row.academicProfile!.institution, field: row.academicProfile!.field }));
}

function searchTotal(type: SearchType, query: string, terms: string[]) {
  if (type === "all") return undefined;
  if (!terms.length) return 0;
  switch (type) {
    case "posts": return countSearchPosts(query);
    case "questions": return countSearchPosts(query, true);
    case "papers": return countSearchPapers(query);
    case "academics": return db().identity.count({ where: academicSearchFilter(terms) });
    case "groups": return countSearchGroups(terms);
    case "topics": return countSearchTopics(terms);
  }
}

export async function searchSite(query: string, type: SearchType, requestedPage?: string | null) {
  const terms = searchTerms(query);
  const include = (option: SearchType) => terms.length > 0 && (type === "all" || type === option);
  const page = type === "all" ? 1 : pageNumber(requestedPage, pageSizes.groups);
  const window = (size: number) => ({ skip: (page - 1) * size, take: type === "all" ? size : size + 1 });
  const standard = window(pageSizes.standard);
  const groupWindow = window(pageSizes.groups);
  const [posts, questions, publications, scholars, groups, tags, total] = await Promise.all([
    include("posts") ? feedPage({ query, skip: standard.skip }) : null,
    include("questions") ? feedPage({ query, questions: true, skip: standard.skip }) : null,
    include("papers") ? papers(query, standard) : [],
    include("academics") ? academics(terms, standard.take, standard.skip) : [],
    include("groups") ? searchGroups(terms, groupWindow.take, groupWindow.skip) : [],
    include("topics") ? topics(query, window(pageSizes.topics)) : [],
    searchTotal(type, query, terms),
  ]);
  const hasMore = Boolean(posts?.next || questions?.next) || publications.length > pageSizes.standard || scholars.length > pageSizes.standard
    || groups.length > pageSizes.groups || tags.length > pageSizes.topics;
  return {
    page, next: type !== "all" && hasMore ? page + 1 : null, total,
    results: {
      posts: posts?.items ?? [], questions: questions?.items ?? [], papers: publications.slice(0, pageSizes.standard),
      academics: scholars.slice(0, pageSizes.standard), groups: groups.slice(0, pageSizes.groups), topics: tags.slice(0, pageSizes.topics),
    },
  };
}

export async function searchSuggestions(input: string, type: SearchType) {
  const query = input.trim();
  if (query.length < 2 || query.length > 80) return [];
  const terms = searchTerms(query);
  const [publications, scholars, groups] = await Promise.all([
    type === "all" || type === "papers" ? suggestPapers(query) : [],
    type === "all" || type === "academics" ? academics(terms, 3) : [],
    type === "all" || type === "groups" ? searchGroups(terms, 3) : [],
  ]);
  return [
    ...publications.map(({ id, title }) => ({ href: `/papers/${id}`, label: title, type: "papers" })),
    ...scholars.flatMap(({ id, name }) => name ? [{ href: `/profiles/${id}`, label: name, type: "academics" }] : []),
    ...groups.map(({ id, name }) => ({ href: `/groups/${id}`, label: name, type: "groups" })),
  ];
}
