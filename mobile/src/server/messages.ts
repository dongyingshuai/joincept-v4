import { z } from "zod";
import type { DirectMessagePolicy, Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { requirePublished } from "@/server/community";
import { db } from "@/server/db";
import { missing, read, RequestError, resourceId, type Input } from "@/server/http";
import { cursorFilter, cursorPosition, pageWindow } from "@/server/pagination";
import { notify } from "@/server/notifications";
import { identityFields, identitySummary, lookupProfile } from "@/server/profiles";
import { searchTerms } from "@/server/search-terms";

export function directMessagePreferences(actor: Actor) {
  return { identityId: actor.current.id, revision: actor.revision, kind: actor.current.kind, policy: actor.profile.directMessagePolicy };
}

export async function setDirectMessagePolicy(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { policy } = read(z.object({ policy: z.enum(["ANYONE", "FOLLOWERS", "MUTUAL"]) }), input);
  await tx.identity.update({ where: { id: actor.current.id }, data: { directMessagePolicy: policy } });
  return {};
}

type SendBlock = "self" | "follow_required" | "mutual_required" | "awaiting_reply" | "blocked_contact" | "contact_unavailable";

async function lockContacts(tx: Prisma.TransactionClient, first: string, second: string) {
  await tx.$queryRaw`SELECT "id" FROM "Identity" WHERE "id" IN (${first}, ${second}) ORDER BY "id" FOR NO KEY UPDATE`;
}

function visibleConversation(owner: string, contact: string): Prisma.DirectMessageWhereInput {
  return { state: "VISIBLE", OR: [
    { senderId: owner, recipientId: contact, clearedForSender: false },
    { senderId: contact, recipientId: owner, clearedForRecipient: false },
  ] };
}

const settingKey = (ownerId: string, contactId: string) => ({ ownerId_contactId: { ownerId, contactId } });
const contactSettingFields = { pinned: true, muted: true, blocked: true } as const;

export async function directConversationSettings(actor: Actor, id: string) {
  const target = await lookupProfile(id);
  const me = actor.current.id;
  const [settings, edges] = await Promise.all([
    db().directConversationSetting.findUnique({ where: settingKey(me, id), select: contactSettingFields }),
    db().follow.findMany({
      where: { OR: [{ followerId: me, followingId: id }, { followerId: id, followingId: me }] },
      select: { followerId: true },
    }),
  ]);
  return { target, pinned: settings?.pinned ?? false, muted: settings?.muted ?? false, blocked: settings?.blocked ?? false,
    youFollow: edges.some(edge => edge.followerId === me), followsYou: edges.some(edge => edge.followerId === id) };
}

export async function changeDirectConversation(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, ...setting } = read(z.object({
    id: resourceId, pinned: z.boolean().optional(), muted: z.boolean().optional(), blocked: z.boolean().optional(),
  }).refine(value => [value.pinned, value.muted, value.blocked].some(flag => flag !== undefined)), input);
  const ownerId = actor.current.id;
  await lockContacts(tx, ownerId, id);
  const contact = await tx.identity.findUnique({ where: { id }, select: { ...identityFields, accountId: true } });
  if (!contact || !identitySummary(contact).name) missing();
  if (contact.accountId === actor.accountId) throw new RequestError(403, "self");
  return tx.directConversationSetting.upsert({
    where: settingKey(ownerId,id), create: { ownerId, contactId: id, ...setting }, update: setting, select: contactSettingFields,
  });
}

export async function clearDirectConversation(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id } = read(z.object({ id: resourceId }), input);
  const me = actor.current.id;
  await lockContacts(tx, me, id);
  await tx.directMessage.updateMany({
    where: { senderId: me, recipientId: id, clearedForSender: false }, data: { clearedForSender: true },
  });
  await tx.directMessage.updateMany({
    where: { senderId: id, recipientId: me, clearedForRecipient: false }, data: { clearedForRecipient: true },
  });
  return { id };
}

const directMessageFields = { id: true, body: true, senderId: true, createdAt: true } as const;
const directOrder: Prisma.DirectMessageOrderByWithRelationInput[] = [{ createdAt: "desc" }, { id: "desc" }];

