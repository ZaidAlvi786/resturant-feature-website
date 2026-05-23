import { managers, rateLimit, staffRoute } from "@/lib/api";
import { saveImage } from "@/lib/storage";
import { AppError } from "@/lib/errors";

export const POST = staffRoute(managers, async ({ req, tenant }) => {
  await rateLimit(req, "upload", 30, 60);
