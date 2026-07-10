"use client";
import { dayNames, type Schedule } from "@/modules/hours";

const emptyWeek = (): Schedule => dayNames.map(() => [{ open: "12:00", close: "22:00" }]);

export function HoursEditor({ value, onChange }: { value: Schedule | null; onChange(next: Schedule | null): void }) {
  if (!value)
    return (
