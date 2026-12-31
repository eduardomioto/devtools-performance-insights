import type { Metadata } from "next";
import { siteName, siteUrl } from "@/lib/site";

export const siteDescription =
  "Analyze Chrome DevTools performance profiles in your browser: WASM compile times, GLB model weight, HTTP/1.1 to HTTP/3 and every domain the page touched.";

export const organizationId = `${siteUrl}/#organization`;
export const websiteId = `${siteUrl}/#website`;

interface PageMetaInput {
  /** Page title without the site suffix; the root layout template adds it */
  title: string;
  description: string;
  /** Path starting with "/" */
  path: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  /** Use the title as is, without the "· PerfAnalyzer" template */
  absoluteTitle?: boolean;
  /** Absolute or root-relative image; defaults to the file-based opengraph-image */
  image?: { url: string; alt: string };
}

/**
 * Builds complete metadata for a page. Next.js does not deep-merge openGraph or
 * twitter from the root layout, so every page has to set them itself or it
 * inherits the home page's title, description and URL.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  publishedTime,
  modifiedTime,
  section,
  image,
  absoluteTitle = false,
}: PageMetaInput): Metadata {
  const socialTitle = title;
  // Pages that set openGraph lose the root file-based image, so always pass one.
  const img = image ?? { url: "/opengraph-image", alt: `${siteName}, Chrome DevTools performance profile analyzer` };
  const images = [{ url: img.url, width: 1200, height: 630, alt: img.alt }];
  const url = `${siteUrl}${path === "/" ? "/" : path}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: socialTitle,
      description,
      url,
      siteName,
      locale: "en_US",
      type,
      images,
      ...(type === "article" ? { publishedTime, modifiedTime, section, authors: [siteName] } : {}),
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, images },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": organizationId,
  name: siteName,
  url: `${siteUrl}/`,
  logo: { "@type": "ImageObject", url: `${siteUrl}/logo.png`, width: 2000, height: 2000 },
  sameAs: ["https://github.com/eduardomioto/devtools-performance-insights"],
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": websiteId,
  name: siteName,
  url: `${siteUrl}/`,
  description: siteDescription,
  inLanguage: "en",
  publisher: { "@id": organizationId },
};

export const webApplicationJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: siteName,
  url: `${siteUrl}/`,
  description: siteDescription,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires a modern web browser with JavaScript",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  license: "https://opensource.org/licenses/MIT",
  publisher: { "@id": organizationId },
};
