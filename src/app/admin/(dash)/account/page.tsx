"use client";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useState } from "react";
import { Title, useAdmin } from "@/components/admin/Shell";
import { api } from "@/lib/client";

export default function AccountPage() {
  const { fail } = useAdmin();
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (f.password !== f.repeat) return setError("The new passwords don't match.");
    try {
      await api("/api/admin/account/password", "POST", { current: f.current, password: f.password });
      // Changing the password signs out every session, this one included.
      location.assign("/admin/login");
    } catch (err) {
      if ((err as { status?: number }).status === 401) fail(err);
      else setError((err as Error).message);
    }
  }
  return (
    <>
      <Title>My account</Title>
      <form method="post" onSubmit={submit} className="card max-w-sm space-y-4 p-5">
        <h2 className="font-semibold">Change password</h2>
        <Field label="Current password"><Input name="current" type="password" autoComplete="current-password" required /></Field>
        <Field label="New password (10 characters or more)"><Input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={200} /></Field>
        <Field label="Repeat new password"><Input name="repeat" type="password" autoComplete="new-password" required minLength={10} maxLength={200} /></Field>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button variant="primary">Change password</Button>
        <p className="text-xs text-muted">You’ll be signed out everywhere and asked to sign in again.</p>
      </form>
    </>
  );
}
