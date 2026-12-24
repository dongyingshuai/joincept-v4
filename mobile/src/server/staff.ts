import type { Prisma, StaffPermission } from "@/generated/prisma/client";
import { deny } from "@/server/http";

export async function hasPermission(tx: Prisma.TransactionClient, accountId: string, permission: StaffPermission) {
  return Boolean(await tx.staffGrant.findUnique({ where: { accountId_permission: { accountId, permission } }, select: { permission: true } }));
}

export async function requirePermission(tx: Prisma.TransactionClient, accountId: string, permission: StaffPermission) {
  if (!await hasPermission(tx, accountId, permission)) deny();
}

export async function audit(tx: Prisma.TransactionClient, operatorId: string, action: string, targetId: string, reason: string) {
  await tx.auditLog.create({ data: { operatorId, action, targetId, reason } });
}
