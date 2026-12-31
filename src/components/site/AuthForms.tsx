"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { api } from "@/lib/client";

type Mode = "signin" | "signup" | "forgot";
const titles: Record<Mode, string> = { signin: "Welcome back", signup: "Create your account", forgot: "Reset your password" };

function useSubmit(send: (fields: Record<string, string>) => Promise<unknown>) {
  const [state, setState] = useState<{ busy?: boolean; error?: string; done?: boolean }>({});
  return {
    state, reset: () => setState({}),
    submit: async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      setState({ busy: true });
      try { await send(fields); setState({ done: true }); }
      catch (err) { setState({ error: (err as Error).message }); }
    },
  };
}

export function AuthForms({ restaurant, loyaltyEvery }: { restaurant: string; loyaltyEvery: number }) {
  const [mode, setMode] = useState<Mode>("signin");
  const { state, submit, reset } = useSubmit(async (fields) => {
    await api(`/api/account/${mode === "signin" ? "login" : mode}`, "POST", fields);
    if (mode !== "forgot") location.reload();
  });
  const go = (next: Mode) => { setMode(next); reset(); };

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <p className="eyebrow">{restaurant}</p>
      <h1 className="h-display mt-2 text-4xl">{titles[mode]}</h1>
      <p className="mt-2 text-sm text-muted">
        {mode === "forgot" ? "We’ll email you a link to choose a new one." : `Keep your orders in one place and order your usual again${loyaltyEvery ? `, with a reward after every ${loyaltyEvery} orders` : ""}.`}
      </p>
      {mode === "forgot" && state.done ? (
        <p role="status" className="card mt-6 p-4 text-sm">If that email has an account, a link is on its way.</p>
      ) : (
        <form key={mode} method="post" onSubmit={submit} className="card page-in mt-6 space-y-3 p-5">
          {mode === "signup" && <>
            <Field label="Name"><Input name="name" autoComplete="name" required maxLength={80} /></Field>
            <Field label="Phone (optional)"><Input name="phone" type="tel" autoComplete="tel" maxLength={30} /></Field>
          </>}
          <Field label="Email"><Input name="email" type="email" autoComplete="email" required maxLength={120} /></Field>
          {mode !== "forgot" && (
            <Field label={mode === "signup" ? "Password (10 characters or more)" : "Password"}>
              <Input name="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={mode === "signup" ? 10 : 1} maxLength={200} />
            </Field>
          )}
          {state.error && <p role="alert" className="text-sm font-semibold text-accent">{state.error}</p>}
          <Button variant="primary" className="w-full" busy={state.busy}>{mode === "signin" ? "Sign in" : mode === "signup" ? "Sign up" : "Email me a link"}</Button>
        </form>
      )}
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-muted">
        {mode === "signin"
          ? <><button type="button" className="underline-grow" onClick={() => go("signup")}>New here? Sign up</button><button type="button" className="underline-grow" onClick={() => go("forgot")}>Forgot password</button></>
          : <button type="button" className="underline-grow" onClick={() => go("signin")}>Back to sign in</button>}
      </div>
      <p className="mt-6 text-center text-xs text-muted">No account needed to order. <Link href="/menu" className="underline">Go to the menu</Link></p>
    </div>
  );
}

export function ResetForm() {
  const { state, submit } = useSubmit((fields) =>
    // The token is in the address fragment, which never reaches a server log.
    api("/api/account/reset", "POST", { password: fields.password, token: new URLSearchParams(location.hash.slice(1)).get("token") ?? "" }));
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="h-display text-4xl">Choose a new password</h1>
      {state.done ? (
        <div role="status" className="card mt-6 p-4 text-sm"><p>Your password is changed.</p><Link href="/account" className="btn btn-primary mt-3">Sign in</Link></div>
      ) : (
        <form method="post" onSubmit={submit} className="card mt-6 space-y-3 p-5">
          <Field label="New password (10 characters or more)"><Input name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={200} /></Field>
          {state.error && <p role="alert" className="text-sm font-semibold text-accent">{state.error}</p>}
          <Button variant="primary" className="w-full" busy={state.busy}>Save password</Button>
        </form>
      )}
    </div>
  );
}
