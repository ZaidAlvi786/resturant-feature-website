"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export async function api<T = unknown>(url: string, method = "GET", data?: unknown): Promise<T> {
