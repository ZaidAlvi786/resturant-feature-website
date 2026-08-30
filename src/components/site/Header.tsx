"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";

export function Header({ name, logoUrl, tableNumber }: { name: string; logoUrl: string | null; tableNumber: number | null }) {
  const { lines, open } = useCart();
