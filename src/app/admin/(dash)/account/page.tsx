"use client";
import { useState } from "react";
import { Title, useAdmin } from "@/components/admin/Shell";
import { api } from "@/lib/client";

export default function AccountPage() {
  const { fail } = useAdmin();
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
