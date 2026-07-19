"use client";
import { formatMoney } from "@/lib/money";
import { allowedNext, statusLabel } from "@/modules/order-state";
import type { OrderView } from "@/modules/orders";
import type { OrderStatus } from "@/modules/types";
import { useAction, useAdmin } from "./Shell";

export const statusColor: Record<OrderStatus, string> = {
