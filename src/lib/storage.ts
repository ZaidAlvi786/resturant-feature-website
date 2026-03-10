/** Storage boundary. Local disk here; swap these two functions for S3 or Supabase Storage in serverless hosting. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomToken } from "./crypto";
import { AppError } from "./errors";

const root = path.join(process.cwd(), ".data", "uploads");
const types: Record<string, { mime: string; magic: (b: Buffer) => boolean }> = {
  jpg: { mime: "image/jpeg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 },
  png: { mime: "image/png", magic: (b) => b.subarray(1, 4).toString() === "PNG" },
  webp: { mime: "image/webp", magic: (b) => b.subarray(8, 12).toString() === "WEBP" },
};

export async function saveImage(tenantId: string, file: File) {
  if (file.size > 5_000_000) throw new AppError("too_large", "Images must be under 5 MB.", 413);
  const data = Buffer.from(await file.arrayBuffer());
  // Trust the file's bytes, not its name or declared type.
  const ext = Object.keys(types).find((k) => types[k].magic(data));
  if (!ext) throw new AppError("bad_type", "Upload a JPEG, PNG or WebP image.");
  const name = `${randomToken(12)}.${ext}`;
  await mkdir(path.join(root, tenantId), { recursive: true });
  await writeFile(path.join(root, tenantId, name), data);
  return `/api/uploads/${name}`;
}

export async function readImage(tenantId: string, name: string) {
  const ext = /^[\w-]+\.(jpg|png|webp)$/.exec(name)?.[1];
  if (!ext) return null;
  const data = await readFile(path.join(root, tenantId, name)).catch(() => null);
  return data && { data, mime: types[ext].mime };
}
