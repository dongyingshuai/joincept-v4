import { z } from "zod";
import type { Prisma, ReviewState } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { db } from "@/server/db";
import { deny, missing, read, RequestError, resourceId, type Input } from "@/server/http";
import { lockPaper } from "@/server/papers";
import { cursorFilter, pageWindow } from "@/server/pagination";
import { audit, requirePermission } from "@/server/staff";

export const reviewLabels = { PENDING: "待审核", APPROVED: "已通过", REJECTED: "已驳回", REVOKED: "已撤销" } as const;
export const scopeLabels = { ACADEMIC_IDENTITY: "学术身份核验", INSTITUTION: "机构核验" } as const;
const evidence = z.string().trim().min(10).max(1800);
const scope = z.enum(["ACADEMIC_IDENTITY", "INSTITUTION"]);

export function parseReviewState(value: string | null | undefined): ReviewState | undefined {
  return typeof value === "string" && Object.hasOwn(reviewLabels, value) ? value as ReviewState : undefined;
}

export async function lockIdentity(tx: Prisma.TransactionClient, id: string) {
  // Serialize claim and profile changes while allowing notifications to reference this identity.
  await tx.$queryRaw`SELECT "id" FROM "Identity" WHERE "id" = ${id} FOR NO KEY UPDATE`;
}

export async function applyClaim(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  if (actor.current.kind !== "ACADEMIC" || !actor.current.name) deny();
  const { id: paperId, paperAuthorId, evidence: proof } = read(z.object({
    id: resourceId, paperAuthorId: resourceId, evidence,
  }), input);
  const identityId = actor.current.id;
  await lockIdentity(tx, identityId);
  await lockPaper(tx, paperId);
  const author = await tx.paperAuthor.findFirst({ where: { id: paperAuthorId, paperId }, select: { id: true } });
  if (!author) missing();
  const profile = await tx.academicProfile.findUniqueOrThrow({ where: { identityId }, select: { name: true } });
  const key = { paperId, identityId };
  const existing = await tx.paperClaim.findUnique({ where: { paperId_identityId: key } });
  if (existing?.status === "APPROVED") throw new RequestError(409, "state_changed");
  if (existing?.status === "PENDING") return { id: existing.id };
  const current = { paperAuthorId, evidence: proof, applicantName: profile.name!, status: "PENDING" as const, reviewedAt: null };
  return tx.paperClaim.upsert({ where: { paperId_identityId: key }, create: { ...key, ...current }, update: current, select: { id: true } });
}

export async function applyVerification(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  if (actor.current.kind !== "ACADEMIC" || !actor.current.name) deny();
  const request = read(z.object({ scope, evidence }), input);
  const identityId = actor.current.id;
  await lockIdentity(tx, identityId);
  const profile = await tx.academicProfile.findUniqueOrThrow({ where: { identityId }, select: { name: true, institution: true } });
  const statement = request.scope === "ACADEMIC_IDENTITY" ? profile.name : profile.institution;
  if (!statement) throw new RequestError(400, "invalid");
  const key = { identityId, scope: request.scope };
  const previous = await tx.identityVerification.findUnique({ where: { identityId_scope: key }, select: { id: true, status: true } });
  if (previous?.status === "APPROVED") throw new RequestError(409, "state_changed");
  if (previous?.status === "PENDING") return { id: previous.id };
  const data = { statement, evidence: request.evidence, status: "PENDING" as const, reviewedAt: null };
  return tx.identityVerification.upsert({ where: { identityId_scope: key }, create: { ...key, ...data }, update: data, select: { id: true } });
}

const decision = z.object({
  id: resourceId, status: z.enum(["APPROVED", "REJECTED", "REVOKED"]), reason: z.string().trim().min(5).max(950),
});

function validateChange(oldState: ReviewState, next: z.infer<typeof decision>["status"]) {
  const valid = oldState === "PENDING" ? next !== "REVOKED" : oldState === "APPROVED" && next === "REVOKED";
  if (!valid) throw new RequestError(409, "state_changed");
}

