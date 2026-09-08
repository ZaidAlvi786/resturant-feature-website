"use client";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/** Gives mouse-wheel scrolling a gentle glide. Touch scrolling stays native, and reduced motion turns it off. */
export function SmoothScroll() {
  useEffect(() => {
