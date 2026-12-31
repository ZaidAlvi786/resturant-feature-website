export interface Realtime { url: string; key: string; topic: string }

/** Listens to one Supabase Realtime broadcast channel over its WebSocket protocol, reconnecting when dropped. */
export function listenRealtime({ url, key, topic }: Realtime, on: { open(): void; change(kind?: string): void; down(): void }) {
  let socket: WebSocket;
  let heartbeat: ReturnType<typeof setInterval>;
  let retry: ReturnType<typeof setTimeout>;
  let stopped = false;
  let ref = 0;
  const open = () => {
    socket = new WebSocket(`${url.replace(/^http/, "ws")}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`);
    const send = (to: string, event: string, payload: object) => socket.send(JSON.stringify({ topic: to, event, payload, ref: String(++ref) }));
    socket.onopen = () => {
      send(`realtime:${topic}`, "phx_join", { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } });
      heartbeat = setInterval(() => send("phoenix", "heartbeat", {}), 20_000);
    };
    socket.onmessage = (e) => {
      const message = JSON.parse(e.data);
      if (message.topic !== `realtime:${topic}`) return;
      if (message.event === "phx_reply" && message.payload?.status === "ok") on.open();
      else if (message.event === "broadcast") on.change(message.payload?.payload?.kind);
      else if (message.event === "phx_error" || message.event === "phx_close" || message.payload?.status === "error") socket.close();
    };
    socket.onclose = () => {
      clearInterval(heartbeat);
      if (stopped) return;
      on.down();
      retry = setTimeout(open, 3000);
    };
  };
  open();
  return () => { stopped = true; clearInterval(heartbeat); clearTimeout(retry); socket.close(); };
}
