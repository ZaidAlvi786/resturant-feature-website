import { subscribe, type AppEvent } from "@/modules/events";

/** Sends only a "something changed" signal; clients refetch through the authorised endpoint. */
export async function eventStream(req: Request, matches: (e: AppEvent) => boolean, stillAllowed: () => Promise<boolean>) {
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    async start(controller) {
      const send = (chunk: string) => { try { controller.enqueue(encoder.encode(chunk)); } catch { cleanup(); } };
      const unsubscribe = await subscribe((event) => matches(event) && send(`data: ${JSON.stringify({ kind: event.kind })}\n\n`));
      const heartbeat = setInterval(async () => {
        if (await stillAllowed()) return send(": ping\n\n");
        cleanup();
        controller.close();
      }, 25_000);
      cleanup = () => { clearInterval(heartbeat); unsubscribe(); };
      req.signal.addEventListener("abort", () => cleanup());
      send("retry: 3000\n\n: connected\n\n");
    },
    cancel: () => cleanup(),
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
