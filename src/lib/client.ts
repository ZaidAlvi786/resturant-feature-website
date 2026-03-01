"use client";
import { useCallback, useEffect, useRef, useState } from "react";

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

/** Refetch on server events. Also refetches on reconnect so nothing is missed while offline. */
export function useLive(url: string | null, onChange: (kind?: string) => void) {
  const [connected, setConnected] = useState(true);
  const handler = useRef(onChange);
  useEffect(() => { handler.current = onChange; }, [onChange]);
  useEffect(() => {
    if (!url) return;
    const source = new EventSource(url);
    source.onopen = () => { setConnected(true); handler.current(); };
    source.onmessage = (e) => handler.current(JSON.parse(e.data).kind);
    source.onerror = () => setConnected(false);
    const poll = setInterval(() => handler.current(), 30_000);
    return () => { source.close(); clearInterval(poll); };
  }, [url]);
  return connected;
}
