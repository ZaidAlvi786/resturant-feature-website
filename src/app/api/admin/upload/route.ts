import { managers, rateLimit, staffRoute } from "@/lib/api";
import { MAX_IMAGE_BYTES, saveImage } from "@/lib/storage";
import { AppError } from "@/lib/errors";

export const POST = staffRoute(managers, async ({ req, tenant }) => {
  await rateLimit(req, "upload", 30, 60);
  if (Number(req.headers.get("content-length")) > MAX_IMAGE_BYTES + 200_000) throw new AppError("too_large", "Images must be under 4 MB.", 413);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new AppError("no_file", "Choose an image.");
  return { url: await saveImage(tenant.id, file) };
});
