import type { OrderStatus, OrderType, Role } from "./types";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served"],
  served: ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
};

const kitchenMoves: Partial<Record<OrderStatus, OrderStatus[]>> = {
  confirmed: ["preparing"],
  preparing: ["ready"],
};

export function allowedNext(from: OrderStatus, role: Role): OrderStatus[] {
  return role === "kitchen" ? (kitchenMoves[from] ?? []) : transitions[from];
}
export const canTransition = (from: OrderStatus, to: OrderStatus, role: Role) => allowedNext(from, role).includes(to);
export const isOpen = (s: OrderStatus) => transitions[s].length > 0;

export function statusLabel(status: OrderStatus, type: OrderType): string {
  const served = { dine_in: "Served", takeaway: "Collected", delivery: "Delivered" }[type];
  const ready = { dine_in: "Ready to serve", takeaway: "Ready for pickup", delivery: "Ready to dispatch" }[type];
  return {
    pending: "Awaiting confirmation", confirmed: "Confirmed", preparing: "Preparing", ready,
    served, completed: "Completed", rejected: "Rejected", cancelled: "Cancelled",
  }[status];
}
