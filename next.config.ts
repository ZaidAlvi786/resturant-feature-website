import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
/** Only our own code, plus Supabase for live updates. Next.js needs inline scripts without per-request nonces. */
const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${dev ? " ws:" : ""}`,
  "font-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  // Dish photos are resized to the size they are shown at, in modern formats.
  images: { formats: ["image/avif", "image/webp"], localPatterns: [{ pathname: "/demo/**" }], minimumCacheTTL: 60 * 60 * 24 * 7 },
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  // DEV_ORIGINS adds this computer's network address (in .env.local), for testing table QR codes on a phone.
  allowedDevOrigins: ["*.localhost", ...(process.env.DEV_ORIGINS?.split(",") ?? [])],
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  async headers() {
    const keep = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return [
      ...["/layers/:path*", "/ingredients/:path*", "/demo/:path*"].map((source) => ({ source, headers: keep })),
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Browsers that have visited once refuse plain HTTP from then on.
          ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]),
        ],
      },
    ];
  },
};
export default config;
