"use client";
/** In-app replacement for window.confirm and window.prompt. `ask()` resolves to null when the guest backs out. */
import { useEffect, useRef, useState } from "react";

export interface Ask {
  title: string;
  body?: string;
  confirm?: string;
  cancel?: string;
  danger?: boolean;
  input?: { label: string; type?: "text" | "number"; required?: boolean; max?: number; placeholder?: string };
  /** Buttons to pick from instead of a single confirm; the chosen value is returned. */
  choices?: { value: string; label: string }[];
}
type Request = Ask & { done(value: string | null): void };

let show: ((request: Request) => void) | null = null;
export const ask = (options: Ask) => new Promise<string | null>((done) => (show ? show({ ...options, done }) : done(null)));

export function DialogHost() {
  const [request, set] = useState<Request | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    show = (next) => set((old) => { old?.done(null); return next; });
    return () => { show = null; };
  }, []);
  useEffect(() => { if (request && !ref.current?.open) ref.current?.showModal(); }, [request]);
  if (!request) return null;
  const close = (value: string | null) => { request.done(value); ref.current?.close(); set(null); };
  const { input } = request;

  return (
    <dialog ref={ref} aria-labelledby="dialog-title" data-lenis-prevent className="dialog"
      onCancel={(e) => { e.preventDefault(); close(null); }} onClick={(e) => { if (e.target === e.currentTarget) close(null); }}>
      <form className="space-y-4 p-5" onSubmit={(e) => {
        e.preventDefault();
        close(String(new FormData(e.currentTarget).get("value") ?? "").trim());
      }}>
        <h2 id="dialog-title" className="h-display text-2xl">{request.title}</h2>
        {request.body && <p className="text-sm text-muted">{request.body}</p>}
        {input && (
          <label className="block">
            <span className="label">{input.label}</span>
            <input name="value" className="field" autoFocus type={input.type ?? "text"} required={input.required} placeholder={input.placeholder}
              {...(input.type === "number" ? { min: 1, max: input.max } : { maxLength: input.max ?? 200 })} />
          </label>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => close(null)}>{request.cancel ?? "Back"}</button>
          {request.choices
            ? request.choices.map((c) => <button type="button" key={c.value} className="btn btn-primary" onClick={() => close(c.value)}>{c.label}</button>)
            : <button className={`btn ${request.danger ? "bg-red-700 text-white" : "btn-primary"}`}>{request.confirm ?? "OK"}</button>}
        </div>
      </form>
    </dialog>
  );
}
