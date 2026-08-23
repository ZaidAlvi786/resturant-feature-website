"use client";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { unitPrice } from "@/modules/pricing";
import type { AddOnGroup, MenuItem } from "@/modules/types";

/** Shared state for customising an item, used by the item sheet and the live builder. */
export function useSelection(item: MenuItem) {
