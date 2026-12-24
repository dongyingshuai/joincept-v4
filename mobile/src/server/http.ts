import { randomUUID } from "node:crypto";
import { z } from "zod";
import { appOrigin } from "@/server/auth";

export class RequestError extends Error {
  constructor(public readonly status: number, public readonly code: string) {
    super(code);
  }
}

export const privateHeaders = { "Cache-Control": "private, no-store" };

export type Input = Record<string, unknown>;

export function read<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new RequestError(400, "invalid");
  return parsed.data;
}

export const resourceId = z.uuid();
export const kind = z.enum(["ACADEMIC", "COMMUNITY"]);
export const optionalText = (limit: number) => z.string().trim().max(limit).optional().default("");

export function missing(): never {
  throw new RequestError(404, "missing");
}

export function deny(): never {
  throw new RequestError(403, "forbidden");
}

export function requireSameOrigin(request: Request) {
  if (request.headers.get("origin") !== appOrigin()) deny();
}

export function mediaType(request: Request) {
  return request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
}

export async function readBody(request: Request, limit: number) {
  const length = request.headers.get("content-length");
  if (length && Number(length) > limit) throw new RequestError(413, "too_large");
  const reader = request.body?.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  if (reader) {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > limit) {
          void reader.cancel().catch(() => {});
          throw new RequestError(413, "too_large");
        }
        chunks.push(new Uint8Array(value));
      }
    } finally {
      reader.releaseLock();
    }
  }
  return new Blob(chunks);
}

export async function requestData(request: Request, { multipart = false, limit = 65_536 } = {}): Promise<Input> {
  requireSameOrigin(request);
  const type = mediaType(request);
  if (type !== "application/json" && type !== "application/x-www-form-urlencoded" && !(multipart && type === "multipart/form-data")) {
    throw new RequestError(415, "invalid");
  }
  const bytes = await readBody(request, type === "multipart/form-data" ? 5_300_000 : limit);
  const body = new Response(bytes, { headers: { "Content-Type": request.headers.get("content-type")! } });
  try {
    if (type === "application/json") return read(z.record(z.string(), z.unknown()), await body.json());
    const fields = await body.formData();
    const seen = new Set<string>();
    for (const name of fields.keys()) {
      if (seen.has(name)) throw new RequestError(400, "invalid");
      seen.add(name);
    }
    return Object.fromEntries(fields);
  } catch {
    throw new RequestError(400, "invalid");
  }
}

export function returnLocation(input: unknown) {
  if (typeof input !== "string" || !input.startsWith("/") || input.startsWith("//") || input.includes("\\")) return null;
  const url = new URL(input, appOrigin());
  return url.origin === appOrigin() ? url : null;
}

export function failure(error: unknown, back?: URL | null) {
  const status = error instanceof RequestError ? error.status : 500;
  const code = error instanceof RequestError ? error.code : "unavailable";
  const headers = new Headers(privateHeaders);
  if (status === 429) headers.set("Retry-After", "60");
  if (status === 500) {
    const internalCode = error instanceof Error && "code" in error && typeof error.code === "string" && /^[A-Z0-9_]{1,12}$/.test(error.code) ? error.code : undefined;
    const requestId = randomUUID();
    headers.set("X-Request-Id", requestId);
    console.error(JSON.stringify({ event: "request_failed", requestId, code: internalCode }));
  }
  if (back && status !== 401) {
    back.searchParams.set("notice", code);
    headers.set("Location", back.toString());
    return new Response(null, { status: 303, headers });
  }
  return Response.json({ error: code }, { status, headers });
}
