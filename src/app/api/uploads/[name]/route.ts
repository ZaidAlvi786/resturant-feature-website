import { publicRoute } from "@/lib/api";
import { notFound } from "@/lib/errors";
import { readImage } from "@/lib/storage";

export const GET = publicRoute(async ({ tenant, params }) => {
  const image = await readImage(tenant.id, params.name);
  if (!image) throw notFound("Image");
