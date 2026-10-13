"use client";
import { useState } from "react";
import { OrderCard } from "@/components/admin/OrderCard";
import { Empty, Loading, Title, useAdminData } from "@/components/admin/Shell";
import { statusLabel } from "@/modules/order-state";
import type { OrderView } from "@/modules/orders";

export default function OrdersPage() {
