import { subscribe, type AppEvent } from "@/modules/events";

/** Sends only a "something changed" signal; clients refetch through the authorised endpoint. */
export async function eventStream(req: Request, matches: (e: AppEvent) => boolean, stillAllowed: () => Promise<boolean>) {
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    async start(controller) {
