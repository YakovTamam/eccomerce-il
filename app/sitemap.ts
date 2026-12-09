import type { MetadataRoute } from "next";
import { platformSitemap } from "@/lib/seo/platform";

// Platform (marketing) site only. Store hosts are rewritten to their own sitemap by the proxy;
// on app.<root> /sitemap.xml rewrites into /_dashboard and 404s.
export default function sitemap(): MetadataRoute.Sitemap {
  return platformSitemap();
}
