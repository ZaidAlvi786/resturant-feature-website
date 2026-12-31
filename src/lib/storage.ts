/** Storage boundary: a private Supabase Storage bucket when configured, otherwise local disk. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomToken } from "./crypto";
import { AppError } from "./errors";
import { supabase, supabaseRequest } from "./supabase";

export const BUCKET = "menu-photos";
// Serverless hosts such as Vercel reject request bodies over 4.5 MB, so stay under that everywhere.
export const MAX_IMAGE_BYTES = 4_000_000;

const root = path.join(process.cwd(), ".data", "uploads");
const types: Record<string, { mime: string; magic: (b: Buffer) => boolean }> = {
  jpg: { mime: "image/jpeg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 },
  png: { mime: "image/png", magic: (b) => b.subarray(1, 4).toString() === "PNG" },
  webp: { mime: "image/webp", magic: (b) => b.subarray(8, 12).toString() === "WEBP" },
};

export async function saveImage(tenantId: string, file: File) {
  if (file.size > MAX_IMAGE_BYTES) throw new AppError("too_large", "Images must be under 4 MB.", 413);
  const data = Buffer.from(await file.arrayBuffer());
  // Trust the file's bytes, not its name or declared type.
  const ext = Object.keys(types).find((k) => types[k].magic(data));
  if (!ext) throw new AppError("bad_type", "Upload a JPEG, PNG or WebP image.");
  const name = `${randomToken(12)}.${ext}`;
  if (supabase()) {
    const res = await supabaseRequest(`/storage/v1/object/${BUCKET}/${tenantId}/${name}`, {
      method: "POST", headers: { "Content-Type": types[ext].mime }, body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`Storage upload failed ${res.status}: ${(await res.text()).slice(0, 200)}`);
  } else {
    await mkdir(path.join(root, tenantId), { recursive: true });
    await writeFile(path.join(root, tenantId, name), data);
  }
  return `/api/uploads/${name}`;
}

export async function readImage(tenantId: string, name: string) {
  const ext = /^[\w-]+\.(jpg|png|webp)$/.exec(name)?.[1];
  if (!ext) return null;
  let data: Buffer | null;
  if (supabase()) {
    const res = await supabaseRequest(`/storage/v1/object/${BUCKET}/${tenantId}/${name}`);
    data = res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  } else {
    data = await readFile(path.join(root, tenantId, name)).catch(() => null);
  }
  return data && { data, mime: types[ext].mime };
}
