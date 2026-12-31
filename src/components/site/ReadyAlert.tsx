"use client";
/** Tells the guest the moment their order is ready, while this page is still open (even in the background). */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { OrderStatus } from "@/modules/types";

export function ReadyAlert({ number, status }: { number: number; status: OrderStatus }) {
  const [on, setOn] = useState(false);
  const previous = useRef(status);

  useEffect(() => {
    const became = previous.current !== status && status === "ready";
    previous.current = status;
    if (!became) return;
    const title = document.title;
    document.title = "🔔 Your order is ready";
    navigator.vibrate?.([200, 100, 200]);
    // Some phones only allow notifications from an installed app, and throw here; the title and buzz still work.
    try { if (on && Notification.permission === "granted") new Notification(`Order #${number} is ready`, { tag: `order-${number}` }); } catch { /* unsupported */ }
    return () => { document.title = title; };
  }, [status, number, on]);

  if (!["pending", "confirmed", "preparing"].includes(status)) return null;
  async function enable() {
    const answer = typeof Notification === "undefined" ? "denied" : await Notification.requestPermission();
    setOn(answer === "granted");
  }
  return on
    ? <p role="status" className="mt-4 text-center text-sm text-muted">🔔 We’ll alert you when it’s ready. Keep this page open.</p>
    : <Button variant="ghost" className="mt-4 w-full" onClick={enable}>🔔 Tell me when it’s ready</Button>;
}
