"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client";

export default function ForgotPage() {
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState({ busy: true });
    try {
      await api("/api/auth/forgot", "POST", Object.fromEntries(new FormData(e.currentTarget)));
      setState({ done: true });
    } catch (err) {
      setState({ error: (err as Error).message });
    }
  }
  return (
    <main className="themed grid place-items-center p-4">
      <div className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="h-display text-3xl">Reset password</h1>
        {state.done ? <p role="status" className="text-sm">If that email belongs to a staff account here, a reset link is on its way. It expires in one hour.</p> : (
          <form method="post" onSubmit={submit} className="space-y-4">
            <label className="block"><span className="label">Email</span><input name="email" type="email" autoComplete="username" required className="field" /></label>
            {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
            <button className="btn btn-primary w-full" disabled={state.busy}>{state.busy ? "Sending…" : "Send reset link"}</button>
          </form>
        )}
        <Link href="/admin/login" className="block text-sm text-muted">← Back to sign in</Link>
      </div>
    </main>
  );
}
