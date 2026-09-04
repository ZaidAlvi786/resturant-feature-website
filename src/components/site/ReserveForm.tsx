"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import type { Slot } from "@/modules/reservations";

export function ReserveForm({ today, maxParty }: { today: string; maxParty: number }) {
