"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { DishArt } from "@/components/art/DishArt";

export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
