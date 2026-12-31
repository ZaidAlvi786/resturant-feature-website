import { BUCKET } from "../src/lib/storage";
import { supabaseRequest } from "../src/lib/supabase";

/** Private: photos are only served through /api/uploads, which checks which restaurant is asking. */
export async function ensureBucket() {
  const found = await supabaseRequest(`/storage/v1/bucket/${BUCKET}`);
  if (found.ok) {
    if ((await found.json()).public) throw new Error(`The "${BUCKET}" bucket is public. Make it private in Supabase.`);
    return;
  }
  const made = await supabaseRequest("/storage/v1/bucket", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }),
  });
  if (!made.ok) throw new Error(`Could not create the photo bucket ${made.status}: ${await made.text()}`);
  console.log(`Created private bucket "${BUCKET}".`);
}
