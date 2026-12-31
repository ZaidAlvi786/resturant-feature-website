"use client";
import { Empty, Loading, Title, useAction, useAdminData } from "@/components/admin/Shell";
import { ask } from "@/components/Dialog";
import type { Reservation } from "@/modules/reservations";

export default function ReservationsPage() {
  const { data, reload } = useAdminData<Reservation[]>("/api/admin/reservations");
  const { run, busy } = useAction(reload);
  if (!data) return <Loading />;
  return (
    <>
      <Title>Reservations</Title>
      {!data.length ? <Empty>No upcoming requests.</Empty> : (
        <ul className="card divide-y divide-line">
          {data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <b>{r.date} {r.time}</b><span>{r.guests} guests</span><span>{r.name} · <a href={`tel:${r.phone}`}>{r.phone}</a></span>
              {r.note && <span className="text-muted">“{r.note}”</span>}
              <span className="ml-auto rounded-full border border-line px-2 py-0.5 text-xs capitalize">{r.status}</span>
              {r.status === "requested" && <>
                <button disabled={busy} className="btn btn-primary btn-sm" onClick={() => run("/api/admin/reservations", "PATCH", { id: r.id, status: "confirmed" })}>Confirm</button>
                <button disabled={busy} className="btn btn-ghost btn-sm" onClick={() => run("/api/admin/reservations", "PATCH", { id: r.id, status: "declined" })}>Decline</button>
              </>}
              {r.status === "confirmed" && <button disabled={busy} className="btn btn-ghost btn-sm" onClick={async () => { if (await ask({ title: "Cancel this booking?", confirm: "Cancel booking", danger: true }) !== null) void run("/api/admin/reservations", "PATCH", { id: r.id, status: "cancelled" }); }}>Cancel</button>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
