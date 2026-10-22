"use client";
import { Empty, Loading, Title, useAction, useAdminData } from "@/components/admin/Shell";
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
