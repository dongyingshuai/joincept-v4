import { z } from "zod";
import type { ContentState, Prisma, ReportTarget } from "@/generated/prisma/client";
import { caseLink } from "@/lib/links";
import type { Actor } from "@/server/actor";
import { db } from "@/server/db";
import { deny, missing, read, RequestError, resourceId, type Input } from "@/server/http";
import { notify } from "@/server/notifications";
import { cursorFilter, pageWindow } from "@/server/pagination";
import { audit, hasPermission, requirePermission } from "@/server/staff";

export const targetLabels = {
  POST: "科研动态", POST_COMMENT: "动态评论", PAPER_COMMENT: "论文评论",
  GROUP: "科研群组", GROUP_POST: "群组讨论", GROUP_COMMENT: "群组回复", DIRECT_MESSAGE: "私信",
} as const;
export const appealLabels = { PENDING: "申诉待处理", UPHELD: "维持处置", REVERSED: "撤销处置" } as const;
const states = z.enum(["POST", "POST_COMMENT", "PAPER_COMMENT", "GROUP", "GROUP_POST", "GROUP_COMMENT", "DIRECT_MESSAGE"]);
const reason = z.string().trim().min(5).max(1200);
const visible = "VISIBLE" as const;
const openGroup = "PUBLIC" as const;

type Target = { authorId: string; text: string; sensitive: boolean };
type Access = { identityId: string } | { review: true };

async function targetRecord(tx: Prisma.TransactionClient, type: ReportTarget, id: string, access: Access): Promise<Target> {
  const forReview = "review" in access;
  const mustSee = forReview ? undefined : visible;
  const identityId = "identityId" in access ? access.identityId : undefined;
  const member = identityId ? { memberships: { some: { identityId, status: "ACTIVE" as const } } } : {};
  const groupVisible = forReview ? undefined : { state: visible, OR: [{ visibility: openGroup }, member] };
  if (type === "POST") {
    const row = await tx.post.findFirst({ where: { id, state: mustSee }, select: { authorId: true, title: true, body: true } });
    if (!row) missing();
    return { authorId: row.authorId, text: row.title + "\n" + row.body, sensitive: false };
  }
  if (type === "POST_COMMENT" || type === "PAPER_COMMENT") {
    const row = type === "POST_COMMENT"
      ? await tx.postComment.findFirst({ where: { id, state: mustSee, ...(!forReview && { post: { state: visible } }) }, select: { authorId: true, body: true } })
      : await tx.paperComment.findFirst({ where: { id, state: mustSee }, select: { authorId: true, body: true } });
    if (!row) missing();
    return { authorId: row.authorId, text: row.body, sensitive: false };
  }
  if (type === "GROUP") {
    const row = await tx.group.findFirst({
      where: { id, state: mustSee, ...(!forReview && { OR: [{ visibility: { not: "PRIVATE" } }, member] }) },
      select: {
        creatorId: true, name: true, description: true, visibility: true,
        memberships: { where: { status: "ACTIVE", role: "OWNER" }, select: { identityId: true }, take: 1 },
      },
    });
    if (!row) missing();
    return { authorId: row.memberships[0]?.identityId ?? row.creatorId, text: row.name + "\n" + row.description, sensitive: row.visibility === "PRIVATE" };
  }
  if (type === "GROUP_POST") {
    const row = await tx.groupPost.findFirst({
      where: { id, state: mustSee, group: groupVisible },
      select: { authorId: true, title: true, body: true, group: { select: { visibility: true } } },
    });
    if (!row) missing();
    return { authorId: row.authorId, text: row.title + "\n" + row.body, sensitive: row.group.visibility !== openGroup };
  }
  if (type === "GROUP_COMMENT") {
    const row = await tx.groupPostComment.findFirst({
      where: { id, state: mustSee, post: forReview ? undefined : { state: visible, group: groupVisible } },
      select: { authorId: true, body: true, post: { select: { group: { select: { visibility: true } } } } },
    });
    if (!row) missing();
    return { authorId: row.authorId, text: row.body, sensitive: row.post.group.visibility !== openGroup };
  }
  const row = await tx.directMessage.findFirst({
    where: { id, state: mustSee, ...(!forReview && { recipientId: identityId, clearedForRecipient: false }) },
    select: { senderId: true, body: true },
  });
  if (!row) missing();
  return { authorId: row.senderId, text: row.body, sensitive: true };
}

