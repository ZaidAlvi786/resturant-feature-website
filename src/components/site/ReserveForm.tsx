"use client";
import { Button } from "@/components/ui/Button";
import { Field, Input, TextArea } from "@/components/ui/Field";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import type { Slot } from "@/modules/reservations";

export function ReserveForm({ today, maxParty }: { today: string; maxParty: number }) {
  const [date, setDate] = useState(today);
  const [guests, setGuests] = useState(Math.min(2, maxParty));
  const [time, setTime] = useState("");
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});
  const ready = date && guests >= 1 && guests <= maxParty;
  const { data, error, reload } = useApi<{ slots: Slot[] }>(ready ? `/api/reservations/availability?date=${date}&guests=${guests}` : null);
  const chosen = data?.slots.find((s) => s.time === time && s.available);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setState({ busy: true });
    try {
      await api("/api/reservations", "POST", { name: f.name, phone: f.phone, note: f.note, date, guests, time });
      setState({ done: true });
    } catch (err) {
      setState({ error: (err as Error).message });
      setTime("");
      void reload();
    }
  }
  if (state.done)
    return <div role="status" className="card p-6"><h2 className="h-display text-2xl">Request received</h2><p className="mt-2 text-muted">{date} at {time} for {guests}. It isn’t confirmed yet. The team will call you.</p></div>;
  return (
    <form method="post" onSubmit={submit} className="card grid gap-4 p-5 sm:grid-cols-2">
      <Field label="Date"><Input type="date" required min={today} value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }} /></Field>
      <Field label={<>Guests (up to {maxParty})</>}><Input type="number" min={1} max={maxParty} required value={guests || ""} onChange={(e) => { setGuests(Number(e.target.value)); setTime(""); }} /></Field>
      <fieldset className="sm:col-span-2">
        <legend className="label">Time</legend>
        {error ? <p className="text-sm text-accent">{error.message}</p>
          : !data ? <p className="text-sm text-muted">{ready ? "Checking availability…" : "Choose a date and party size."}</p>
          : !data.slots.length ? <p className="text-sm text-muted">We’re not taking bookings on this date. Try another day.</p>
          : (
            <div className="grid max-h-52 grid-cols-4 gap-2 overflow-y-auto">
              {data.slots.map((s) => (
                <Button type="button" key={s.time} disabled={!s.available} aria-pressed={s.time === time} onClick={() => setTime(s.time)}
                  variant={s.time === time ? "primary" : "ghost"} size="sm" className={`${s.available ? "" : "line-through"}`}>{s.time}</Button>
              ))}
            </div>
          )}
        {data && data.slots.length > 0 && !data.slots.some((s) => s.available) && <p className="mt-2 text-sm text-muted">Fully booked for this party size.</p>}
      </fieldset>
      <Field label="Name" className="sm:col-span-2"><Input name="name" autoComplete="name" required maxLength={80} /></Field>
      <Field label="Phone" className="sm:col-span-2"><Input name="phone" type="tel" autoComplete="tel" required minLength={5} maxLength={30} /></Field>
      <Field label="Note (optional)" className="sm:col-span-2"><TextArea name="note" rows={2} maxLength={300} /></Field>
      {state.error && <p role="alert" className="text-sm text-accent sm:col-span-2">{state.error}</p>}
      <Button variant="primary" className="sm:col-span-2" disabled={state.busy || !chosen}>{state.busy ? "Sending…" : chosen ? `Request ${time}` : "Choose a time"}</Button>
    </form>
  );
}
