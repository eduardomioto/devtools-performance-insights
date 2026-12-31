import type { MetadataRoute } from "next";
import { siteDescription } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PerfAnalyzer",
    short_name: "PerfAnalyzer",
    description: siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/favicon_512.ico", sizes: "512x512", type: "image/png" },
      { src: "/logo.png", sizes: "2000x2000", type: "image/png", purpose: "any" },
    ],
  };
}
