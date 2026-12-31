import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { articles, articleCategories } from "@/lib/articles";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Web performance metrics explained",
  description:
    "One article per performance metric: Core Web Vitals, loading, main-thread and resource metrics, with thresholds and how to read each one in a Chrome DevTools profile.",
  path: "/articles",
});

export default function ArticlesPage() {
  const collection = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Web performance metrics explained",
    url: `${siteUrl}/articles`,
    inLanguage: "en",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: articles.length,
      itemListElement: articles.map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${siteUrl}/articles/${a.slug}`,
        name: a.title,
      })),
    },
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-16 sm:py-24">
      <JsonLd
        data={[
          collection,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Articles", path: "/articles" },
          ]),
        ]}
      />
      <header className="mb-16 max-w-2xl space-y-5">
        <p className="num text-xs text-muted-foreground">Articles · {articles.length} metrics</p>
        <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.03em] sm:text-[56px]">
          Every performance metric, one at a time
        </h1>
        <p className="text-lg leading-7 text-neutral-400">
          What each metric measures, the thresholds that matter, where to find it in a Chrome DevTools profile and how
          to improve it.
        </p>
      </header>

      <div className="space-y-14">
        {articleCategories.map((category) => {
          const items = articles.filter((a) => a.category === category);
          return (
            <section key={category} aria-labelledby={`cat-${category}`}>
              <div className="mb-4 flex items-baseline justify-between border-b pb-3">
                <h2 id={`cat-${category}`} className="text-[15px] font-medium text-foreground">
                  {category}
                </h2>
                <span className="num text-xs text-muted-foreground">{items.length}</span>
              </div>
              <ul className="divide-y">
                {items.map((article) => (
                  <li key={article.slug}>
                    <Link
                      href={`/articles/${article.slug}`}
                      className="group grid grid-cols-[96px_1fr_auto] items-center gap-6 py-5 transition-colors hover:bg-white/[0.02] sm:grid-cols-[140px_1fr_120px_auto]"
                    >
                      <span className="num pl-2 text-sm text-signal">{article.short}</span>
                      <span className="space-y-1">
                        <span className="block text-[15px] font-medium text-foreground">{article.title}</span>
                        <span className="block text-sm leading-5 text-neutral-400">{article.description}</span>
                      </span>
                      <span className="num hidden text-right text-xs text-muted-foreground sm:block">
                        {article.thresholds ? `good ≤ ${article.thresholds.good}` : ""}
                      </span>
                      <ArrowRight
                        className="mr-2 h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground"
                        strokeWidth={1.5}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
