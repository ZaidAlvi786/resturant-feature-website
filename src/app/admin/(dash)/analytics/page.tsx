"use client";
import { useState } from "react";
import { Empty, Loading, Title, useAdminData } from "@/components/admin/Shell";
import { formatMoney } from "@/lib/money";

interface Analytics {
  currency: string; revenue: number; orders: number; average: number;
  daily: { day: string; orders: number; revenue: number }[];
  dishes: { name: string; quantity: number; revenue: number }[];
  categories: { name: string; revenue: number }[];
}

