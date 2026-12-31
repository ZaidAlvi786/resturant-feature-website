"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { listenRealtime, type Realtime } from "./realtime-client";

export async function api<T = unknown>(url: string, method = "GET", data?: unknown): Promise<T> {
  const isForm = data instanceof FormData;
  const res = await fetch(url, {
    method,
    headers: data && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? data : data === undefined ? undefined : JSON.stringify(data),
  }).catch(() => { throw new Error("You seem to be offline. Check your connection and try again."); });
  const json = await res.json().catch(() => null);
  if (!json?.ok) throw Object.assign(new Error(json?.error?.message ?? "Something went wrong."), { code: json?.error?.code, status: res.status });
  return json.data as T;
}

export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<(Error & { status?: number }) | null>(null);
  const latest = useRef(0);
  const reload = useCallback(async () => {
    if (!url) return;
    const id = ++latest.current;
    try {
      const result = await api<T>(url);
      if (id === latest.current) { setData(result); setError(null); }
    } catch (e) {
      if (id === latest.current) setError(e as Error);
    }
  }, [url]);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, reload };
}

/** Refetch on server events. Also refetches on reconnect and on a timer, so nothing is missed. */
export function useLive(url: string | null, onChange: (kind?: string) => void) {
  const [connected, setConnected] = useState(true);
  const handler = useRef(onChange);
  useEffect(() => { handler.current = onChange; }, [onChange]);
  useEffect(() => {
    if (!url) return;
    let close = () => {};
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout>;
    // The first connection follows a load that just happened; only a reconnection can have missed something.
    let dropped = false;
    const opened = () => { setConnected(true); if (dropped) handler.current(); dropped = false; };
    const changed = (kind?: string) => handler.current(kind);
    const down = () => { dropped = true; setConnected(false); };
    const connect = async () => {
      try {
        const { realtime } = await api<{ realtime: Realtime | null }>(`${url}?config`);
        if (cancelled) return;
        if (realtime) close = listenRealtime(realtime, { open: opened, change: changed, down });
        else {
          const source = new EventSource(url);
          source.onopen = opened;
          source.onmessage = (e) => changed(JSON.parse(e.data).kind);
          source.onerror = down;
          close = () => source.close();
        }
      } catch {
        if (!cancelled) { down(); retry = setTimeout(connect, 5000); }
      }
    };
    void connect();
    // A safety net for missed events. A hidden tab waits and catches up when it is looked at again.
    const poll = setInterval(() => { if (!document.hidden) handler.current(); }, 30_000);
    const shown = () => { if (!document.hidden) handler.current(); };
    document.addEventListener("visibilitychange", shown);
    return () => { cancelled = true; close(); clearTimeout(retry); clearInterval(poll); document.removeEventListener("visibilitychange", shown); };
  }, [url]);
  return connected;
}
