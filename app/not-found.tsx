import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center gap-6 px-6 py-24">
        <p className="num text-xs text-muted-foreground">404 · 0 ms</p>
        <h1 className="text-4xl font-medium tracking-[-0.03em] sm:text-[56px]">This page could not be found</h1>
        <p className="max-w-xl text-lg leading-7 text-neutral-400">
          The link may be old or mistyped. The analyzer and the articles are one click away.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="flex h-12 items-center rounded-[10px] bg-primary px-5 text-[15px] font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
          >
            Analyze a profile
          </Link>
          <Link
            href="/articles"
            className="flex h-12 items-center rounded-[10px] border bg-secondary px-5 text-[15px] text-foreground transition-colors hover:bg-accent"
          >
            Browse the articles
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
