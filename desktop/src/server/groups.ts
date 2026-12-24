import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { requirePublished } from "@/server/community";
import { db } from "@/server/db";
import { deny, missing, read, RequestError, resourceId, type Input } from "@/server/http";
import { commentLink, groupRejectionSearch } from "@/lib/links";
import { cursorFilter, cursorPosition, pageWindow, threadPageSize } from "@/server/pagination";
import { visibleThreadParents } from "@/server/thread-links";
import { notify } from "@/server/notifications";
import { identityFields, identitySummary } from "@/server/profiles";

export const groupTypes = { PUBLIC: "公开群", APPLY: "申请加入", PRIVATE: "邀请制私密群" } as const;
export const roleLabels = { OWNER: "群主", ADMIN: "管理员", MEMBER: "成员" } as const;

const visibility = z.enum(["PUBLIC", "APPLY", "PRIVATE"]);
const visible = "VISIBLE" as const;
const active = "ACTIVE" as const;
const publicGroups = { visibility: { not: "PRIVATE" } } satisfies Prisma.GroupWhereInput;
const groupKey = z.object({ id: resourceId });

const groupFields = {
  id: true, name: true, description: true, topic: true, visibility: true, creatorId: true,
  _count: { select: { memberships: { where: { status: active } } } },
} satisfies Prisma.GroupSelect;

type GroupRecord = Prisma.GroupGetPayload<{ select: typeof groupFields }>;

function summary({ _count, ...group }: GroupRecord) {
  return { ...group, memberCount: _count.memberships };
}

const groupPostFields = {
  id: true, title: true, body: true, createdAt: true, author: { select: identityFields },
  _count: { select: { comments: { where: { state: visible } } } },
} satisfies Prisma.GroupPostSelect;

function groupPostDTO(row: Prisma.GroupPostGetPayload<{ select: typeof groupPostFields }>) {
  const { _count, author, ...post } = row;
  return { ...post, author: identitySummary(author), replyCount: _count.comments };
}

function groupSearchFilter(queries: string[]): Prisma.GroupWhereInput {
  const match = queries.flatMap((query) => ["name", "description", "topic"].map((key) => ({ [key]: { contains: query, mode: "insensitive" } })));
  return { state: visible, ...(match.length && { OR: match }) };
}

export function countSearchGroups(queries: string[]) {
  return db().group.count({ where: { ...groupSearchFilter(queries), ...publicGroups } });
}

