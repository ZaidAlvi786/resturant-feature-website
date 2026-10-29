"use client";
import { useState } from "react";
import { Empty, Loading, Title, useAdmin, useAdminData } from "@/components/admin/Shell";
import { api } from "@/lib/client";
import type { StaffMember } from "@/modules/staff";
import type { Role } from "@/modules/types";

export default function StaffPage() {
  const { role, fail } = useAdmin();
  const { data, reload } = useAdminData<StaffMember[]>("/api/admin/staff");
