export function normalizeDoi(input: string) {
  let doi = input.trim().replace(/^doi:\s*/i, "");
  if (/^https?:\/\//i.test(doi)) {
    try {
      const url = new URL(doi);
      if (!["doi.org", "dx.doi.org"].includes(url.hostname) || url.username || url.password || url.port) return null;
      doi = decodeURIComponent(url.pathname.slice(1));
    } catch {
      return null;
    }
  }
  if (doi.length > 250 || !/^10\.\d{4,9}\/[^\s\p{C}]+$/iu.test(doi)) return null;
  return doi.toLowerCase();
}

export function doiUrl(doi: string) {
  return "https://doi.org/" + doi.split("/").map(encodeURIComponent).join("/");
}
