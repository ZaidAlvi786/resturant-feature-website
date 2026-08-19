"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useMemo, useState } from "react";
import { DishImage } from "@/components/art/DishArt";
import type { Menu, MenuItem } from "@/modules/types";
import { DishCard } from "./DishCard";
import { ItemSheet } from "./ItemSheet";