async function changeTarget(tx: Prisma.TransactionClient, type: ReportTarget, id: string, from: ContentState, state: ContentState) {
  const where = { id, state: from };
  const data = { state };
  switch (type) {
    case "POST": return tx.post.updateMany({ where, data });
    case "POST_COMMENT": return tx.postComment.updateMany({ where, data });
    case "PAPER_COMMENT": return tx.paperComment.updateMany({ where, data });
    case "GROUP": return tx.group.updateMany({ where, data });
    case "GROUP_POST": return tx.groupPost.updateMany({ where, data });
    case "GROUP_COMMENT": return tx.groupPostComment.updateMany({ where, data });
    case "DIRECT_MESSAGE": return tx.directMessage.updateMany({ where, data });
  }
}

export async function reportContent(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { type: targetType, id: targetId, reason: explanation } = read(z.object({ type: states, id: resourceId, reason }), input);
  const record = await targetRecord(tx, targetType, targetId, { identityId: actor.current.id });
  const key = { reporterId: actor.current.id, targetType, targetId };
  return tx.report.upsert({
    where: { reporterId_targetType_targetId: key },
    create: { ...key, targetOwnerId: record.authorId, reason: explanation, sensitive: record.sensitive }, update: {},
    select: { id: true },
  });
}

export async function decideReport(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  await requirePermission(tx, actor.accountId, "MODERATE");
  const { id, outcome, reason: explanation } = read(z.object({ id: resourceId, outcome: z.enum(["DISMISS", "RESTRICT"]), reason }), input);
  const [locked] = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Report" WHERE "id" = ${id} FOR UPDATE`;
  if (!locked) missing();
  const report = await tx.report.findUniqueOrThrow({
    where: { id }, select: {
      targetType: true, targetId: true, targetOwnerId: true, reporterId: true, sensitive: true,
      reporter: { select: { accountId: true } }, targetOwner: { select: { accountId: true } }, action: { select: { id: true } },
    },
  });
  if (report.reporter.accountId === actor.accountId || report.targetOwner.accountId === actor.accountId) deny();
  if (report.sensitive && !await hasPermission(tx, actor.accountId, "PRIVATE_REVIEW")) missing();
  if (report.action) throw new RequestError(409, "state_changed");
  if (outcome === "RESTRICT") {
    const changed = await changeTarget(tx, report.targetType, report.targetId, "VISIBLE", "RESTRICTED");
    if (!changed.count) throw new RequestError(409, "state_changed");
  }
  const action = await tx.moderationAction.create({
    data: { reportId: id, moderatorId: actor.accountId, outcome, reason: explanation }, select: { id: true },
  });
  await audit(tx, actor.accountId, `moderation.${outcome}`, id, explanation);
  if (outcome === "DISMISS" || report.reporterId !== report.targetOwnerId) {
    await notify(tx, { eventId: action.id, recipients: [report.reporterId], kind: "MODERATION", targetPath: caseLink("report", id) });
  }
  if (outcome === "RESTRICT") {
    await notify(tx, { eventId: action.id, recipients: [report.targetOwnerId], kind: "MODERATION", targetPath: caseLink("restriction", action.id) });
  }
  return action;
}

export async function appealAction(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  const { id: actionId, reason: explanation } = read(z.object({ id: resourceId, reason }), input);
  const action = await tx.moderationAction.findFirst({
    where: { id: actionId, outcome: "RESTRICT", report: { targetOwnerId: actor.current.id } }, select: { id: true },
  });
  if (!action) missing();
  return tx.appeal.upsert({
    where: { actionId }, create: { actionId, appellantId: actor.current.id, explanation }, update: {},
    select: { id: true },
  });
}

export async function decideAppeal(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  await requirePermission(tx, actor.accountId, "MODERATE");
  const { id, status, reason: resolution } = read(z.object({ id: resourceId, status: z.enum(["UPHELD", "REVERSED"]), reason }), input);
  const [locked] = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Appeal" WHERE "id" = ${id} FOR UPDATE`;
  if (!locked) missing();
  const appeal = await tx.appeal.findUniqueOrThrow({
    where: { id }, select: {
      appellantId: true, actionId: true, status: true, action: { select: { moderatorId: true, report: {
        select: { targetId: true, targetType: true, sensitive: true, targetOwner: { select: { accountId: true } }, reporter: { select: { accountId: true } } },
      } } },
    },
  });
  const { moderatorId, report } = appeal.action;
  if ([moderatorId, report.targetOwner.accountId, report.reporter.accountId].includes(actor.accountId)) deny();
  if (report.sensitive && !await hasPermission(tx, actor.accountId, "PRIVATE_REVIEW")) missing();
  if (appeal.status !== "PENDING") throw new RequestError(409, "state_changed");
  if (status === "REVERSED") {
    const changed = await changeTarget(tx, report.targetType, report.targetId, "RESTRICTED", "VISIBLE");
    if (!changed.count) throw new RequestError(409, "state_changed");
  }
  await tx.appeal.update({ where: { id }, data: { status, resolution, resolvedAt: new Date() } });
  await audit(tx, actor.accountId, `appeal.${status}`, id, resolution);
  await notify(tx, {
    eventId: id, recipients: [appeal.appellantId], kind: "MODERATION", targetPath: caseLink("restriction", appeal.actionId),
  });
  return { id };
}

