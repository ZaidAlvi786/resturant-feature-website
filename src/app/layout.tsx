import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import type { Viewport } from "next";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
