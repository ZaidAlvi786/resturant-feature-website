"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { DishArt } from "@/components/art/DishArt";

export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.section initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className={className}>
      {children}
    </motion.section>
  );
}

export function HeroDish({ art }: { art: string }) {
  const { scrollY } = useScroll();
  const rotate = useTransform(scrollY, [0, 900], [0, 80]);
  return (
    <motion.div initial={{ scale: 0.7, rotate: -40, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 70, damping: 16 }}>
      <motion.div style={{ rotate }}><DishArt art={art} className="w-full drop-shadow-2xl" /></motion.div>
    </motion.div>
  );
}
