import { platformQuery } from "@/db/client";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    // Fails the deployment early if the signing secret is missing, instead of at the first table scan.
