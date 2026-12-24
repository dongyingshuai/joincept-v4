import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { normalizeDoi } from "@/server/doi";
import { RequestError, missing } from "@/server/http";

const work = z.object({
  message: z.object({
    DOI: z.string(),
    title: z.array(z.string()).nonempty(),
    "container-title": z.array(z.string()).optional(),
    author: z.array(z.object({
      name: z.string().optional(),
      given: z.string().optional(),
      family: z.string().optional(),
      affiliation: z.array(z.object({ name: z.string().optional() })).optional(),
    })).optional(),
    published: z.object({ "date-parts": z.array(z.array(z.number().int().positive())) }).optional(),
  }),
});

function apiOrigin() {
  const override = process.env.ACADEMIC_CROSSREF_TEST_URL;
  if (process.env.ACADEMIC_LOCAL_TEST === "1" && override && /^http:\/\/127\.0\.0\.1:\d+$/.test(override)) return override;
  return "https://api.crossref.org";
}

const sourceUnavailable = () => new RequestError(503, "source_unavailable");

async function fetchMetadata(doi: string, deadline: AbortSignal) {
  const url = new URL(`/works/${encodeURIComponent(doi)}`, apiOrigin());
  const contact = process.env.CROSSREF_MAILTO?.trim();
  if (contact) url.searchParams.set("mailto", contact);
  let response: Response;
  for (let attempt = 0; ; attempt++) {
    if (deadline.aborted) throw sourceUnavailable();
    try {
      response = await fetch(url, {
        cache: "no-store", signal: AbortSignal.any([deadline, AbortSignal.timeout(3500)]),
        headers: { Accept: "application/json", "User-Agent": "academic-platform/0.1" + (contact ? ` (mailto:${contact})` : "") },
      });
    } catch {
      if (attempt >= 1 || deadline.aborted) throw sourceUnavailable();
      await delay(450, undefined, { signal: deadline });
      continue;
    }
    if (response.status === 404) missing();
    if (response.ok) break;
    const retry = Number(response.headers.get("retry-after") ?? "0");
    if (attempt >= 1 || (response.status !== 429 && response.status < 500) || !Number.isFinite(retry) || retry > 1) {
      throw sourceUnavailable();
    }
    await response.body?.cancel();
    await delay(Math.max(500, retry * 1000), undefined, { signal: deadline });
  }
  const result = work.safeParse(await response.json().catch(() => null));
  if (!result.success || normalizeDoi(result.data.message.DOI) !== doi) throw sourceUnavailable();
  const record = result.data.message;
  const title = record.title[0].trim().slice(0, 1200);
  if (!title) throw sourceUnavailable();
  const dates = record.published?.["date-parts"][0]?.slice(0, 3);
  return {
    title, journal: record["container-title"]?.[0]?.trim().slice(0, 350) || null,
    publishedOn: dates?.length ? dates.map((part, index) => String(part).padStart(index ? 2 : 4, "0")).join("-") : null,
    authors: (record.author ?? []).slice(0, 300).flatMap((author, index) => {
      const name = (author.name || [author.given, author.family].filter(Boolean).join(" ")).trim().slice(0, 200);
      return name ? [{ position: index + 1, name, affiliation: author.affiliation?.[0]?.name?.slice(0, 300) || null }] : [];
    }),
  };
}

const inflight = new Map<string, ReturnType<typeof fetchMetadata>>();
let serial: Promise<unknown> = Promise.resolve();

export function crossref(doi: string) {
  const existing = inflight.get(doi);
  if (existing) return existing;
  if (inflight.size >= 6) throw sourceUnavailable();
  const deadline = new AbortController();
  const timeout = setTimeout(() => deadline.abort(), 8000);
  let started = false;
  const queued = serial.then(() => {
    if (deadline.signal.aborted) throw sourceUnavailable();
    started = true;
    return fetchMetadata(doi, deadline.signal);
  }).finally(() => { inflight.delete(doi); });
  const request = Promise.race([
    queued,
    new Promise<never>((_, reject) => deadline.signal.addEventListener("abort", () => reject(sourceUnavailable()), { once: true })),
  ]).finally(() => { clearTimeout(timeout); });
  inflight.set(doi, request);
  serial = queued.catch(() => {}).then(() => started ? delay(350) : undefined);
  return request;
}
