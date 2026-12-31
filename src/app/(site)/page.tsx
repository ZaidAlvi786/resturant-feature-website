import { cachedMenu, cachedPromos, cachedReviews, cachedSettings } from "@/lib/cached";
import Link from "next/link";
import { Fragment } from "react";
import { DishImage, Photograph } from "@/components/art/DishArt";
import { LazyDishArt } from "@/components/site/Reveal";
import { DishCard } from "@/components/menu/DishCard";
import { HeroDish, Reveal } from "@/components/site/Reveal";
import { pageTenant } from "@/lib/page";
import { summarise } from "@/modules/hours";
import type { MenuItem } from "@/modules/types";

export default async function Home() {
  const tenant = await pageTenant();
  const [settings, menu, promos, reviews] = await Promise.all([
    cachedSettings(tenant.id), cachedMenu(tenant.id), cachedPromos(tenant.id), cachedReviews(tenant.id),
  ]);
  const dishes = menu.items.filter((i) => !i.builder && i.available);
  const featured = menu.items.filter((i) => i.featured).slice(0, 4);
  // Each section should show something the others don't.
  // Small menus would leave this row nearly empty, so best sellers already featured may fill it.
  const bestSellers = dishes.filter((i) => i.popular);
  const popular = [...bestSellers.filter((i) => !featured.includes(i)), ...bestSellers.filter((i) => featured.includes(i))].slice(0, 4);
  const shown = new Set([...featured, ...popular]);
  // The chef's note usually names a dish, so show that one beside it.
  const note = settings.chefNote.toLowerCase();
  const chef = dishes.find((i) => i.chefPick && note.includes(i.name.toLowerCase()))
    ?? dishes.find((i) => note.includes(i.name.toLowerCase().split(" ").at(-1)!))
    ?? dishes.find((i) => i.chefPick);
  const onePerCategory = menu.categories.flatMap((c) => {
    const inCategory = dishes.filter((i) => i.categoryId === c.id);
    return inCategory.find((i) => !shown.has(i) && i !== chef) ?? inCategory[0] ?? [];
  });
  // Topped up to eight, so the strip still fills the screen when there are only a few categories.
  const fromThePass = [...onePerCategory, ...dishes.filter((i) => !onePerCategory.includes(i))].slice(0, Math.max(8, onePerCategory.length));
  const [quote, ...rest] = settings.story.split(/(?<=\.)\s+/);
  const builder = menu.items.find((i) => i.builder && i.available);
  const hero = dishes.find((i) => i.featured) ?? dishes[0];

  const grid = (title: string, eyebrow: string, items: MenuItem[]) => items.length > 0 && (
    <Reveal className="mx-auto mt-24 max-w-6xl px-4">
      <p className="eyebrow">{eyebrow}</p>
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="h-display text-3xl sm:text-4xl">{title}</h2>
        <Link href="/menu" className="more shrink-0 text-sm text-muted">View all <span aria-hidden>→</span></Link>
      </div>
      <div className={`stagger grid grid-cols-2 gap-3 ${items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>{items.map((i) => <DishCard key={i.id} item={i} currency={settings.currency} />)}</div>
    </Reveal>
  );

  return (
    <>
      <section className="mx-auto grid min-h-[78dvh] max-w-6xl items-center gap-8 overflow-hidden px-4 py-10 md:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow rise [animation-delay:400ms]">{settings.name}</p>
          <h1 className="h-display mt-3 text-5xl leading-[0.98] sm:text-7xl md:text-5xl lg:text-7xl">
            {(settings.tagline || settings.name).split(" ").map((word, i) => (
              <Fragment key={i}><span className="word" style={{ animationDelay: `${450 + i * 110}ms` }}>{word}</span>{" "}</Fragment>
            ))}
          </h1>
          <p className="rise [animation-delay:800ms] mt-5 max-w-md text-muted">{settings.story.split(/(?<=\.)\s+/).slice(0, 2).join(" ")}</p>
          <div className="rise [animation-delay:950ms] mt-8 flex flex-wrap gap-3">
            <Link href="/menu" className="btn btn-primary">Order online</Link>
            {settings.reservationsEnabled && <Link href="/reserve" className="btn btn-ghost">Reserve a table</Link>}
          </div>
        </div>
        <div className="settle [animation-delay:500ms] mx-auto w-full max-w-lg overflow-hidden rounded-card">
          {settings.coverUrl
            ? <Photograph src={settings.coverUrl} alt="" sizes="(min-width: 768px) 512px, 100vw" preload fetchPriority="high" className="drift aspect-square w-full rounded-card object-cover" />
            : hero && <HeroDish art={hero.art} />}
        </div>
      </section>

      <nav aria-label="Categories" className="no-scrollbar mx-auto flex max-w-6xl gap-3 overflow-x-auto px-4">
        {menu.categories.map((c) => {
          const sample = dishes.find((i) => i.categoryId === c.id);
          return (
            <Link key={c.id} href={`/menu?category=${c.id}`} className="card lift flex shrink-0 items-center gap-3 overflow-hidden py-2 pl-3 pr-6">
              {sample && <DishImage item={sample} sizes="56px" className="h-14 w-14" />}
              <span className="font-display text-lg font-semibold">{c.name}</span>
            </Link>
          );
        })}
      </nav>

      {promos.map((p) => (
        <Reveal key={p.id} className="mx-auto mt-10 max-w-6xl px-4">
          <div className="shine flex flex-wrap items-center justify-between gap-4 rounded-card bg-accent px-6 py-6 text-accent-ink">
            <p className="h-display text-2xl sm:text-3xl">{p.title}</p>
            <p className="text-sm">Use code <b className="rounded border border-dashed border-current px-2 py-1 tracking-widest">{p.code}</b></p>
          </div>
        </Reveal>
      ))}

      {grid("From our kitchen", "Featured", featured)}

      {builder && (
        <Reveal className="mx-auto mt-24 max-w-6xl px-4">
          <div className="card grid items-center gap-6 overflow-hidden p-6 sm:p-10 md:grid-cols-2">
            <div>
              <p className="eyebrow">Your way</p>
              <h2 className="h-display mt-2 text-4xl sm:text-5xl">{builder.name}</h2>
              <p className="mt-3 text-muted">{builder.description}</p>
              <Link href={`/build/${builder.slug}`} className="btn btn-primary mt-6">Start building</Link>
            </div>
            <LazyDishArt art={builder.art} layers={builder.groups.flatMap((g) => g.options.slice(0, g.max > 3 ? 3 : 1).flatMap((o) => o.layer ?? []))} className="mx-auto w-full max-w-sm" />
          </div>
        </Reveal>
      )}

      {grid("What regulars order", "Best sellers", popular)}

      <Reveal className="mx-auto mt-24 grid max-w-6xl gap-10 px-4 md:grid-cols-2">
        <div className="self-center">
          <p className="eyebrow">Our story</p>
          <p className="h-display mt-3 border-l-2 border-accent pl-5 text-3xl font-normal leading-tight sm:text-4xl">{quote}</p>
          {rest.length > 0 && <p className="mt-5 max-w-lg text-muted">{rest.join(" ")}</p>}
        </div>
        {chef && (
          <Link href={`/menu?item=${chef.slug}`} className="card lift flex items-center gap-5 overflow-hidden p-5">
            <DishImage item={chef} sizes="192px" className="w-36 shrink-0 sm:w-48" />
            <div><p className="eyebrow">Chef recommends</p><h3 className="h-display mt-1 text-2xl">{chef.name}</h3><p className="mt-2 text-sm text-muted">{settings.chefNote}</p></div>
          </Link>
        )}
      </Reveal>

      <Reveal className="mt-24">
        <h2 className="h-display mb-6 text-center text-3xl">From the pass</h2>
        <div className="stagger no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pt-1">
          {fromThePass.map((d, i) => (
            <Link key={d.id} href={`/menu?item=${d.slug}`} className={`card lift w-60 shrink-0 snap-center overflow-hidden ${i % 2 ? "mt-8" : "mb-8"}`}>
              <figure>
                <div className="overflow-hidden"><DishImage item={d} sizes="240px" className="w-full rounded-none!" /></div>
                <figcaption className="p-3 text-center text-sm text-muted">{d.name}</figcaption>
              </figure>
            </Link>
          ))}
        </div>
      </Reveal>

      {reviews.length > 0 && (
        <Reveal className="mx-auto mt-24 max-w-6xl px-4">
          <h2 className="h-display mb-6 text-3xl">Guest notes</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {reviews.map((r) => (
              <blockquote key={r.author} className="card p-5">
                <p aria-label={`${r.rating} out of 5`} className="text-accent">{"★".repeat(r.rating)}</p>
                <p className="mt-2 text-sm">{r.body}</p>
                <footer className="mt-3 text-xs text-muted">{r.author}</footer>
              </blockquote>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal className="mx-auto mt-24 grid max-w-6xl gap-6 px-4 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="h-display text-3xl">Opening hours</h2>
          <dl className="mt-4 divide-y divide-line text-sm">
            {(settings.schedule ? summarise(settings.schedule) : settings.hours).map((h) => <div key={h.day} className="flex justify-between gap-4 py-3"><dt>{h.day}</dt><dd className="text-muted">{h.open}</dd></div>)}
          </dl>
        </div>
        <div className="card flex flex-col justify-between gap-4 p-6">
          <div>
            <h2 className="h-display text-3xl">Find us</h2>
            <p className="mt-3 text-muted">{settings.address}</p>
            <p className="text-muted">{settings.phone} · {settings.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(settings.address)}`}>Directions</a>
            {settings.reservationsEnabled && <Link href="/reserve" className="btn btn-primary">Book a table</Link>}
          </div>
        </div>
      </Reveal>
    </>
  );
}