export async function decideClaim(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  await requirePermission(tx, actor.accountId, "VERIFY");
  const { id, status, reason } = read(decision, input);
  const candidate = await tx.paperClaim.findUnique({ where: { id }, select: { identityId: true, paperId: true } });
  if (!candidate) missing();
  await lockIdentity(tx, candidate.identityId);
  await lockPaper(tx, candidate.paperId);
  const claim = await tx.paperClaim.findUniqueOrThrow({ where: { id }, select: {
    status: true, paperAuthorId: true, applicantName: true,
    identity: { select: { accountId: true, academicProfile: { select: { name: true } } } },
  } });
  if (claim.identity.accountId === actor.accountId) deny();
  validateChange(claim.status, status);
  if (status === "APPROVED") {
    const duplicate = await tx.paperClaim.findFirst({ where: { paperAuthorId: claim.paperAuthorId, status: "APPROVED" }, select: { id: true } });
    if (duplicate || claim.applicantName !== claim.identity.academicProfile?.name) throw new RequestError(409, "state_changed");
  }
  await tx.paperClaim.update({ where: { id }, data: { status, reviewedAt: new Date() } });
  await audit(tx, actor.accountId, `paper_claim.${status}`, id, reason);
  return { id };
}

export async function decideVerification(tx: Prisma.TransactionClient, actor: Actor, input: Input) {
  await requirePermission(tx, actor.accountId, "VERIFY");
  const { id, status, reason } = read(decision, input);
  const candidate = await tx.identityVerification.findUnique({ where: { id }, select: { identityId: true } });
  if (!candidate) missing();
  await lockIdentity(tx, candidate.identityId);
  const record = await tx.identityVerification.findUniqueOrThrow({ where: { id }, select: {
    status: true, identity: { select: { accountId: true } },
  } });
  if (record.identity.accountId === actor.accountId) deny();
  validateChange(record.status, status);
  await tx.identityVerification.update({ where: { id }, data: { status, reviewedAt: new Date() } });
  await audit(tx, actor.accountId, `identity_verification.${status}`, id, reason);
  return { id };
}

export async function myClaim(paperId: string, actor: Actor) {
  return db().paperClaim.findUnique({
    where: { paperId_identityId: { paperId, identityId: actor.current.id } }, select: { id: true, status: true },
  });
}

export async function myVerifications(actor: Actor) {
  return db().identityVerification.findMany({
    where: { identityId: actor.current.id }, select: { scope: true, status: true },
  });
}

export async function reviewQueue(actor: Actor, options: { status?: ReviewState; claimsBefore?: string; verificationsBefore?: string } = {}) {
  const database = db();
  await requirePermission(database, actor.accountId, "VERIFY");
  const { status, claimsBefore, verificationsBefore } = options;
  const where = { status: status ?? { in: ["PENDING", "APPROVED"] as ReviewState[] }, identity: { accountId: { not: actor.accountId } } };
  const pageSize = status ? 24 : 100;
  const orderBy: Prisma.PaperClaimOrderByWithRelationInput[] = status
    ? [{ createdAt: "desc" }, { id: "desc" }]
    : [{ status: "asc" }, { updatedAt: "desc" }, { id: "desc" }];
  const take = pageSize + Number(Boolean(status));
  const [claims, verifications] = await Promise.all([
    database.paperClaim.findMany({
      where: { ...where, ...(status && cursorFilter(claimsBefore)) }, orderBy, take,
      select: {
        id: true, createdAt: true, applicantName: true, evidence: true, status: true,
        paper: { select: { title: true, doi: true, id: true } }, paperAuthor: { select: { name: true, position: true } },
      },
    }),
    database.identityVerification.findMany({
      where: { ...where, ...(status && cursorFilter(verificationsBefore)) }, orderBy, take,
      select: { id: true, createdAt: true, evidence: true, scope: true, status: true, statement: true },
    }),
  ]);
  const claimPage = pageWindow(claims, pageSize);
  const verificationPage = pageWindow(verifications, pageSize);
  return {
    claims: claimPage.items.map(({ createdAt: _, ...record }) => record),
    verifications: verificationPage.items.map(({ createdAt: _, ...record }) => record),
    ...(status && { nextClaims: claimPage.next, nextVerifications: verificationPage.next }),
  };
}
