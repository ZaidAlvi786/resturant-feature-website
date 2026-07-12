"use client";
import { useState } from "react";
import { DishArt } from "@/components/art/DishArt";
import { api } from "@/lib/client";
import type { Category, MenuItem } from "@/modules/types";
import { Title, useAction, useAdmin } from "./Shell";

const toMinor = (v: string) => Math.round(Number(v || 0) * 100);
