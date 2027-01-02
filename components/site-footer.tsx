import Link from "next/link";
import { Sponsor } from "@/components/sponsor";
import { articles } from "@/lib/articles";

const product = [
  { href: "/", label: "Analyze a profile" },
  { href: "/how-to-record", label: "How to record a profile" },
  { href: "/extension", label: "Chrome extension" },
  { href: "/scoring", label: "How the score works" },
  { href: "/faq", label: "FAQ" },
  { href: "/privacy", label: "Privacy & open source" },
  { href: "https://github.com/eduardomioto/devtools-performance-insights", label: "GitHub (MIT)", external: true },
];

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <p className="text-[15px] font-medium text-foreground">PerfAnalyzer</p>
          <p className="max-w-xs text-sm leading-6 text-muted-foreground">
            Chrome DevTools profile analysis for WASM, GLB and multi-protocol web applications.
          </p>
        </div>
        <FooterColumn title="Product" links={product} />
        <FooterColumn
          title="Core Web Vitals"
          links={articles
            .filter((a) => a.category === "Core Web Vitals")
            .map((a) => ({ href: `/articles/${a.slug}`, label: a.short }))}
        />
        <FooterColumn
          title="Articles"
          links={[
            ...articles
              .filter((a) => a.category !== "Core Web Vitals")
              .slice(0, 4)
              .map((a) => ({ href: `/articles/${a.slug}`, label: a.short })),
            { href: "/articles", label: "All articles" },
          ]}
        />
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-6 py-6 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} PerfAnalyzer. All rights reserved.</p>
          <Sponsor />
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string; external?: boolean }[];
}) {
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-muted-foreground">{title}</p>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link.href}>
            {link.external ? (
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-neutral-300 transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="text-sm text-neutral-300 transition-colors hover:text-foreground">
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
