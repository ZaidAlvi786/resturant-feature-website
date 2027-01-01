"use client";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { CallStaff } from "@/components/site/CallStaff";
import { GuideButton } from "@/components/site/Guide";

export function Header({ name, logoUrl, tableNumber, signedIn }: { name: string; logoUrl: string | null; tableNumber: number | null; signedIn: boolean }) {
  const { lines, open } = useCart();
  const path = usePathname();
  const [recent, setRecent] = useState<string | null>(null);
  useEffect(() => { setRecent(JSON.parse(localStorage.getItem("orders") ?? "[]")[0]?.token ?? null); }, [path]);
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [path]);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  return (
    <header style={{ viewTransitionName: "site-header" }} className="header-lift sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/95 px-4 sm:px-8">
      <Link href="/" className="h-display flex min-w-0 items-center gap-2 text-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logoUrl && <img src={logoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />}
        <span className="truncate">{name}</span>
      </Link>
      <nav className="flex shrink-0 items-center gap-1 text-sm font-semibold sm:gap-4">
        {tableNumber && <CallStaff tableNumber={tableNumber} />}
        <Link href="/menu" aria-current={path === "/menu" ? "page" : undefined} className="underline-grow hidden px-2 py-2 aria-[current=page]:text-accent sm:block">Menu</Link>
        {recent && <Link href={`/order/${recent}`} className="underline-grow hidden px-2 py-2 sm:block">My order</Link>}
        {tableNumber && <Link href="/bill" className="underline-grow hidden px-2 py-2 sm:block">Bill</Link>}
        <Link href="/reserve" className="underline-grow hidden px-2 py-2 sm:block">Reserve</Link>
        <Link href="/account" className="underline-grow hidden px-2 py-2 sm:block">{signedIn ? "Account" : "Sign in"}</Link>
        <GuideButton className="hidden h-8 w-8 rounded-full border border-line text-sm hover:border-accent sm:block"><span aria-hidden>?</span><span className="sr-only">How it works</span></GuideButton>
        <Button onClick={open} variant="primary" size="sm" aria-label={`Your order, ${count} items`}>Order{count > 0 && ` (${count})`}</Button>
        <Button onClick={() => setMenu(!menu)} variant="ghost" size="sm" className="sm:hidden" aria-expanded={menu} aria-controls="site-menu" aria-label="Menu and more">{menu ? "✕" : "☰"}</Button>
      </nav>
      {menu && (
        <div id="site-menu" className="page-in absolute inset-x-0 top-16 flex flex-col border-b border-line bg-bg px-4 py-2 text-base font-semibold shadow-xl sm:hidden" onClick={() => setMenu(false)}>
          <Link href="/menu" className="py-3">Menu</Link>
          {recent && <Link href={`/order/${recent}`} className="py-3">My order</Link>}
          {tableNumber && <Link href="/bill" className="py-3">Your bill</Link>}
          <Link href="/reserve" className="py-3">Reserve a table</Link>
          <Link href="/account" className="py-3">{signedIn ? "Your account" : "Sign in or sign up"}</Link>
          <Link href="/how-it-works" className="py-3">How it works</Link>
        </div>
      )}
    </header>
  );
}
