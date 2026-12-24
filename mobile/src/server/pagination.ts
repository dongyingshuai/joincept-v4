import { resourceId } from "@/server/http";

type Position = { createdAt: Date; id: string };
type Direction = "asc" | "desc";

export function cursorPosition(cursor: string | undefined): Position | undefined {
  if (typeof cursor !== "string" || cursor.length > 70) return undefined;
  const [time, id, extra] = cursor.split("~");
  const createdAt = new Date(time);
  if (extra !== undefined || !resourceId.safeParse(id).success || !Number.isFinite(createdAt.getTime()) || createdAt.toISOString() !== time) return undefined;
  return { createdAt, id };
}

export function cursorFilter(cursor: string | undefined, direction: Direction = "desc") {
  const position = cursorPosition(cursor);
  if (!position) return undefined;
  const { createdAt, id } = position;
  const operator = direction === "desc" ? "lt" : "gt";
  return { OR: [{ createdAt: { [operator]: createdAt } }, { createdAt, id: { [operator]: id } }] };
}

export function pageWindow<T extends Position>(rows: T[], limit: number) {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const next = rows.length > limit && last ? `${last.createdAt.toISOString()}~${last.id}` : null;
  return { items, next };
}

export function pageNumber(value: string | null | undefined, size: number) {
  const parsed = typeof value === "string" && /^\d{1,8}$/.test(value) ? Number(value) : 1;
  return parsed >= 1 && parsed <= Math.floor(2_147_483_647 / size) ? parsed : 1;
}

export const threadPageSize = 80;
