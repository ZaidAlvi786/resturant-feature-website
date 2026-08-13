"use client";
import Link from "next/link";
import { DishImage } from "@/components/art/DishArt";
import { formatMoney } from "@/lib/money";
import { basePrice } from "@/modules/pricing";
import type { MenuItem } from "@/modules/types";

export function DishCard({ item, currency, onSelect }: { item: MenuItem; currency: string; onSelect?: (item: MenuItem) => void }) {
  const inner = (
    <>
