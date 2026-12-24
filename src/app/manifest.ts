import type { MetadataRoute } from "next";
import { SITE_NAME } from "../site/lib/page-metadata";
import { withBasePath } from "../site/site-origin";

/** Name, icon and colours for «add to home screen» and the browser's own UI. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "Seven Hills",
    description: "Цифровые системы для организаций Казахстана: 1С, веб-системы, AI, безопасность, инфраструктура и поставки.",
    start_url: withBasePath("/"),
    display: "browser",
    background_color: "#d7ebed",
    theme_color: "#d7ebed",
    icons: [{ src: withBasePath("/icon.png"), sizes: "512x512", type: "image/png" }],
  };
}