async function groupRows(actor: Actor | null, mine: boolean, queries: string[], take: number, before?: string, skip?: number) {
  if (mine && !actor) throw new RequestError(401, "login");
  const membership = mine ? { memberships: { some: { identityId: actor!.current.id, status: active } } } : publicGroups;
  return db().group.findMany({
    where: { ...groupSearchFilter(queries), ...membership, AND: cursorFilter(before) },
    select: { ...groupFields, createdAt: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take, skip,
  });
}

function directoryEntry({ createdAt: _createdAt, ...group }: GroupRecord & { createdAt: Date }) {
  return summary(group);
}

export async function searchGroups(queries: string[], take = 36, skip?: number) {
  return (await groupRows(null, false, queries, take, undefined, skip)).map(directoryEntry);
}

export async function groupDirectory(actor: Actor | null, mine: boolean, before?: string, query = "", preview = false) {
  const { items, next } = pageWindow(await groupRows(actor, mine, query ? [query] : [], 37, before), 36);
  const groups = items.map(directoryEntry);
  if (!preview || !mine || !actor || !groups.length) return { items: groups, next };
  const rows = await db().$queryRaw<{
    groupId: string; chatRemark: string; chatPinned: boolean; chatMuted: boolean; body: string | null; createdAt: Date | null;
  }[]>`
    SELECT membership."groupId", membership."chatRemark", membership."chatPinned", membership."chatMuted",
           message."body", message."createdAt"
    FROM "GroupMembership" membership
    JOIN "Group" g ON g."id" = membership."groupId" AND g."state" = 'VISIBLE'
    LEFT JOIN LATERAL (
      SELECT "body", "createdAt" FROM "GroupChatMessage"
      WHERE "groupId" = membership."groupId"
        AND (membership."chatClearedAt" IS NULL OR "createdAt" > membership."chatClearedAt")
      ORDER BY "createdAt" DESC, "id" DESC LIMIT 1
    ) message ON TRUE
    WHERE membership."groupId" = ANY(${groups.map(({ id }) => id)}::text[])
      AND membership."identityId" = ${actor.current.id} AND membership."status" = 'ACTIVE'
  `;
  const memberGroups = new Map(rows.map((row) => [row.groupId, row]));
  return { items: groups.flatMap((group) => {
    const row = memberGroups.get(group.id);
    return row ? [{ ...group, chatRemark: row.chatRemark, chatPinned: row.chatPinned, chatMuted: row.chatMuted,
      lastMessage: row.createdAt ? { body: row.body, createdAt: row.createdAt } : null }] : [];
  }), next };
}

const chatSettings = { chatNickname: true, chatRemark: true, chatPinned: true, chatMuted: true, chatClearedAt: true } as const;

async function accessGroup(tx: Prisma.TransactionClient, id: string, actor: Actor | null, write = false) {
  if (!resourceId.safeParse(id).success) missing();
  if (write) {
    const rows = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Group" WHERE "id" = ${id} AND "state" = 'VISIBLE' FOR UPDATE`;
    if (!rows.length) missing();
  }
  const found = await tx.group.findFirst({ where: { id, state: visible }, select: { ...groupFields, announcement: true } });
  if (!found) missing();
  const member = actor ? await tx.groupMembership.findUnique({
    where: { groupId_identityId: { groupId: id, identityId: actor.current.id } },
    select: { role: true, status: true, ...chatSettings },
  }) : null;
  const isMember = member?.status === active;
  const isManager = isMember && (member.role === "OWNER" || member.role === "ADMIN");
  return { group: found, member, isMember, isManager };
}

function protectGroup(scope: Awaited<ReturnType<typeof accessGroup>>) {
  if (scope.group.visibility === "PRIVATE" && !scope.isMember) missing();
}

const chatPageSize = 40;

export async function groupChat(id: string, actor: Actor, before?: string, query = "") {
  return db().$transaction(async (tx) => {
    const scope = await accessGroup(tx, id, actor);
    if (!scope.isMember) missing();
    const rows = await tx.groupChatMessage.findMany({
      where: {
        groupId: id, AND: cursorFilter(before),
        createdAt: scope.member?.chatClearedAt ? { gt: scope.member.chatClearedAt } : undefined,
        body: query ? { contains: query, mode: "insensitive" } : undefined,
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: chatPageSize + 1,
      select: { id: true, body: true, createdAt: true, sender: { select: identityFields } },
    });
    const { items, next } = pageWindow(rows, chatPageSize);
    const nicknames = await tx.groupMembership.findMany({
      where: { groupId: id, identityId: { in: items.map(({ sender }) => sender.id) }, chatNickname: { not: "" } },
      select: { identityId: true, chatNickname: true },
    });
    const names = new Map(nicknames.map(({ identityId, chatNickname }) => [identityId, chatNickname]));
    return { group: summary(scope.group), items: items.map(({ sender, ...message }) => ({
      ...message, sender: identitySummary(sender), nickname: names.get(sender.id), mine: sender.id === actor.current.id,
    })), next };
  }, { isolationLevel: "RepeatableRead" });
}

function latestGroupMessage(tx: Prisma.TransactionClient, groupId: string) {
  return tx.groupChatMessage.findFirst({
    where: { groupId }, orderBy: { createdAt: "desc" }, select: { createdAt: true },
  });
}

const groupMessageInput = groupKey.extend({ body: z.string().trim().min(1).max(1500), requestKey: resourceId });

export async function sendGroupMessage(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id: groupId, body, requestKey } = read(groupMessageInput, input);
  const scope = await accessGroup(tx, groupId, actor, true);
  if (!scope.isMember) missing();
  const senderId = actor.current.id;
  const previous = await tx.groupChatMessage.findUnique({
    where: { groupId_senderId_requestKey: { groupId, senderId, requestKey } },
    select: { id: true, body: true },
  });
  if (previous) {
    if (previous.body !== body) throw new RequestError(409, "conflict");
    return { id: previous.id };
  }
  const latest = await latestGroupMessage(tx, groupId);
  const createdAt = new Date(Math.max(Date.now(), (latest?.createdAt.getTime() ?? 0) + 1));
  const message = await tx.groupChatMessage.create({ data: { groupId, senderId, body, requestKey, createdAt }, select: { id: true } });
  const readers = await tx.groupMembership.findMany({
    where: { groupId, status: active, chatMuted: false, identityId: { not: senderId } }, select: { identityId: true },
  });
  await notify(tx, {
    eventId: message.id, recipients: readers.map(({ identityId }) => identityId), kind: "GROUP",
    targetPath: `/groups/${groupId}`, groupId,
  });
  return message;
}

export async function changeGroupChat(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, clear, ...settings } = read(groupKey.extend({
    chatNickname: z.string().trim().max(70).optional(),
    chatRemark: z.string().trim().max(80).optional(),
    chatPinned: z.boolean().optional(),
    chatMuted: z.boolean().optional(),
    clear: z.literal(true).optional(),
  }), input);
  if (!(await accessGroup(tx, id, actor, true)).isMember) missing();
  const latest = clear ? await latestGroupMessage(tx, id) : null;
  return tx.groupMembership.update({
    where: { groupId_identityId: { groupId: id, identityId: actor.current.id } },
    data: { ...settings, chatClearedAt: latest?.createdAt }, select: chatSettings,
  });
}

