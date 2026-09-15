import type { Metadata } from "next";
import Link from "next/link";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header } from "@/components/site/Header";
import { Loader } from "@/components/site/Loader";
import { Progress } from "@/components/site/Progress";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { clock } from "@/lib/clock";
import { pageTenant } from "@/lib/page";
import { openStatus } from "@/modules/hours";
import { currentTable } from "@/lib/table-session";
import { getSettings } from "@/modules/settings";
import type { Theme } from "@/modules/types";

const fonts = { fraunces: '"Fraunces Variable", serif', bricolage: '"Bricolage Grotesque Variable", sans-serif', inter: '"Inter Variable", sans-serif' };
// Native controls (date pickers, scrollbars) follow the brand background.
