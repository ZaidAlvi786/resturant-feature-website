"use client";
import { Button } from "@/components/ui/Button";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { DialogHost } from "@/components/Dialog";
import { TableRequests } from "@/components/admin/TableRequests";
import { api, useLive } from "@/lib/client";
import type { Role } from "@/modules/types";

interface AdminContext { role: Role; currency: string; revision: number; fail(error: unknown): void }
const Ctx = createContext<AdminContext | null>(null);
export const useAdmin = () => useContext(Ctx)!;

const nav: [string, string, Role[]][] = [
  ["/admin", "Overview", ["owner", "manager", "staff"]],
  ["/admin/orders", "Orders", ["owner", "manager", "staff"]],
  ["/admin/kitchen", "Kitchen", ["owner", "manager", "staff", "kitchen"]],
  ["/admin/menu", "Menu", ["owner", "manager", "staff"]],
  ["/admin/tables", "Tables & QR", ["owner", "manager", "staff"]],
  ["/admin/reservations", "Reservations", ["owner", "manager", "staff"]],
  ["/admin/promotions", "Promotions", ["owner", "manager"]],
  ["/admin/analytics", "Analytics", ["owner", "manager"]],
  ["/admin/reviews", "Reviews", ["owner", "manager"]],
  ["/admin/staff", "Staff", ["owner", "manager"]],
  ["/admin/settings", "Settings", ["owner", "manager"]],
  ["/admin/account", "My account", ["owner", "manager", "staff", "kitchen"]],
];

export function AdminShell({ children, restaurant, currency, staff }: { children: React.ReactNode; restaurant: string; currency: string; staff: { name: string; role: Role } }) {
  const path = usePathname();
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  const chime = useCallback(() => {
    const ctx = audio.current;
    if (!ctx) return;
    [880, 1175].forEach((frequency, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), start = ctx.currentTime + i * 0.18;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.25, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  }, []);

  const connected = useLive("/api/admin/stream", (kind) => {
    setRevision((r) => r + 1);
    if (kind === "order.created") { setNotice({ text: "New order received" }); chime(); }
    if (kind === "reservation.created") setNotice({ text: "New reservation request" });
    if (kind === "table.request") chime();
  });
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), 5000); return () => clearTimeout(t); }, [notice]);

  const fail = useCallback((error: unknown) => {
    const e = error as Error & { status?: number };
    if (e.status === 401) router.push("/admin/login");
    else setNotice({ text: e.message, bad: true });
  }, [router]);

  // Browsers only allow sound after a click, so staff switch it on once per visit.
  const toggleSound = () => { if (!sound) { audio.current ??= new AudioContext(); void audio.current.resume(); setTimeout(chime, 50); } else { void audio.current?.suspend(); } setSound(!sound); };

  return (
    <Ctx.Provider value={{ role: staff.role, currency, revision, fail }}>
      <div className="themed lg:flex">
        <aside className="no-print border-b border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-56 lg:flex-col lg:border-b-0 lg:border-r">
          <div className="p-4">
            <p className="h-display text-lg">{restaurant}</p>
            <p className="text-xs capitalize text-muted">{staff.name} · {staff.role}</p>
          </div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-1 lg:flex-col">
            {nav.filter(([, , roles]) => roles.includes(staff.role)).map(([href, label]) => (
              <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className="shrink-0 rounded-card px-3 py-2 text-sm font-medium aria-[current=page]:bg-ink aria-[current=page]:text-bg">{label}</Link>
            ))}
          </nav>
          <div className="flex gap-2 p-3 lg:flex-col">
            <p className="flex items-center gap-2 text-xs text-muted"><span className={`h-2 w-2 rounded-full ${connected ? "bg-green-600" : "bg-amber-500"}`} />{connected ? "Live" : "Reconnecting…"}</p>
            <Button variant="ghost" size="sm" onClick={toggleSound}>{sound ? "Sound on" : "Enable sound"}</Button>
            <Button variant="ghost" size="sm" onClick={() => api("/api/auth/logout", "POST").then(() => location.assign("/admin/login")).catch(fail)}>Sign out</Button>
          </div>
        </aside>
        <main className="min-w-0 flex-1 p-4 lg:p-8">{staff.role !== "kitchen" && <TableRequests />}{children}</main>
        <DialogHost />
        <AnimatePresence>
          {notice && (
            <motion.button role="alert" onClick={() => setNotice(null)} initial={{ x: 320 }} animate={{ x: 0 }} exit={{ x: 320 }}
              className={`fixed right-4 top-4 z-50 max-w-xs rounded-card px-5 py-3 text-left text-sm font-semibold text-white shadow-2xl ${notice.bad ? "bg-red-700" : "bg-ink"}`}>{notice.text}</motion.button>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

/** Data that refreshes whenever a live event arrives. */
export function useAdminData<T>(url: string) {
  const { revision, fail } = useAdmin();
  const [data, setData] = useState<T | null>(null);
  const latest = useRef(0);
  const reload = useCallback(() => {
    const id = ++latest.current;
    return api<T>(url).then((d) => { if (id === latest.current) setData(d); }).catch(fail);
  }, [url, fail]);
  useEffect(() => { void reload(); }, [reload, revision]);
  return { data, reload };
}

export function useAction(after?: () => unknown) {
  const { fail } = useAdmin();
  const [busy, setBusy] = useState(false);
  const run = async (url: string, method: string, data?: unknown) => {
    setBusy(true);
    try { await api(url, method, data); await after?.(); return true; }
    catch (e) { fail(e); await after?.(); return false; }
    finally { setBusy(false); }
  };
  return { run, busy };
}

export function Title({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="h-display text-3xl">{children}</h1>{actions}</div>;
}
export const Loading = () => (
  <div role="status" aria-label="Loading" className="grid gap-3 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-32" />)}</div>
);
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="card py-12 text-center text-sm text-muted">{children}</p>;
