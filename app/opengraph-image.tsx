import { ogSize, renderOgImage } from "@/lib/og";

export const alt = "PerfAnalyzer, Chrome DevTools performance profile analyzer";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    eyebrow: "Chrome DevTools · Performance",
    title: "Find what slows your page down",
    footer: "WASM, GLB and HTTP/1.1 to HTTP/3 analysis, in your browser",
  });
}
