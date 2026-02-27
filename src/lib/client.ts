"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export async function api<T = unknown>(url: string, method = "GET", data?: unknown): Promise<T> {
  const isForm = data instanceof FormData;
  const res = await fetch(url, {
    method,
    headers: data && !isForm ? { "Content-Type": "application/json" } : undefined,
