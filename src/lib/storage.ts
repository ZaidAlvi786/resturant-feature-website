/** Storage boundary. Local disk here; swap these two functions for S3 or Supabase Storage in serverless hosting. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomToken } from "./crypto";
import { AppError } from "./errors";

const root = path.join(process.cwd(), ".data", "uploads");
const types: Record<string, { mime: string; magic: (b: Buffer) => boolean }> = {
