"use client";
import { motion, useScroll, useSpring } from "framer-motion";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Loading bar for moves between pages, plus a thin line showing how far down the page you are. */
export function Progress() {
  const path = usePathname();
  const [loading, setLoading] = useState<"idle" | "busy" | "done">("idle");
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });

  useEffect(() => {
    const start = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target || link.hasAttribute("download")) return;
      if (link.origin === location.origin && link.pathname !== location.pathname) setLoading("busy");
    };
    document.addEventListener("click", start, true);
    return () => document.removeEventListener("click", start, true);
  }, []);
  useEffect(() => { setLoading((s) => (s === "busy" ? "done" : s)); }, [path]);
  useEffect(() => {
    if (loading === "idle") return;
    // A navigation that never lands must not leave the bar up.
    const t = setTimeout(() => setLoading("idle"), loading === "done" ? 450 : 8000);
    return () => clearTimeout(t);
  }, [loading]);

  return (
    <>
      <motion.div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-accent opacity-60" style={{ scaleX }} />
      {loading !== "idle" && <div role="progressbar" aria-label="Loading page" className={`route-bar ${loading === "done" ? "route-bar-done" : ""}`} />}
    </>
  );
}
