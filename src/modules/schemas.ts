import { z } from "zod";

const uuid = z.uuid();
const text = (max: number) => z.string().trim().max(max);
