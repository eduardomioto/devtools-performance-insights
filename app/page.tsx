import { Analyzer } from "@/components/analyzer";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata, siteDescription, webApplicationJsonLd } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "PerfAnalyzer · Chrome DevTools performance profile analyzer",
  absoluteTitle: true,
  description: siteDescription,
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <JsonLd data={webApplicationJsonLd} />
      <Analyzer />
    </>
  );
}
