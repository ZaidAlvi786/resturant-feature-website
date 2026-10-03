"use client";
import { useState } from "react";
import { Empty, Loading, Title, useAdminData } from "@/components/admin/Shell";
import { formatMoney } from "@/lib/money";

interface Analytics {
