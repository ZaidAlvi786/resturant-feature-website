import { z } from "zod";

const uuid = z.uuid();
const text = (max: number) => z.string().trim().max(max);

export const cartLine = z.object({
  itemId: uuid,
  variantId: uuid.nullish(),
  addOnIds: z.array(uuid).max(40),
  quantity: z.number().int().min(1).max(50),
  notes: text(200).optional(),
});
