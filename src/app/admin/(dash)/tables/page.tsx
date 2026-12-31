"use client";
/* eslint-disable @next/next/no-img-element */
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { ask } from "@/components/Dialog";
import type { TableRow } from "@/modules/tables";

export default function TablesPage() {
  const { role } = useAdmin();
  const manage = role === "owner" || role === "manager";
  const { data, reload } = useAdminData<TableRow[]>("/api/admin/tables");
  const { run, busy } = useAction(reload);
  if (!data) return <Loading />;

  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void run("/api/admin/tables", "POST", { number: Number(f.get("number")), seats: Number(f.get("seats")) });
    e.currentTarget.reset();
  }

  return (
    <>
      <Title actions={<Button variant="ghost" onClick={() => print()}>Print all QR codes</Button>}>Tables & QR</Title>
      {manage && (
        <form method="post" onSubmit={add} className="no-print mb-5 flex flex-wrap gap-2">
          <Input name="number" type="number" min={1} max={999} required aria-label="Table number" placeholder="Table number" className="w-36" />
          <Input name="seats" type="number" min={1} max={40} required defaultValue={2} aria-label="Seats" className="w-24" />
          <Button variant="primary" disabled={busy}>Add table</Button>
        </form>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {data.map((t) => (
          <article key={t.id} className="card break-inside-avoid p-4 text-center">
            <h2 className="h-display text-2xl">Table {t.number}</h2>
            <p className="no-print text-xs text-muted">{t.seats} seats · {!t.active ? "QR disabled" : t.openOrders ? `${t.openOrders} active order${t.openOrders > 1 ? "s" : ""}` : "Free"}</p>
            <img src={`/api/admin/tables/${t.id}/qr?v=${t.token.slice(0, 6)}`} alt={`QR code for table ${t.number}`} className={`mx-auto my-2 w-full max-w-44 ${t.active ? "" : "opacity-20"}`} />
            <p className="text-xs">Scan to order</p>
            <div className="no-print mt-3 flex flex-wrap justify-center gap-1">
              <a className="btn btn-ghost btn-sm" href={`/api/admin/tables/${t.id}/qr?format=png&download`}>PNG</a>
              <a className="btn btn-ghost btn-sm" href={`/api/admin/tables/${t.id}/qr?download`}>SVG</a>
              <a className="btn btn-ghost btn-sm" href={`/t/${t.token}`} target="_blank" rel="noreferrer">Open</a>
              {manage && <>
                <Button variant="ghost" size="sm" onClick={() => run(`/api/admin/tables/${t.id}`, "PATCH", { action: t.active ? "disable" : "enable" })}>{t.active ? "Disable" : "Enable"}</Button>
                <Button variant="ghost" size="sm" onClick={async () => { if (await ask({ title: "Issue a new code?", body: "Printed copies of the old one stop working.", confirm: "New code", danger: true }) !== null) void run(`/api/admin/tables/${t.id}`, "PATCH", { action: "rotate" }); }}>New code</Button>
                <Button variant="ghost" size="sm" onClick={async () => { if (await ask({ title: `Remove table ${t.number}?`, confirm: "Remove", danger: true }) !== null) void run(`/api/admin/tables/${t.id}`, "PATCH", { action: "archive" }); }}>Remove</Button>
              </>}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