type CaseFilters = { report?: string; restriction?: string; reportsBefore?: string; restrictionsBefore?: string };

export async function caseHistory(actor: Actor, { report, restriction, reportsBefore, restrictionsBefore }: CaseFilters = {}) {
  if ((report !== undefined && !resourceId.safeParse(report).success) ||
      (restriction !== undefined && !resourceId.safeParse(restriction).success) || (report && restriction)) missing();
  const identity = actor.current.id;
  const pageSize = 40;
  const orderBy = [{ createdAt: "desc" }, { id: "desc" }] as const;
  const [reports, restrictions] = await Promise.all([
    restriction ? [] : db().report.findMany({
      where: { reporterId: identity, ...(report ? { id: report } : cursorFilter(reportsBefore)) },
      orderBy: [...orderBy], take: report ? 1 : pageSize + 1,
      select: { id: true, createdAt: true, targetType: true, reason: true, action: { select: { outcome: true } } },
    }),
    report ? [] : db().moderationAction.findMany({
      where: { outcome: "RESTRICT", report: { targetOwnerId: identity }, ...(restriction ? { id: restriction } : cursorFilter(restrictionsBefore)) },
      orderBy: [...orderBy], take: restriction ? 1 : pageSize + 1,
      select: {
        id: true, createdAt: true, reason: true, report: { select: { targetType: true } },
        appeal: { select: { id: true, status: true, resolution: true } },
      },
    }),
  ]);
  if ((report && !reports.length) || (restriction && !restrictions.length)) missing();
  const reportPage = pageWindow(reports, pageSize);
  const restrictionPage = pageWindow(restrictions, pageSize);
  return {
    reports: reportPage.items.map(({ createdAt: _, ...record }) => record),
    restrictions: restrictionPage.items.map(({ createdAt: _, ...record }) => record),
    nextReports: reportPage.next,
    nextRestrictions: restrictionPage.next,
  };
}

async function reviewTargetText(database: Prisma.TransactionClient, type: ReportTarget, id: string) {
  try {
    return (await targetRecord(database, type, id, { review: true })).text;
  } catch (error) {
    if (error instanceof RequestError && error.code === "missing") return null;
    throw error;
  }
}

export async function moderationQueue(actor: Actor) {
  const database = db();
  await requirePermission(database, actor.accountId, "MODERATE");
  const allowed = await hasPermission(database, actor.accountId, "PRIVATE_REVIEW");
  const sensitive = allowed ? undefined : false;
  const independentReport = {
    sensitive,
    reporter: { accountId: { not: actor.accountId } },
    targetOwner: { accountId: { not: actor.accountId } },
  };
  const [reports, appeals] = await Promise.all([
    database.report.findMany({
      where: { action: null, ...independentReport }, orderBy: { createdAt: "asc" }, take: 50,
      select: { id: true, targetId: true, targetType: true, sensitive: true, reason: true },
    }),
    database.appeal.findMany({
      where: { status: "PENDING", action: { moderatorId: { not: actor.accountId }, report: independentReport } },
      orderBy: { createdAt: "asc" }, take: 50,
      select: { id: true, explanation: true, action: { select: { reason: true, report: { select: { targetType: true, targetId: true, sensitive: true } } } } },
    }),
  ]);
  return {
    reports: await Promise.all(reports.map(async ({ targetId, ...report }) => ({
      ...report, targetText: await reviewTargetText(database, report.targetType, targetId),
    }))),
    appeals: await Promise.all(appeals.map(async (appeal) => ({
      id: appeal.id, explanation: appeal.explanation, reason: appeal.action.reason, targetType: appeal.action.report.targetType,
      targetText: await reviewTargetText(database, appeal.action.report.targetType, appeal.action.report.targetId),
    }))),
  };
}

export async function restrictedLookup(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  await requirePermission(tx, actor.accountId, "SECURITY");
  const { id, ticket } = read(z.object({ id: resourceId, ticket: z.string().trim().min(8).max(160) }), input);
  const identity = await tx.identity.findUnique({
    where: { id }, select: { account: { select: { id: true, identities: { select: { id: true, kind: true } } } } },
  });
  await audit(tx, actor.accountId, "identity.lookup", id, ticket);
  return { match: identity ? { accountId: identity.account.id, identities: identity.account.identities } : null };
}
