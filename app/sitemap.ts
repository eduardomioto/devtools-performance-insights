import type { MetadataRoute } from "next";
import { articles } from "@/lib/articles";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/landing`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/articles`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/how-to-record`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/scoring`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/faq`, changeFrequency: "monthly", priority: 0.6 },
  ];
  const articlePages: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${siteUrl}/articles/${a.slug}`,
    changeFrequency: "monthly",
    priority: 0.7,
  }));
  return [...pages, ...articlePages].map((entry) => ({ ...entry, lastModified }));
}
