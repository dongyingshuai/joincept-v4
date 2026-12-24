export function queryLink(base: string, key: string, value: string) {
  const link = new URL(base, "http://localhost");
  link.searchParams.set(key, value);
  return link.pathname + link.search + link.hash;
}

export function commentLink(base: string, id: string) {
  return queryLink(base.split("#", 1)[0], "comment", id) + "#comment-" + id;
}

export function caseLink(kind: "report" | "restriction", id: string) {
  return queryLink("/cases", kind, id) + "#" + kind + "-" + id;
}

export const groupRejectionSearch = "?application=rejected";
