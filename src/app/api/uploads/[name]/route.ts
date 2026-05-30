import { publicRoute } from "@/lib/api";
import { notFound } from "@/lib/errors";
import { readImage } from "@/lib/storage";

export const GET = publicRoute(async ({ tenant, params }) => {
  const image = await readImage(tenant.id, params.name);
  if (!image) throw notFound("Image");
  return new Response(new Uint8Array(image.data), {
    headers: { "Content-Type": image.mime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
});
