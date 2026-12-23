import type { NextConfig } from "next";
import { contentPolicy } from "./src/site/lib/csp.ts";
import { legacyRedirects, legacySectionRedirects } from "./src/site/legacy-redirects.ts";
import { basePath, sectionOrigins, type CountrySection } from "./src/site/site-origin.ts";

const nextConfig: NextConfig = {
  // Served under a path of a shared domain (demo.sevenhills.kz:8443/site) when
  // NEXT_PUBLIC_SITE_URL has one; empty at the root of a domain.
  basePath: basePath || undefined,
  // `next start` serves the ordinary build. The container image is built with
  // BUILD_STANDALONE=true, which additionally emits `.next/standalone`.
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  experimental: {
    // Three root layouts — the site, the CMS and the UAE/Czech sections — so an
    // unmatched address needs a 404 of its own (src/app/global-not-found.tsx).
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Fonts, frames of the logo and the media of the first screen are not
  // content-hashed: a changed file gets a new name, so a month of caching is safe.
  async headers() {
    const month = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }];
    const privateHeaders = [
      { key: "Cache-Control", value: "private, no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=()" },
        ],
      },
      // The media handler sends its own sandbox. A matching config header
      // would override it in the standalone server.
      ...(process.env.NODE_ENV === "production" ? [{
        source: "/((?!api/media/).*)",
        headers: [{ key: "Content-Security-Policy", value: contentPolicy() }],
      }] : []),
      ...["/signin", "/admin/:path*", "/ae/admin/:path*", "/cz/admin/:path*", "/api/admin/:path*", "/api/auth", "/api/revalidate", "/api/health"]
        .map((source) => ({ source, headers: privateHeaders })),
      { source: "/fonts/:file", headers: month },
      { source: "/v2/:path*", headers: month },
      { source: "/v5/:path*", headers: month },
      { source: "/v7/:path*", headers: month },
      { source: "/v8/:path*", headers: month },
    ];
  },
  // Old sevenhills.kz addresses (/products/csg/, /services/vds_vps/, /o_kompanii/…).
  async redirects() {
    // A section's own domain first: its old /products/<slug> is not the main site's page.
    const sections = (Object.entries(sectionOrigins) as [CountrySection, string | null][]).flatMap(([section, origin]) =>
      origin ? legacySectionRedirects[section].map((rule) => ({
        ...rule,
        has: [{ type: "host" as const, value: new URL(origin).hostname.replaceAll(".", "\\.") }],
        permanent: true,
      })) : []);
    return [...sections, ...legacyRedirects.map((rule) => ({ ...rule, permanent: true }))];
  },
  devIndicators: { position: "bottom-right" },
  images: {
    // Media served by the CMS goes through /api/media/:id on this origin.
    localPatterns: [
      "/images/**", "/catalog/**", "/ae/platforms/**", "/v7/directions/*", "/api/media/*",
      "/seven-hills-logo.png", "/seven-hills-logo-light.png", "/v8/media/*",
    ].map((path) => ({ pathname: basePath + path, search: "" })),
    maximumRedirects: 0,
    maximumResponseBody: 12 * 1024 * 1024,
    maximumDiskCacheSize: 512 * 1024 * 1024,
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920, 2560],
  },
};

export default nextConfig;
