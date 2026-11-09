"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client";

export default function SetPasswordPage() {
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("repeat")) return setState({ error: "The passwords don't match." });
    setState({ busy: true });
