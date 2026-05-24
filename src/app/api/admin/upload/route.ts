import { managers, rateLimit, staffRoute } from "@/lib/api";
import { saveImage } from "@/lib/storage";
import { AppError } from "@/lib/errors";

export const POST = staffRoute(managers, async ({ req, tenant }) => {
  await rateLimit(req, "upload", 30, 60);
  if (Number(req.headers.get("content-length")) > 5_500_000) throw new AppError("too_large", "Images must be under 5 MB.", 413);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new AppError("no_file", "Choose an image.");
  return { url: await saveImage(tenant.id, file) };
});
