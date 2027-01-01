"use client";
import { RadioGroup } from "radix-ui";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, TextArea } from "@/components/ui/Field";
import { api } from "@/lib/client";

export function ReviewForm({ token, done }: { token: string; done: boolean }) {
  const [rating, setRating] = useState(0);
  const [state, setState] = useState<{ busy?: boolean; sent?: boolean; error?: string }>({});
  if (state.sent || done) return <p role="status" className="card page-in mt-6 p-5 text-center text-sm">Thank you for your review. ★</p>;

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = String(new FormData(e.currentTarget).get("body"));
    setState({ busy: true });
    try { await api(`/api/orders/${token}/review`, "POST", { rating, body }); setState({ sent: true }); }
    catch (err) { setState({ error: (err as Error).message }); }
  }
  return (
    <form id="review" method="post" onSubmit={send} className="card mt-6 scroll-mt-24 space-y-3 p-5">
      <h2 className="h-display text-2xl">How was it?</h2>
      <RadioGroup.Root aria-label="Rating out of five" className="flex gap-1" value={String(rating || "")} onValueChange={(v) => setRating(Number(v))}>
        {[1, 2, 3, 4, 5].map((n) => (
          <RadioGroup.Item key={n} value={String(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} className={`star ${n <= rating ? "star-on" : ""}`}>★</RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <Field label="Tell the kitchen"><TextArea name="body" rows={2} required minLength={2} maxLength={600} /></Field>
      {state.error && <p role="alert" className="text-sm text-accent">{state.error}</p>}
      <Button variant="primary" className="w-full" busy={state.busy} disabled={!rating}>Send review</Button>
    </form>
  );
}
