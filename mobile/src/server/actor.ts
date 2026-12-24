import { cache } from "react";
import { headers } from "next/headers";
import { z } from "zod";
import type { IdentityKind, Prisma } from "@/generated/prisma/client";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { kind, read, RequestError, resourceId, type Input } from "@/server/http";
import { identityFields, identitySummary } from "@/server/profiles";

async function findCurrent(tx: Prisma.TransactionClient, accountId: string, activeKind: IdentityKind) {
  const result = await tx.identity.findUnique({
    where: { accountId_kind: { accountId, kind: activeKind } },
    select: { ...identityFields, personalizedDiscovery: true, followListsPrivate: true, notifyMessages: true, notifyComments: true, notifyLikes: true, directMessagePolicy: true },
  });
  if (!result) throw new RequestError(401, "login");
  return result;
}

type ActorSession = { activeKind: IdentityKind; identityRevision: number };

export async function actorFrom(requestHeaders: Headers) {
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const row = await db().session.findFirst({
    where: { id: session.session.id, userId: session.user.id, expiresAt: { gt: new Date() } },
    select: { activeKind: true, identityRevision: true },
  });
  if (!row) return null;
  const profile = await findCurrent(db(), session.user.id, row.activeKind);
  return { sessionId: session.session.id, accountId: session.user.id, current: identitySummary(profile), profile, revision: row.identityRevision };
}

export type Actor = NonNullable<Awaited<ReturnType<typeof actorFrom>>>;

export const viewer = cache(async () => actorFrom(await headers()));

const expectation = z.object({
  expectedIdentity: resourceId,
  expectedRevision: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).pipe(z.number().int().min(0).max(2147483647)),
});

export async function withActor<T>(requestHeaders: Headers, data: Input, run: (tx: Prisma.TransactionClient, actor: Actor) => Promise<T>) {
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session) throw new RequestError(401, "login");
  const expected = read(expectation, data);
  return db().$transaction(async (tx) => {
    const [active] = await tx.$queryRaw<ActorSession[]>`
      SELECT "activeKind", "identityRevision"
      FROM "Session"
      WHERE "id" = ${session.session.id} AND "userId" = ${session.user.id} AND "expiresAt" > (statement_timestamp() AT TIME ZONE 'UTC')
      FOR UPDATE
    `;
    if (!active) throw new RequestError(401, "login");
    const row = await findCurrent(tx, session.user.id, active.activeKind);
    if (row.id !== expected.expectedIdentity || active.identityRevision !== expected.expectedRevision) {
      throw new RequestError(409, "identity_changed");
    }
    return run(tx, {
      sessionId: session.session.id, accountId: session.user.id, current: identitySummary(row), profile: row,
      revision: active.identityRevision,
    });
  });
}

export async function switchIdentity(requestHeaders: Headers, data: Input) {
  const selected = read(z.object({ kind }), data).kind;
  return withActor(requestHeaders, data, async (tx, actor) => {
    if (selected === actor.current.kind) return { revision: actor.revision };
    const next = await findCurrent(tx, actor.accountId, selected);
    await tx.session.update({
      where: { id: actor.sessionId, userId: actor.accountId },
      data: { activeKind: selected, identityRevision: { increment: 1 } },
    });
    return { current: identitySummary(next), revision: actor.revision + 1 };
  });
}

export async function ownIdentities(actor: Actor) {
  const records = await db().identity.findMany({
    where: { accountId: actor.accountId }, select: identityFields,
  });
  return { current: actor.current, revision: actor.revision, options: records.map(identitySummary) };
}