export async function groupPage(id: string, actor: Actor | null, options: {
  postsBefore?: string; membersBefore?: string; membersView?: "active" | "pending";
} = {}) {
  return db().$transaction(async (tx) => {
    const access = await accessGroup(tx, id, actor);
    protectGroup(access);
    const { group, member, isMember, isManager } = access;
    const canRead = isMember || group.visibility === "PUBLIC";
    const posts = pageWindow(canRead ? await tx.groupPost.findMany({
        where: { groupId: id, state: visible, AND: cursorFilter(options.postsBefore) }, select: groupPostFields,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 37,
      }) : [], 36);
    const memberLimit = options.membersView ? 30 : 150;
    const position = cursorPosition(options.membersBefore);
    const statuses = options.membersView === "pending" ? ["PENDING" as const]
      : options.membersView === "active" || !isManager ? [active] : [active, "PENDING" as const];
    const rows = isMember && (options.membersView !== "pending" || isManager) ? await tx.groupMembership.findMany({
        where: {
          groupId: id, status: { in: statuses }, OR: position ? [
            { createdAt: { gt: position.createdAt } }, { createdAt: position.createdAt, identityId: { gt: position.id } },
          ] : undefined,
        },
        select: { identity: { select: identityFields }, identityId: true, role: true, status: true, createdAt: true },
        orderBy: [{ createdAt: "asc" }, { identityId: "asc" }], take: memberLimit + 1,
      }) : [];
    const members = pageWindow(rows.map((row) => ({ ...row, id: row.identityId })), memberLimit);
    return {
      group: { ...summary(group), announcement: canRead ? group.announcement : "" },
      current: member?.status === "LEFT" ? null : member,
      posts: posts.items.map(groupPostDTO), postsNext: posts.next,
      members: members.items.map(({ identity, role, status }) => ({ role, status, identity: identitySummary(identity) })), membersNext: members.next,
      canRead, isMember, isManager,
    };
  }, { isolationLevel: "RepeatableRead" });
}

const threadFields = {
  id: true, body: true, parentId: true, createdAt: true, author: { select: identityFields },
} satisfies Prisma.GroupPostCommentSelect;

export async function groupPostPage(groupId: string, postId: string, actor: Actor | null, before?: string, anchor?: string) {
  if (!resourceId.safeParse(postId).success) missing();
  return db().$transaction(async (tx) => {
    const access = await accessGroup(tx, groupId, actor);
    if (!access.isMember && access.group.visibility !== "PUBLIC") missing();
    const post = await tx.groupPost.findFirst({ where: { id: postId, groupId, state: visible }, select: groupPostFields });
    if (!post) missing();
    const rows = await tx.groupPostComment.findMany({
      where: { postId, state: visible, AND: cursorFilter(before) },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: threadPageSize + 1, select: threadFields,
    });
    const { items: comments, next } = pageWindow(rows, threadPageSize);
    if (resourceId.safeParse(anchor).success && !comments.some((item) => item.id === anchor)) {
      const focus = await tx.groupPostComment.findFirst({ where: { id: anchor, postId, state: visible }, select: threadFields });
      if (focus) comments.push(focus);
    }
    const thread = await visibleThreadParents(comments, (ids) => tx.groupPostComment.findMany({
      where: { id: { in: ids }, postId, state: visible }, select: { id: true },
    }));
    return {
      group: { id: access.group.id, name: access.group.name }, post: groupPostDTO(post), canComment: access.isMember, next,
      comments: thread.reverse().map(({ author, ...entry }) => ({
        ...entry, author: identitySummary(author),
      })),
    };
  }, { isolationLevel: "RepeatableRead" });
}

