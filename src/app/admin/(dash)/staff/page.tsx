"use client";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useState } from "react";
import { ask } from "@/components/Dialog";
import { Empty, Loading, Title, useAdmin, useAdminData } from "@/components/admin/Shell";
import { api } from "@/lib/client";
import type { StaffMember } from "@/modules/staff";
import type { Role } from "@/modules/types";

export default function StaffPage() {
  const { role, fail } = useAdmin();
  const { data, reload } = useAdminData<StaffMember[]>("/api/admin/staff");
  const [link, setLink] = useState<{ who: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const grantable: Role[] = role === "owner" ? ["owner", "manager", "staff", "kitchen"] : ["staff", "kitchen"];

  async function run<T>(action: () => Promise<T>) {
    setBusy(true);
    try { return await action(); }
    catch (e) { fail(e); }
    finally { setBusy(false); await reload(); }
  }
  const show = (who: string, result?: { link: string }) => { if (result) { setLink({ who, url: result.link }); setCopied(false); } };

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const result = await run(() => api<{ link: string }>("/api/admin/staff", "POST", f));
    if (result) { form.reset(); show(f.name, result); }
  }

  return (
    <>
      <Title>Staff</Title>
      <form method="post" onSubmit={add} className="card mb-4 grid gap-3 p-4 sm:grid-cols-4">
        <Field label="Name"><Input name="name" required maxLength={80} /></Field>
        <Field label="Email"><Input name="email" type="email" required maxLength={120} /></Field>
        <Field label="Role"><Select name="role" defaultValue="staff" className="capitalize" options={grantable.map((r) => ({ value: r, label: <span className="capitalize">{r}</span> }))} /></Field>
        <Button variant="primary" className="self-end" disabled={busy}>Add person</Button>
      </form>
      {link && (
        <div role="status" className="card mb-4 space-y-2 border-amber-500 p-4 text-sm">
          <p><b>One-time link for {link.who}.</b> Give it to them privately. It works once, expires in 72 hours and won’t be shown again.</p>
          <div className="flex flex-wrap gap-2">
            <Input readOnly aria-label="Password link" value={link.url} className="flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
            <Button type="button" variant="ghost" onClick={() => navigator.clipboard.writeText(link.url).then(() => setCopied(true)).catch(fail)}>{copied ? "Copied" : "Copy"}</Button>
            <Button type="button" variant="ghost" onClick={() => setLink(null)}>Done</Button>
          </div>
        </div>
      )}
      {!data ? <Loading /> : !data.length ? <Empty>No staff yet.</Empty> : (
        <ul className="card divide-y divide-line">
          {data.map((m) => {
            const editable = grantable.includes(m.role);
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <div className="min-w-48 flex-1"><p className="font-semibold">{m.name}</p><p className="text-xs text-muted">{m.email}{m.pending && " · hasn’t set a password yet"}</p></div>
                {editable ? (
                  <>
                    <Select aria-label={`Role for ${m.name}`} value={m.role} disabled={busy} className="!min-h-9 !w-auto capitalize"
                      options={grantable.map((r) => ({ value: r, label: <span className="capitalize">{r}</span> }))}
                      onValueChange={async (next) => { if (await ask({ title: `Change ${m.name} to ${next}?`, confirm: "Change role" }) !== null) void run(() => api(`/api/admin/staff/${m.id}`, "PATCH", { role: next })); }} />
                    {!m.shared && <Button variant="ghost" size="sm" disabled={busy} onClick={() => run(() => api<{ link: string }>(`/api/admin/staff/${m.id}/reset`, "POST")).then((r) => show(m.name, r))}>{m.pending ? "New invite link" : "Reset password"}</Button>}
                    <Button variant="ghost" size="sm" className="text-red-700" disabled={busy} onClick={async () => { if (await ask({ title: `Remove ${m.name}?`, body: "They lose access immediately.", confirm: "Remove", danger: true }) !== null) void run(() => api(`/api/admin/staff/${m.id}`, "DELETE")); }}>Remove</Button>
                  </>
                ) : <span className="capitalize text-muted">{m.role}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
