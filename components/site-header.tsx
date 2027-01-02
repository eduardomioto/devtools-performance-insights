import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/articles", label: "Articles" },
  { href: "/how-to-record", label: "How to record" },
  { href: "/extension", label: "Extension" },
  { href: "/scoring", label: "Scoring" },
  { href: "/faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-sm">
      <nav className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-6 px-6">
        <Link href="/landing" className="flex items-center gap-3">
          <Image
            src="/logo_transparent.svg"
            alt=""
            className="h-6 w-6 brightness-150 grayscale"
            width={24}
            height={24}
            unoptimized
          />
          <span className="text-[15px] font-medium text-foreground">PerfAnalyzer</span>
        </Link>
        <div className="flex items-center gap-6">
          <ul className="hidden items-center gap-6 md:flex">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-neutral-400 transition-colors hover:text-foreground">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/"
            className="flex h-9 items-center rounded-[10px] bg-primary px-4 text-sm font-medium text-primary-foreground transition-[transform,opacity] hover:opacity-90 active:scale-[0.98]"
          >
            Analyze a profile
          </Link>
        </div>
      </nav>
    </header>
  );
}
