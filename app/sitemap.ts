import type { MetadataRoute } from "next";
import { articles, articlesPublished } from "@/lib/articles";
import { siteUrl } from "@/lib/site";

/**
 * Explicit content revision dates (ISO 8601). Update a page's date only when its
 * content meaningfully changes so search engines can trust `<lastmod>` instead of
 * seeing every URL stamped with the build timestamp.
 */
const PAGE_LAST_MODIFIED: Record<string, string> = {
  "/": "2026-12-31",
  "/landing": "2026-12-31",
  "/articles": articlesPublished,
  "/how-to-record": "2026-12-31",
  "/scoring": "2026-12-31",
  "/faq": "2026-12-31",
  "/privacy": "2027-01-01",
  "/extension": "2027-01-02",
};

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = Object.entries(PAGE_LAST_MODIFIED).map(([path, lastModified]) => ({
    url: `${siteUrl}${path}`,
    lastModified,
  }));

  const articlePages: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${siteUrl}/articles/${article.slug}`,
    lastModified: articlesPublished,
  }));

  return [...pages, ...articlePages];
}
