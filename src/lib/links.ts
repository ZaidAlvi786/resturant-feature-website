/** Built from the request host, which the API wrapper has already matched to a registered restaurant domain.
 *  The token sits in the fragment so it never reaches server or proxy logs. */
export function passwordLink(req: Request, token: string) {
  const proto = process.env.NODE_ENV === "production" ? "https" : "http";
  return `${proto}://${req.headers.get("host")}/admin/set-password#token=${token}`;
}

export function customerResetLink(req: Request, token: string) {
  const proto = process.env.NODE_ENV === "production" ? "https" : "http";
  return `${proto}://${req.headers.get("host")}/account/reset#token=${token}`;
}

export function customerConfirmLink(req: Request, token: string) {
  const proto = process.env.NODE_ENV === "production" ? "https" : "http";
  return `${proto}://${req.headers.get("host")}/account/confirm#token=${token}`;
}
