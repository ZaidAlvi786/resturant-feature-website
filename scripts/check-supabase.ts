/** npm run check:supabase : proves the Supabase keys in .env.test.local work for photos and live updates.
 *  Uploads one tiny file and deletes it again. Touches no database tables. */
import { existsSync } from "node:fs";
import { listenRealtime } from "../src/lib/realtime-client";
import { BUCKET } from "../src/lib/storage";
import { supabase, supabaseRequest } from "../src/lib/supabase";
import { ensureBucket } from "./supabase-bucket";

if (existsSync(".env.test.local")) process.loadEnvFile(".env.test.local");
const config = supabase();
if (!config?.publishableKey) {
  console.error("Set SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_PUBLISHABLE_KEY in .env.test.local.");
  process.exit(1);
}

await ensureBucket();
const file = `/storage/v1/object/${BUCKET}/check/${Date.now()}.txt`;
const put = await supabaseRequest(file, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: "check" });
if (!put.ok) throw new Error(`Upload failed ${put.status}: ${await put.text()}`);
const got = await (await supabaseRequest(file)).text();
await supabaseRequest(file, { method: "DELETE" });
if (got !== "check") throw new Error("Upload worked but reading it back did not.");
console.log("Storage: OK");

const topic = `check-${Date.now()}`;
await new Promise<void>((resolve, reject) => {
  let sent = false;
  const timer = setTimeout(() => reject(new Error("No live message arrived within 15 seconds.")), 15_000);
  const close = listenRealtime({ url: config.url, key: config.publishableKey, topic }, {
    down() {},
    open() {
      if (sent) return;
      sent = true;
      void supabaseRequest("/realtime/v1/api/broadcast", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ topic, event: "change", payload: { kind: "check" } }] }),
      }).then(async (res) => { if (!res.ok) reject(new Error(`Broadcast refused ${res.status}: ${await res.text()}`)); });
    },
    change(kind) {
      if (kind !== "check") return;
      clearTimeout(timer);
      close();
      resolve();
    },
  });
});
console.log("Realtime: OK");
