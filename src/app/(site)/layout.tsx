import { cachedSettings } from "@/lib/cached";
import type { Metadata } from "next";
import Link from "next/link";
import { DialogHost } from "@/components/Dialog";
import { CartProvider } from "@/components/cart/CartProvider";
import { Guide, GuideButton } from "@/components/site/Guide";
import { Header } from "@/components/site/Header";
import { guideFor } from "@/modules/guide";
import { onlinePayments } from "@/lib/stripe";
import { Loader } from "@/components/site/Loader";
import { Progress } from "@/components/site/Progress";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { clock } from "@/lib/clock";
import { pageTenant } from "@/lib/page";
import { openStatus } from "@/modules/hours";
import { currentTable } from "@/lib/table-session";
import type { Theme } from "@/modules/types";
import { currentCustomer } from "@/lib/customer-session";

const fonts = { fraunces: '"Fraunces Variable", serif', bricolage: '"Bricolage Grotesque Variable", sans-serif', inter: '"Inter Variable", sans-serif' };
// Native controls (date pickers, scrollbars) follow the brand background.
const isDark = (hex: string) => [1, 3, 5].reduce((sum, i, n) => sum + parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][n], 0) < 128;
const themeVars = (t: Theme) => ({
  colorScheme: isDark(t.bg) ? "dark" : "light",
  "--bg": t.bg, "--surface": t.surface, "--ink": t.ink, "--muted": t.muted, "--line": t.line, "--accent": t.accent,
  "--accent-ink": t.accentInk, "--radius": t.radius, "--display": fonts[t.display as keyof typeof fonts],
}) as React.CSSProperties;

export async function generateMetadata(): Promise<Metadata> {
  const s = await cachedSettings((await pageTenant()).id);
  return { title: { default: `${s.name}: ${s.tagline}`, template: `%s · ${s.name}` }, description: s.story.slice(0, 160) };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const tenant = await pageTenant();
  const [settings, table, customer] = await Promise.all([cachedSettings(tenant.id), currentTable(tenant.id), currentCustomer(tenant.id)]);
  const hours = openStatus(settings, clock.now());
  return (
    <div className="themed" style={themeVars(settings.theme)}>
      <CartProvider currency={settings.currency} tableNumber={table?.number ?? null}>
        <Loader name={settings.name} className="splash" />
        <Progress />
        <SmoothScroll />
        <DialogHost />
        <Guide sections={guideFor(settings, onlinePayments())} />
        <Header name={settings.name} logoUrl={settings.logoUrl} tableNumber={table?.number ?? null} signedIn={!!customer} />
        {settings.orderingPaused && <p role="status" className="bg-accent px-4 py-2 text-center text-sm text-accent-ink">Online ordering is paused. Please ask a member of staff.</p>}
        {!settings.orderingPaused && !hours.open && <p role="status" className="border-b border-line bg-surface px-4 py-2 text-center text-sm">{hours.message} You can still browse the menu.</p>}
        <main>{children}</main>
        <footer className="mt-20 border-t border-line px-4 pb-28 pt-12">
          <div className="mx-auto grid max-w-6xl gap-8 text-sm sm:grid-cols-3">
            <div><p className="h-display text-2xl">{settings.name}</p><p className="mt-1 text-muted">{settings.tagline}</p></div>
            <div className="text-muted"><p>{settings.address}</p><p><a href={`tel:${settings.phone}`}>{settings.phone}</a></p><p><a href={`mailto:${settings.email}`}>{settings.email}</a></p></div>
            <nav className="flex flex-col gap-1 text-muted">
              <Link href="/menu">Menu</Link>
              <Link href="/how-it-works">How it works</Link>
              <GuideButton className="text-left">Quick tour</GuideButton>
              <Link href="/account">{customer ? "Your account" : "Sign in or sign up"}</Link>
              {settings.reservationsEnabled && <Link href="/reserve">Reserve a table</Link>}
              {Object.entries(settings.socials).map(([name, url]) => <a key={name} href={url} rel="noopener noreferrer" target="_blank" className="capitalize">{name}</a>)}
              <Link href="/admin">Staff sign in</Link>
            </nav>
          </div>
        </footer>
      </CartProvider>
    </div>
  );
}
