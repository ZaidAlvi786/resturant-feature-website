/** Storage boundary. Local disk here; swap these two functions for S3 or Supabase Storage in serverless hosting. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomToken } from "./crypto";
import { AppError } from "./errors";

