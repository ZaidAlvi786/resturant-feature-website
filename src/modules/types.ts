import type { Schedule } from "./hours";

export type Role = "owner" | "manager" | "staff" | "kitchen";
export type OrderType = "dine_in" | "takeaway" | "delivery";
export type OrderStatus =
  | "pending" | "confirmed" | "preparing" | "ready" | "served" | "completed" | "rejected" | "cancelled";

export interface Theme {
