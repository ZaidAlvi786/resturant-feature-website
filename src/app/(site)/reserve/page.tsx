import { notFound } from "next/navigation";
import { ReserveForm } from "@/components/site/ReserveForm";
import { clock } from "@/lib/clock";
import { pageTenant } from "@/lib/page";
import { zoned } from "@/modules/hours";
import { getSettings } from "@/modules/settings";

export const metadata = { title: "Reserve a table" };

export default async function ReservePage() {
  const settings = await getSettings((await pageTenant()).id);
  if (!settings.reservationsEnabled) notFound();
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <p className="eyebrow">{settings.name}</p>
      <h1 className="h-display mb-2 text-4xl">Reserve a table</h1>
      <p className="mb-6 text-sm text-muted">Send a request and the team will confirm it by phone.</p>
      <ReserveForm today={zoned(clock.now(), settings.timezone).date} maxParty={settings.maxParty} />
    </div>
  );
}
