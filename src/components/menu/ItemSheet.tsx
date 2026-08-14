"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { DishArt } from "@/components/art/DishArt";
import { formatMoney } from "@/lib/money";
import type { MenuItem } from "@/modules/types";
import { useSelection } from "./useSelection";

