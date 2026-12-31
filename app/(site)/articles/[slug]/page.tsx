import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { articles, articlesPublished, getArticle } from "@/lib/articles";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, organizationId, pageMetadata, websiteId } from "@/lib/seo";
import { InlineCode } from "@/components/inline-code";
import { ThresholdBar } from "@/components/threshold-bar";
import { siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  return pageMetadata({
    title: article.title,
    description: article.description,
    path: `/articles/${article.slug}`,
    type: "article",
    publishedTime: articlesPublished,
    modifiedTime: articlesPublished,
    section: article.category,
    image: { url: `/articles/${article.slug}/og.png`, alt: article.title },
  });
}

function anchor(heading: string) {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const index = articles.findIndex((a) => a.slug === article.slug);
  const prev = articles[index - 1];
  const next = articles[index + 1];
  const related = article.related.map(getArticle).filter((a): a is NonNullable<typeof a> => Boolean(a));

  const url = `${siteUrl}/articles/${article.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${url}#article`,
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: { "@type": "ImageObject", url: `${url}/og.png`, width: 1200, height: 630 },
    datePublished: articlesPublished,
    dateModified: articlesPublished,
    inLanguage: "en",
    articleSection: article.category,
    about: { "@type": "Thing", name: article.title },
    author: { "@id": organizationId },
    publisher: { "@id": organizationId },
    isPartOf: { "@id": websiteId },
  };
  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Articles", path: "/articles" },
    { name: article.title, path: `/articles/${article.slug}` },
  ]);

  return (
    <article className="mx-auto max-w-[1280px] px-6 py-16 sm:py-20">
      <JsonLd data={[jsonLd, breadcrumbs]} />

      <nav aria-label="Breadcrumb" className="num mb-10 flex items-center gap-2 text-xs text-muted-foreground">
        <Link href="/articles" className="transition-colors hover:text-foreground">
          Articles
        </Link>
        <span aria-hidden>/</span>
        <span>{article.category}</span>
        <span aria-hidden>·</span>
        <time dateTime={articlesPublished}>
          {new Date(articlesPublished).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          })}
        </time>
      </nav>

      <header className="mb-12 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end lg:gap-16">
        <div className="space-y-5">
          <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.03em] sm:text-[56px]">{article.title}</h1>
          <p className="max-w-[40rem] text-lg leading-8 text-neutral-300">{article.lead}</p>
        </div>
        {article.thresholds && <ThresholdBar short={article.short} thresholds={article.thresholds} />}
      </header>

      <div className="grid gap-12 border-t pt-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-8">
            <div className="space-y-3">
              <p className="text-[13px] text-muted-foreground">On this page</p>
              <ul className="space-y-2">
                {article.sections.map((s) => (
                  <li key={s.heading}>
                    <a
                      href={`#${anchor(s.heading)}`}
                      className="text-sm text-neutral-400 transition-colors hover:text-foreground"
                    >
                      {s.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/"
              className="flex h-10 items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
            >
              Analyze a profile
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        </aside>

        <div className="max-w-[68ch] space-y-12">
          {article.sections.map((section) => (
            <section key={section.heading} id={anchor(section.heading)} className="scroll-mt-24 space-y-4">
              <h2 className="text-2xl font-medium tracking-[-0.01em] text-foreground">{section.heading}</h2>
              {section.paragraphs?.map((p, i) => (
                <p key={i} className="text-[16px] leading-7 text-neutral-300">
                  <InlineCode text={p} />
                </p>
              ))}
              {section.list && (
                <ul className="space-y-3">
                  {section.list.map((item, i) => (
                    <li key={i} className="flex gap-4 text-[16px] leading-7 text-neutral-300">
                      <span className="num w-6 flex-shrink-0 pt-px text-xs leading-7 text-muted-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>
                        <InlineCode text={item} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className="flex flex-col gap-4 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-[15px] font-medium text-foreground">See it in your own profile</p>
              <p className="text-sm text-neutral-400">
                Drop a DevTools performance profile, it is analyzed in your browser
              </p>
            </div>
            <Link
              href="/"
              className="flex h-10 flex-shrink-0 items-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
            >
              Analyze a profile
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 border-t pt-10" aria-labelledby="related">
          <h2 id="related" className="mb-6 text-[15px] font-medium text-foreground">
            Related metrics
          </h2>
          <div className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/articles/${r.slug}`}
                className="space-y-2 bg-card p-5 transition-colors hover:bg-[#101012]"
              >
                <span className="num block text-xs text-signal">{r.short}</span>
                <span className="block text-[15px] font-medium text-foreground">{r.title}</span>
                <span className="block text-sm leading-5 text-neutral-400">{r.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <nav className="mt-10 flex justify-between gap-4 border-t pt-6 text-sm" aria-label="Article navigation">
        {prev ? (
          <Link
            href={`/articles/${prev.slug}`}
            className="flex items-center gap-2 text-neutral-400 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/articles/${next.slug}`}
            className="flex items-center gap-2 text-right text-neutral-400 hover:text-foreground"
          >
            {next.title}
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        )}
      </nav>
    </article>
  );
}
