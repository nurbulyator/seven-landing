import type { MetadataRoute } from "next";
import { siteOrigin, withBasePath } from "../site/site-origin";

export default function robots(): MetadataRoute.Robots {
  return {
    // /api/health runs a database query, so keep crawlers off it.
    rules: {
      userAgent: "*",
      allow: withBasePath("/"),
      disallow: ["/admin", "/ae/admin", "/cz/admin", "/api/admin", "/signin", "/api/auth", "/api/health"].map(withBasePath),
    },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
