/** Supabase services used on serverless hosting (file storage and realtime), called over HTTP with no SDK.
 *  Unset, the app keeps photos on local disk and sends live updates itself. */
export function supabase() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  return url && secretKey ? { url, secretKey, publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY ?? "" } : null;
}

/** The secret key bypasses every database policy: server code only, never sent to a browser. */
export function supabaseRequest(path: string, init: RequestInit & { headers?: Record<string, string> } = {}) {
  const config = supabase()!;
  return fetch(`${config.url}${path}`, {
    ...init,
    headers: { apikey: config.secretKey, Authorization: `Bearer ${config.secretKey}`, ...init.headers },
    signal: AbortSignal.timeout(10_000),
  });
}
