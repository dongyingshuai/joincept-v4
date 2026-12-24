import sharp from "sharp";
import { db } from "@/server/db";
import { missing, RequestError, resourceId } from "@/server/http";

function imageFormat(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function imageBytes(file: unknown, size = 1600) {
  if (!(file instanceof File) || !file.size) return undefined;
  if (file.size > 5_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new RequestError(400, "invalid");
  }
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const expected = imageFormat(input);
    if (!expected || file.type !== `image/${expected}`) throw new Error("type");
    const source = sharp(input, { limitInputPixels: 18_000_000 });
    const { format, pages } = await source.metadata();
    if (format !== expected || (pages ?? 1) > 1) throw new Error("format");
    const bytes = await source.autoOrient().resize({ width: size, height: size, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    if (bytes.length > 1_500_000) throw new Error("limit");
    return new Uint8Array(bytes);
  } catch {
    throw new RequestError(400, "invalid");
  }
}

export function sameImage(stored?: Uint8Array, incoming?: Uint8Array) {
  return stored && incoming ? Buffer.from(stored).equals(incoming) : !stored && !incoming;
}

export async function getImage(id: string) {
  if (!resourceId.safeParse(id).success) missing();
  const image = await db().mediaAsset.findFirst({
    where: { id, OR: [
      { post: { state: "VISIBLE" } },
      { postComment: { state: "VISIBLE", post: { state: "VISIBLE" } } },
      { paperComment: { state: "VISIBLE" } },
      { profile: { kind: "COMMUNITY", communityProfile: { nickname: { not: null } } } },
      { profile: { kind: "ACADEMIC", academicProfile: { name: { not: null } } } },
    ] },
    select: { bytes: true },
  });
  if (image) return image.bytes;
  const attachment = await db().postAttachment.findFirst({ where: { id, post: { state: "VISIBLE" } }, select: { bytes: true } });
  if (!attachment) missing();
  return attachment.bytes;
}
