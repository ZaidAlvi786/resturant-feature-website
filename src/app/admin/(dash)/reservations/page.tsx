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