export async function searchDirectConversation(actor: Actor, id: string, query: string, before?: string, incoming = false) {
  if (!resourceId.safeParse(id).success) missing();
  const terms = searchTerms(query);
  if (!terms.length && !incoming) return { items: [], next: null };
  const where = visibleConversation(actor.current.id, id);
  const rows = await db().directMessage.findMany({
    where: { ...where, ...(incoming && { senderId: id }), AND: [
      cursorFilter(before) ?? {},
      ...(terms.length ? [{ OR: terms.map(term => ({ body: { contains: term, mode: "insensitive" as const } })) }] : []),
    ] },
    orderBy: directOrder, take: 31, select: directMessageFields,
  });
  return pageWindow(rows, 30);
}

async function messagePermission(tx: Prisma.TransactionClient, actor: Actor, target: {
  id: string; accountId: string; directMessagePolicy: DirectMessagePolicy;
}): Promise<{ block: SendBlock | null; firstMessage: boolean }> {
  if (target.accountId === actor.accountId) return { block: "self", firstMessage: false };
  const senderId = actor.current.id;
  const blocks = await tx.directConversationSetting.findMany({
    where: { blocked: true, OR: [{ ownerId: senderId, contactId: target.id }, { ownerId: target.id, contactId: senderId }] },
    select: { ownerId: true },
  });
  if (blocks.length) {
    const ownBlock = blocks.some(row => row.ownerId === senderId);
    return { block: ownBlock ? "blocked_contact" : "contact_unavailable", firstMessage: false };
  }
  // A recipient can reply to someone who reached out, even if that sender limits new conversations.
  const incoming = await tx.directMessage.findFirst({
    where: { senderId: target.id, recipientId: senderId, state: { in: ["VISIBLE", "WITHDRAWN"] } },
    select: { id: true },
  });
  if (incoming) return { block: null, firstMessage: false };
  // A withdrawn introduction still uses the one-message allowance.
  const outgoing = await tx.directMessage.findFirst({ where: { senderId, recipientId: target.id }, select: { id: true } });
  if (outgoing) return { block: "awaiting_reply", firstMessage: false };
  if (target.directMessagePolicy !== "ANYONE") {
    const edges = await tx.follow.findMany({
      where: { OR: [{ followerId: senderId, followingId: target.id }, { followerId: target.id, followingId: senderId }] },
      select: { followerId: true },
    });
    if (target.directMessagePolicy === "MUTUAL" && edges.length !== 2) {
      return { block: "mutual_required", firstMessage: false };
    }
    if (target.directMessagePolicy === "FOLLOWERS" && !edges.some(edge => edge.followerId === senderId)) {
      return { block: "follow_required", firstMessage: false };
    }
  }
  return { block: null, firstMessage: true };
}

