"use client";
import { useState } from "react";
import { DishImage } from "@/components/art/DishArt";
import { ItemEditor } from "@/components/admin/ItemEditor";
import { Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { formatMoney } from "@/lib/money";
import type { Menu, MenuItem } from "@/modules/types";

export default function MenuAdminPage() {
  const { role, currency } = useAdmin();
  const manage = role === "owner" || role === "manager";
  const { data, reload } = useAdminData<Menu>("/api/admin/menu");
  const { run } = useAction(reload);
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
