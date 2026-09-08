"use client";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/** Gives mouse-wheel scrolling a gentle glide. Touch scrolling stays native, and reduced motion turns it off. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.12, allowNestedScroll: true, stopInertiaOnNavigate: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
