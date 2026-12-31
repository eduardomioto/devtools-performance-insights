import { articles, getArticle } from "@/lib/articles";
import { renderOgImage } from "@/lib/og";

// Stable URL (/articles/<slug>/og.png) so the same address can be used in
// openGraph, twitter and the TechArticle JSON-LD.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return new Response("Not found", { status: 404 });
  return renderOgImage({
    eyebrow: `Articles · ${article.category}`,
    title: article.title,
    footer: article.thresholds ? `Good ≤ ${article.thresholds.good} · poor > ${article.thresholds.poor}` : undefined,
  });
}
