"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { where } from "@/components/admin/OrderCard";
import { Loading, Title, useAction, useAdmin, useAdminData } from "@/components/admin/Shell";
import { allowedNext } from "@/modules/order-state";
import type { OrderView } from "@/modules/orders";
import type { OrderStatus } from "@/modules/types";

const columns: { title: string; statuses: OrderStatus[]; tone: string }[] = [
  { title: "Incoming", statuses: ["pending"], tone: "border-amber-500" },
  { title: "To cook", statuses: ["confirmed"], tone: "border-sky-500" },
