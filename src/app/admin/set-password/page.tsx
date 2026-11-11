"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client";

export default function SetPasswordPage() {
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("repeat")) return setState({ error: "The passwords don't match." });
    setState({ busy: true });
    try {
      const token = new URLSearchParams(location.hash.slice(1)).get("token") ?? "";
      await api("/api/auth/set-password", "POST", { token, password: f.get("password") });
      history.replaceState(null, "", location.pathname);
      setState({ done: true });
    } catch (err) {
      setState({ error: (err as Error).message });
    }
  }
  return (
    <main className="themed grid place-items-center p-4">
      <div className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="h-display text-3xl">Choose a password</h1>
        {state.done ? <><p role="status" className="text-sm">Password saved. You can sign in now.</p><Link href="/admin/login" className="btn btn-primary w-full">Sign in</Link></> : (
          <form method="post" onSubmit={submit} className="space-y-4">
            <label className="block"><span className="label">New password (10 characters or more)</span><input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={200} className="field" /></label>
            <label className="block"><span className="label">Repeat it</span><input name="repeat" type="password" autoComplete="new-password" required minLength={10} maxLength={200} className="field" /></label>
            {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
            <button className="btn btn-primary w-full" disabled={state.busy}>{state.busy ? "Saving…" : "Save password"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
