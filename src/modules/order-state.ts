import type { OrderStatus, OrderType, Role } from "./types";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