const groupInfo = z.object({
    name: z.string().trim().min(2).max(80), description: z.string().trim().min(1).max(1000),
    topic: z.string().trim().min(1).max(32), visibility,
});

export async function createGroup(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const data = read(groupInfo, input);
  return tx.group.create({
    data: { ...data, creatorId: actor.current.id, memberships: { create: { identityId: actor.current.id, status: active, role: "OWNER" } } },
    select: { id: true },
  });
}

export async function editGroup(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, ...settings } = read(groupInfo.extend({ id: resourceId }), input);
  const access = await accessGroup(tx, id, actor, true);
  protectGroup(access);
  if (access.member?.role !== "OWNER" || !access.isMember) deny();
  await tx.group.update({ where: { id }, data: settings });
  return { id };
}

export async function joinGroup(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id } = read(groupKey, input);
  const access = await accessGroup(tx, id, actor, true);
  if (access.member?.status === active ||
    (access.member?.status === "PENDING" && access.group.visibility === "APPLY")) return { id, status: access.member.status };
  const identityId = actor.current.id;
  if (access.group.visibility === "PRIVATE") {
    const claimed = await tx.groupInvitation.updateMany({
      where: { groupId: id, recipientId: identityId, consumedAt: null, expiresAt: { gt: new Date() } }, data: { consumedAt: new Date() },
    });
    if (!claimed.count) missing();
  }
  const status = access.group.visibility === "APPLY" ? "PENDING" : active;
  const compound = { groupId: id, identityId };
  await tx.groupMembership.upsert({
    where: { groupId_identityId: compound }, update: { status, role: "MEMBER" }, create: { ...compound, status },
  });
  if (status === "PENDING") {
    const managers = await tx.groupMembership.findMany({
      where: { groupId: id, status: active, role: { in: ["OWNER", "ADMIN"] } }, select: { identityId: true },
    });
    await notify(tx, { eventId: randomUUID(), recipients: managers.map((row) => row.identityId), kind: "GROUP", targetPath: `/groups/${id}?members=pending#members`, groupId: id });
  }
  return { id, status };
}

export async function leaveGroup(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id } = read(groupKey, input);
  const context = await accessGroup(tx, id, actor, true);
  protectGroup(context);
  if (!context.member || context.member.status === "LEFT") return { id };
  if (context.member.role === "OWNER") {
    if (context.group._count.memberships > 1) throw new RequestError(409, "transfer_needed");
    await tx.group.update({ where: { id }, data: { state: "WITHDRAWN" } });
  }
  const latest = await latestGroupMessage(tx, id);
  await tx.groupMembership.update({
    where: { groupId_identityId: { groupId: id, identityId: actor.current.id } },
    data: { status: "LEFT", role: "MEMBER", chatNickname: "", chatRemark: "", chatPinned: false,
      chatMuted: false, chatClearedAt: latest?.createdAt },
  });
  return { id };
}

export async function invite(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, identityId } = read(z.object({
    id: resourceId,
    identityId: z.string().trim().max(300).transform((value) => value.match(/\/profiles\/([0-9a-f-]+)\/?$/i)?.[1] ?? value).pipe(resourceId),
  }), input);
  const context = await accessGroup(tx, id, actor, true);
  protectGroup(context);
  if (!context.isManager || context.group.visibility !== "PRIVATE") deny();
  const target = await tx.identity.findUnique({ where: { id: identityId }, select: identityFields });
  if (!target || !identitySummary(target).name) missing();
  const alreadyMember = await tx.groupMembership.findUnique({
    where: { groupId_identityId: { groupId: id, identityId } }, select: { status: true },
  });
  if (alreadyMember?.status === active) return { id };
  const key = { groupId: id, recipientId: identityId };
  const existing = await tx.groupInvitation.findUnique({ where: { groupId_recipientId: key } });
  if (existing && !existing.consumedAt && existing.expiresAt > new Date()) return { id };
  const payload = { expiresAt: new Date(Date.now() + 7 * 24 * 3600_000), consumedAt: null };
  await tx.groupInvitation.upsert({ where: { groupId_recipientId: key }, create: { ...key, ...payload }, update: payload });
  await notify(tx, { eventId: randomUUID(), recipients: [identityId], kind: "GROUP", targetPath: "/inbox/invitations" });
  return { id };
}

