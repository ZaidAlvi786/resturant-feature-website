"use client";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/auth/login", "POST", Object.fromEntries(new FormData(e.currentTarget)));
      location.assign("/admin");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <main className="themed grid place-items-center p-4">
      <form method="post" onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="h-display text-3xl">Staff sign in</h1>
        <Field label="Email"><Input name="email" type="email" autoComplete="username" required /></Field>
        <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button variant="primary" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
        <Link href="/admin/forgot" className="block text-center text-sm text-muted">Forgot password?</Link>
      </form>
    </main>
  );
}
