import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { Actor } from "@/server/actor";
import { imageBytes } from "@/server/media";
import { db } from "@/server/db";
import { missing, optionalText, read, resourceId, type Input } from "@/server/http";

export const identityFields = {
  id: true,
  kind: true,
  publicNumber: true,
  avatar: { select: { id: true } },
  academicProfile: { select: { name: true, bio: true, institution: true, position: true, field: true, orcid: true } },
  communityProfile: { select: { nickname: true, bio: true } },
} satisfies Prisma.IdentitySelect;

type IdentityRecord = Prisma.IdentityGetPayload<{ select: typeof identityFields }>;

export function identitySummary(identity: IdentityRecord) {
  return {
    id: identity.id, kind: identity.kind,
    ...(identity.avatar && { avatarId: identity.avatar.id }),
    name: identity.kind === "ACADEMIC" ? identity.academicProfile?.name ?? null : identity.communityProfile?.nickname ?? null,
  };
}

export function publicProfile(identity: IdentityRecord) {
  const summary = identitySummary(identity);
  if (!summary.name) return null;
  const number = identity.publicNumber;
  if (identity.kind === "ACADEMIC") {
    const record = identity.academicProfile!;
    return { ...summary, number, bio: record.bio, institution: record.institution, position: record.position, field: record.field, orcid: record.orcid };
  }
  return { ...summary, number, bio: identity.communityProfile!.bio };
}

export async function searchPublicProfiles(query: string, skip: number, take: number) {
  if (!query) return [];
  const contains = { contains: query, mode: "insensitive" as const };
  const rows = await db().identity.findMany({
    where: { OR: [
      { publicNumber: { equals: query, mode: "insensitive" } },
      { communityProfile: { nickname: contains } },
      { academicProfile: { name: { not: null }, OR: [{ name: contains }, { institution: contains }, { field: contains }] } },
    ] },
    select: identityFields, orderBy: { id: "asc" }, skip, take,
  });
  return rows.flatMap((row) => {
    const profile = publicProfile(row);
    return profile ? [profile] : [];
  });
}

export async function previewPublicProfile(id: string, viewer?: string) {
  const profile = await lookupProfile(id);
  const visiblePosts = { authorId: id, state: "VISIBLE" as const };
  const [cover, settings, following, followers, posts, likes, follows] = await Promise.all([
    db().identity.findFirst({ where: { id, previewCover: { not: null } }, select: { id: true } }),
    db().identity.findUnique({ where: { id }, select: { followListsPrivate: true } }),
    db().follow.count({ where: { followerId: id } }),
    db().follow.count({ where: { followingId: id } }),
    db().post.count({ where: visiblePosts }),
    db().reaction.count({ where: { post: visiblePosts } }),
    viewer ? db().follow.findFirst({ where: { followerId: viewer, followingId: id }, select: { id: true } }) : null,
  ]);
  return { ...profile, isFollowing: Boolean(follows), canViewConnections: viewer === id || !settings?.followListsPrivate, coverImage: cover ? "/preview-api/profiles/" + id + "/cover" : "", metrics: { following, followers, posts, likes } };
}

export async function publicProfileCover(id: string) {
  if (!resourceId.safeParse(id).success) missing();
  const profile = await db().identity.findFirst({
    where: { id, OR: [{ communityProfile: { nickname: { not: null } } }, { academicProfile: { name: { not: null } } }] },
    select: { previewCover: true },
  });
  if (!profile?.previewCover) missing();
  return profile.previewCover;
}

export async function lookupProfile(id: string) {
  const parsed = resourceId.safeParse(id);
  if (!parsed.success) missing();
  const identity = await db().identity.findUnique({ where: { id }, select: identityFields });
  const profile = identity && publicProfile(identity);
  if (!profile) missing();
  if (profile.kind === "ACADEMIC") {
    const records = await db().identityVerification.findMany({ where: { identityId: id, status: "APPROVED" }, select: { scope: true } });
    return { ...profile, verifiedIdentity: records.some((r) => r.scope === "ACADEMIC_IDENTITY"), verifiedInstitution: records.some((r) => r.scope === "INSTITUTION") };
  }
  return profile;
}

const input = z.object({
  name: z.string().trim().min(2).max(70),
  bio: optionalText(700),
  institution: optionalText(120),
  position: z.string().trim().max(60).optional(),
  field: optionalText(120),
  orcid: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/)]).optional(),
});

export async function editProfile(tx: Prisma.TransactionClient, actor: Actor, data: Input) {
  const { name, bio, institution, position, field, orcid } = read(input, data);
  const where = { identityId: actor.current.id };
  const avatar = await imageBytes(data.avatar, 320);
  const cover = await imageBytes(data.cover);
  if (cover || data.removeCover === "on") {
    await tx.identity.update({ where: { id: actor.current.id }, data: { previewCover: cover ?? null } });
  }
  if (avatar) {
    const key = { profileId: actor.current.id };
    await tx.mediaAsset.upsert({ where: key, create: { ...key, bytes: avatar }, update: { bytes: avatar } });
  } else if (data.removeAvatar === "on" || data.removeAvatar === true) {
    await tx.mediaAsset.deleteMany({ where: { profileId: actor.current.id } });
  }
  if (actor.current.kind === "ACADEMIC") {
    await tx.$queryRaw`SELECT "id" FROM "Identity" WHERE "id" = ${actor.current.id} FOR NO KEY UPDATE`;
    const previous = await tx.academicProfile.findUniqueOrThrow({ where, select: { name: true, institution: true } });
    const now = new Date();
    const states = { in: ["PENDING", "APPROVED"] as ("PENDING" | "APPROVED")[] };
    if (previous.name !== name) {
      await tx.paperClaim.updateMany({
        where: { identityId: actor.current.id, status: states },
        data: { status: "REVOKED", reviewedAt: now },
      });
    }
    const scopes = [
      ...(previous.name !== name ? ["ACADEMIC_IDENTITY" as const] : []),
      ...(previous.institution !== institution ? ["INSTITUTION" as const] : []),
    ];
    if (scopes.length) await tx.identityVerification.updateMany({
      where: { identityId: actor.current.id, status: states, scope: { in: scopes } },
      data: { status: "REVOKED", reviewedAt: now },
    });
    await tx.academicProfile.update({ where, data: { name, bio, institution, position, field, orcid: orcid || null } });
  } else {
    await tx.communityProfile.update({ where, data: { nickname: name, bio } });
  }
  return { id: actor.current.id };
}

export async function ownProfileDetails(actor: Actor) {
  const cover = await db().identity.findFirst({
    where: { id: actor.current.id, previewCover: { not: null } }, select: { id: true },
  });
  return {
    identityId: actor.current.id, revision: actor.revision,
    profile: publicProfile(actor.profile),
    coverImage: cover ? "/preview-api/profiles/" + actor.current.id + "/cover" : "",
    personalizedDiscovery: actor.profile.personalizedDiscovery,
  };
}