export async function sendMessage(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id, body, requestKey } = read(z.object({ id: resourceId, body: z.string().trim().min(1).max(1500), requestKey: resourceId.optional() }), input);
  const senderId = actor.current.id;
  await lockContacts(tx,senderId,id);
  const target = await tx.identity.findUnique({ where: { id }, select: { ...identityFields, accountId: true, directMessagePolicy: true } });
  if (!target || !identitySummary(target).name) missing();
  if (target.accountId === actor.accountId) throw new RequestError(409, "state_changed");

  if (requestKey) {
    const existing = await tx.directMessage.findUnique({
      where: { senderId_requestKey: { senderId, requestKey } }, select: { id: true, recipientId: true, body: true },
    });
    if (existing) {
      if (existing.recipientId !== id || existing.body !== body) throw new RequestError(409, "state_changed");
      return { id: existing.id };
    }
  }
  const { block: blocked } = await messagePermission(tx, actor, target);
  if (blocked) throw new RequestError(403, blocked);
  const count = await tx.directMessage.count({ where: { senderId, createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (count >= 25) throw new RequestError(429, "rate_limited");
  const message = await tx.directMessage.create({ data: { senderId, recipientId: id, body, requestKey, createdAt: new Date() }, select: { id: true } });
  const settings = await tx.directConversationSetting.findUnique({ where: settingKey(id,senderId), select: { muted: true } });
  if (!settings?.muted) await notify(tx, {
    eventId: message.id, recipients: [id], kind: "DIRECT_MESSAGE", targetPath: `/messages/${senderId}`,
  });
  return message;
}

export async function withdrawMessage(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id } = read(z.object({ id: resourceId }), input);
  const where = { id, senderId: actor.current.id };
  const changed = await tx.directMessage.updateMany({ where: { ...where, state: "VISIBLE" }, data: { state: "WITHDRAWN" } });
  if (!changed.count && !(await tx.directMessage.findFirst({ where: { ...where, state: "WITHDRAWN" }, select: { id: true } }))) missing();
  return { id };
}

export async function messages(actor: Actor, withId: string, before?: string) {
  const target = await lookupProfile(withId);
  const me = actor.current.id;
  return db().$transaction(async tx => {
    const permissionTarget = await tx.identity.findUniqueOrThrow({
      where: { id: withId }, select: { id: true, accountId: true, directMessagePolicy: true },
    });
    const permission = await messagePermission(tx, actor, permissionTarget);
    const rows = await tx.directMessage.findMany({
      where: { ...visibleConversation(me,withId), AND: cursorFilter(before) },
      orderBy: directOrder, take: 101, select: directMessageFields,
    });
    const { items, next } = pageWindow(rows, 100);
    return { target, messages: items.reverse(), next, sendBlock: permission.block, firstMessage: permission.firstMessage };
  }, { isolationLevel: "RepeatableRead" });
}

export async function conversations(actor: Actor, before?: string) {
  const me = actor.current.id;
  const cursor = cursorPosition(before);
  const limit = 100;
  const rows = await db().$queryRaw<{ id: string; createdAt: Date; body: string; pinned: boolean }[]>`
    WITH latest AS (
      SELECT DISTINCT ON ("personId") "personId" AS "id", "createdAt", "body"
      FROM (
      SELECT "recipientId" AS "personId", "id" AS "messageId", "createdAt", "body" FROM "DirectMessage"
      WHERE "senderId" = ${me} AND "state" = 'VISIBLE' AND NOT "clearedForSender"
      UNION ALL
      SELECT "senderId" AS "personId", "id" AS "messageId", "createdAt", "body" FROM "DirectMessage"
      WHERE "recipientId" = ${me} AND "state" = 'VISIBLE' AND NOT "clearedForRecipient"
      ) AS contacts
      ORDER BY "personId", "createdAt" DESC, "messageId" DESC
    ), ordered AS (
      SELECT latest.*, COALESCE(settings.pinned,false) AS pinned FROM latest
      LEFT JOIN "DirectConversationSetting" settings ON settings."ownerId"=${me} AND settings."contactId"=latest.id
    )
    SELECT * FROM ordered WHERE ${cursor?.createdAt ?? null}::timestamp IS NULL OR
      (pinned, "createdAt", "id") < (COALESCE((SELECT pinned FROM "DirectConversationSetting"
        WHERE "ownerId"=${me} AND "contactId"=${cursor?.id ?? null}),false),
        ${cursor?.createdAt ?? null}::timestamp,${cursor?.id ?? null}::text)
    ORDER BY pinned DESC, "createdAt" DESC, "id" DESC
    LIMIT ${limit + 1}
  `;
  const { items: recent, next } = pageWindow(rows, limit);
  if (!recent.length) return { items: [], next: null };
  const records = await db().identity.findMany({
    where: { id: { in: recent.map((item) => item.id) } }, select: identityFields,
  });
  const names = new Map(records.map((person) => [person.id, identitySummary(person)]));
  const items = recent.flatMap(({ id: personId, createdAt: lastAt, body, pinned }) => {
    const person = names.get(personId);
    return person ? [{ person, lastAt, lastBody: body, pinned }] : [];
  });
  return { items, next };
}

export function accountSecurity(actor: Actor) {
  return db().accountSecurityMessage.findMany({
    where: { accountId: actor.accountId }, select: { id: true, kind: true, createdAt: true },
    orderBy: { createdAt: "desc" }, take: 20,
  });
}
