import Link from "next/link";
import { GuideButton } from "@/components/site/Guide";
import { cachedSettings } from "@/lib/cached";
import { pageTenant } from "@/lib/page";
import { guideFor } from "@/modules/guide";
import { onlinePayments } from "@/lib/stripe";

export const metadata = { title: "How it works", description: "Ordering, paying, offers and reward points, explained." };

export default async function HowItWorksPage() {
  const settings = await cachedSettings((await pageTenant()).id);
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="h-display text-5xl">How it works</h1>
      <p className="mt-2 text-muted">Everything about ordering, paying and rewards, in plain words.</p>
      <GuideButton className="btn btn-ghost mt-4">▶ Show me the quick tour</GuideButton>
      <div className="stagger mt-8 space-y-4">
        {guideFor(settings, onlinePayments()).map((s) => (
          <section key={s.id} id={s.id} className="card scroll-mt-24 p-5">
            <h2 className="h-display text-2xl">{s.title}</h2>
            <p className="mt-1 text-sm font-semibold text-accent">{s.summary}</p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{s.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
          </section>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted">Still unsure? Ask a member of staff{settings.phone && <>, or call <a href={`tel:${settings.phone}`} className="underline">{settings.phone}</a></>}.</p>
      <Link href="/menu" className="btn btn-primary mt-4">See the menu</Link>
    </div>
  );
}
