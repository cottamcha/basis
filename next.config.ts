import type { NextConfig } from "next";
const config: NextConfig = {
  env: {
    NEXT_PUBLIC_PRODUCTION_HOST:
      process.env.VERCEL_PROJECT_PRODUCTION_URL || "",
    NEXT_PUBLIC_RELEASE:
      process.env.NEXT_PUBLIC_RELEASE || Date.now().toString(),
  },
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path((?!embed/).*)",
        headers: Object.entries({
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
          "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
          "Content-Security-Policy":
            "base-uri 'self'; object-src 'none'; frame-ancestors 'none'",
        }).map(([key, value]) => ({ key, value })),
      },
      {
        source: "/embed/:id",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value: "base-uri 'self'; object-src 'none'; frame-ancestors *",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};
export default config;
