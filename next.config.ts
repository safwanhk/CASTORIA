import type { NextConfig } from "next";
import { SITE_CSP } from "./src/lib/csp";

/** Sent with everything. /admin gets its own, stricter policy from src/proxy.ts */
const BASE_HEADERS = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), display-capture=(), browsing-topics=()",
  // Vercel would otherwise let every site read these pages
  "Access-Control-Allow-Origin": "https://www.castoria.meme",
};

const list = (headers: Record<string, string>) =>
  Object.entries(headers).map(([key, value]) => ({ key, value }));

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  compress: true,
  // Published content is read from disk when a page is rebuilt
  outputFileTracingIncludes: { "/**": ["./content/*.json"] },
  async headers() {
    return [
      { source: "/:path*", headers: list(BASE_HEADERS) },
      {
        source: "/((?!admin(?:/|$)|api/).*)",
        headers: list({ "Content-Security-Policy": SITE_CSP, "X-Frame-Options": "SAMEORIGIN" }),
      },
      { source: "/admin/:path*", headers: list({ "X-Frame-Options": "DENY" }) },
      {
        source: "/api/:path*",
        headers: list({
          "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
          "Cross-Origin-Resource-Policy": "same-origin",
          "X-Robots-Tag": "noindex",
        }),
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    // /admin and the public site are separate documents, so 404 needs its own
    globalNotFound: true,
    optimizePackageImports: [
      "lucide-react",
      "@react-three/drei",
      "@react-three/fiber",
      "three",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
