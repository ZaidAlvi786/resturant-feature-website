"use client";
import { useState } from "react";
import { DishArt } from "@/components/art/DishArt";
import { api } from "@/lib/client";
import type { Category, MenuItem } from "@/modules/types";
import { Title, useAction, useAdmin } from "./Shell";

const toMinor = (v: string) => Math.round(Number(v || 0) * 100);
const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
const artChoices = ["pizza|sauce:tomato|cheese:mozzarella", "ramen|noodle:ramen|broth:shoyu", "salad|top:tomato", "bread", "gyoza", "dessert", "drink|#e9c94a", "plate"];

/** Option lines are "Name, price, layer" so a whole group can be edited as text. */
