"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/client";

/** A button rather than confirming on arrival, so mail scanners that open links can't do it by accident. */
export function ConfirmEmail() {
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});
  async function confirm() {
    setState({ busy: true });
    // The token is in the address fragment, which never reaches a server log.
    try { await api("/api/account/confirm", "POST", { token: new URLSearchParams(location.hash.slice(1)).get("token") ?? "" }); setState({ done: true }); }
    catch (e) { setState({ error: (e as Error).message }); }
  }
  return (
    <div className="mx-auto max-w-sm px-4 py-12 text-center">
      <h1 className="h-display text-4xl">{state.done ? "Email confirmed" : "Confirm your email"}</h1>
      {state.done ? <Link href="/account" className="btn btn-primary mt-6">Go to your account</Link> : (
        <>
          <p className="mt-3 text-sm text-muted">If you didn’t create an account here, close this page.</p>
          <Button variant="primary" className="mt-6 w-full" busy={state.busy} onClick={confirm}>Yes, this is my email</Button>
          {state.error && <p role="alert" className="mt-3 text-sm font-semibold text-accent">{state.error}</p>}
        </>
      )}
    </div>
  );
}
