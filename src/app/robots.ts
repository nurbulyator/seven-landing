import type { MetadataRoute } from "next";
import { siteOrigin, withBasePath } from "../site/site-origin";

export default function robots(): MetadataRoute.Robots {
  return {
    // Keep discovery of internal endpoints out of the crawler policy.
    rules: {
      userAgent: "*",
      allow: ["/", "/api/media/"].map(withBasePath),
      disallow: withBasePath("/api/"),
    },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
