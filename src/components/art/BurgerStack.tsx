"use client";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import Link from "next/link";
import { useRef, useState } from "react";
import { burgerImage, burgerStack } from "./burger";

const layers = burgerStack(["lettuce", "tomato", "patty", "cheese", "bacon", "onion"]);
const step = 0.82 / (layers.length - 1);
/** Scroll position at which layer `i` has landed. The first is already on the plate. */
const landed = (i: number) => i * step;

function Layer({ index, progress }: { index: number; progress: MotionValue<number> }) {
  const { name, w, h, y: centre } = layers[index];
  const range = [landed(index) - step, landed(index)];
  // Falls with gathering speed, then gives a little on impact.
  const y = useTransform(progress, range, ["-75vh", "0vh"], { ease: (t) => t * t });
  const opacity = useTransform(progress, [range[0], range[0] + step * 0.4], [index ? 0 : 1, 1]);
  const rotate = useTransform(progress, range, [index % 2 ? -14 : 14, 0]);
  const squash = useTransform(progress, [range[1] - step * 0.15, range[1], range[1] + step * 0.3], [1, index ? 0.92 : 1, 1]);
  return (
    <motion.img
      src={burgerImage(name)}
      alt=""
      draggable={false}
      className="absolute"
      style={{
        // The box is 100 wide and 105 tall, so vertical values are divided by 1.05.
        width: `${w}%`, height: `${h / 1.05}%`, left: `${50 - w / 2}%`, top: `${(centre - h / 2) / 1.05}%`, maxWidth: "none",
        y, rotate, opacity, scaleY: squash, zIndex: index + 1, filter: "drop-shadow(0 14px 10px rgba(0,0,0,.45))", willChange: "transform",
      }}
    />
  );
}

export function BurgerStack({ builderHref }: { builderHref?: string }) {
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6, restDelta: 0.0002 });
  const assembled = useMotionValue(1);
  const progress = reduced ? assembled : smooth;
  const [current, setCurrent] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setCurrent(Math.min(layers.length - 1, Math.round(v / step))));
  const steam = useTransform(progress, [0.84, 0.95], [0, 1]);
  const glow = useTransform(progress, [0, 1], [0.25, 0.8]);

  return (
    <section ref={section} className={reduced ? "" : "h-[480vh]"} style={{ background: "#0e0b09", color: "#f6efe6" }}>
      <div className="sticky top-0 mx-auto grid h-dvh max-w-6xl items-center gap-2 overflow-hidden px-5 md:grid-cols-[1fr_1.2fr]">
        <div className="self-end md:self-center">
          <p className="eyebrow">Stacked to order</p>
          <h1 className="h-display mt-2 text-4xl sm:text-6xl">The Smash Stack</h1>
          <p className="mt-3 opacity-70">{reduced ? "Built to order, layer by layer." : current < layers.length - 1 ? "Scroll to build it." : "Ready to eat."}</p>
          {!reduced && <p aria-live="polite" className="mt-4 text-lg font-semibold text-accent">+ {layers[current].label}</p>}
          {builderHref && <Link href={builderHref} className="btn btn-primary mt-5">Build your own</Link>}
        </div>
        <div className="relative mx-auto aspect-[1/1.05] w-full max-w-[min(30rem,62dvh)] self-start md:self-center">
          <motion.div aria-hidden className="absolute inset-[-20%] rounded-full" style={{ opacity: glow, background: "radial-gradient(closest-side, rgba(255,140,50,.45), transparent)" }} />
          <div role="img" aria-label={`A burger being assembled: ${layers.map((l) => l.label.toLowerCase()).join(", ")}`} className="absolute inset-0">
            {layers.map((l, i) => <Layer key={l.name} index={i} progress={progress} />)}
          </div>
          <motion.div aria-hidden className="pointer-events-none absolute inset-x-[20%] top-[-6%] z-20 h-[40%]" style={{ opacity: steam }}>
            {[0, 1, 2, 3].map((i) => (
              <motion.span key={i} className="absolute bottom-0 block h-24 w-10 rounded-full bg-white/20 blur-xl" style={{ left: `${i * 28}%` }}
                animate={reduced ? undefined : { y: [20, -90], opacity: [0, 0.9, 0], scale: [0.8, 1.7] }}
                transition={{ duration: 3.2, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }} />
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