export async function invitations(actor: Actor) {
  const rows = await db().groupInvitation.findMany({
    where: { recipientId: actor.current.id, consumedAt: null, expiresAt: { gt: new Date() }, group: { state: visible, visibility: "PRIVATE" } },
    select: { group: { select: { id: true, name: true, description: true } }, expiresAt: true },
    orderBy: { expiresAt: "desc" }, take: 40,
  });
  return rows;
}

export async function manageMember(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, identityId, action } = read(z.object({
    id: resourceId, identityId: resourceId, action: z.enum(["approve", "reject", "remove", "promote", "demote", "transfer"]),
  }), input);
  const context = await accessGroup(tx, id, actor, true);
  protectGroup(context);
  if (!context.isManager || identityId === actor.current.id) deny();
  const where = { groupId_identityId: { groupId: id, identityId } };
  const target = await tx.groupMembership.findUnique({ where });
  if (!target) missing();
  if (target.role === "OWNER" || (context.member?.role !== "OWNER" && target.role !== "MEMBER")) deny();
  if (action === "approve" || action === "reject") {
    if (target.status !== "PENDING") throw new RequestError(409, "state_changed");
    await tx.groupMembership.update({ where, data: { status: action === "approve" ? active : "LEFT" } });
    const targetPath = `/groups/${id}${action === "reject" ? groupRejectionSearch : ""}`;
    await notify(tx, { eventId: randomUUID(), recipients: [identityId], kind: "GROUP", groupId: id, targetPath });
  } else {
    if (target.status !== active) throw new RequestError(409, "state_changed");
    if (action === "remove") {
      await tx.groupMembership.update({ where, data: { status: "LEFT", role: "MEMBER" } });
    } else {
      if (context.member?.role !== "OWNER") deny();
      if (action === "transfer") {
        await tx.groupMembership.update({ where: { groupId_identityId: { groupId: id, identityId: actor.current.id } }, data: { role: "ADMIN" } });
      }
      await tx.groupMembership.update({ where, data: { role: action === "transfer" ? "OWNER" : action === "promote" ? "ADMIN" : "MEMBER" } });
    }
  }
  return { id };
}

export async function announce(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id, text } = read(z.object({ id: resourceId, text: z.string().trim().max(2000) }), input);
  const context = await accessGroup(tx, id, actor, true);
  protectGroup(context);
  if (!context.isManager) deny();
  if (context.group.announcement === text) return { id };
  await tx.group.update({ where: { id }, data: { announcement: text } });
  if (text) {
    const readers = await tx.groupMembership.findMany({
      where: { groupId: id, status: active, chatMuted: false, identityId: { not: actor.current.id } }, select: { identityId: true },
    });
    await notify(tx, { eventId: randomUUID(), recipients: readers.map((row) => row.identityId), kind: "GROUP", targetPath: `/groups/${id}#announcement`, groupId: id });
  }
  return { id };
}

export async function writeGroupPost(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id: groupId, title, body } = read(z.object({
    id: resourceId, title: z.string().trim().min(3).max(160), body: z.string().trim().min(1).max(8000),
  }), input);
  const context = await accessGroup(tx, groupId, actor, true);
  protectGroup(context);
  if (!context.isMember) deny();
  return tx.groupPost.create({ data: { groupId, title, body, authorId: actor.current.id }, select: { id: true } });
}

export async function writeGroupComment(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  requirePublished(actor);
  const { id: postId, parentId, body } = read(z.object({
    id: resourceId, parentId: resourceId.optional(), body: z.string().trim().min(1).max(2500),
  }), input);
  const record = await tx.groupPost.findFirst({ where: { id: postId, state: visible }, select: { groupId: true, authorId: true } });
  if (!record) missing();
  const context = await accessGroup(tx, record.groupId, actor, true);
  protectGroup(context);
  if (!context.isMember) deny();
  const post = await tx.groupPost.findFirst({ where: { id: postId, state: visible }, select: { id: true } });
  if (!post) missing();
  const parent = parentId ? await tx.groupPostComment.findFirst({
    where: { id: parentId, postId, state: visible }, select: { authorId: true },
  }) : null;
  if (parentId && !parent) missing();
  const comment = await tx.groupPostComment.create({
    data: { postId, parentId, body, authorId: actor.current.id }, select: { id: true },
  });
  const recipient = parent?.authorId ?? record.authorId;
  if (recipient !== actor.current.id) await notify(tx, {
    eventId: comment.id, recipients: [recipient], kind: "GROUP", groupId: record.groupId,
    groupPostCommentId: comment.id,
    targetPath: commentLink(`/groups/${record.groupId}/posts/${postId}`, comment.id),
  });
  return comment;
}
