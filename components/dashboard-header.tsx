import Image from "next/image";
import Link from "next/link";
import { siteName } from "@/lib/site";
import type { ComplexPerformanceData } from "@/types/profiling-type";

interface DashboardHeaderProps {
  performanceData: ComplexPerformanceData | null;
}

export function DashboardHeader({ performanceData }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-sm">
      <div
        className={`mx-auto flex h-14 items-center justify-between gap-4 px-4 sm:px-8 ${performanceData ? "" : "max-w-[1440px]"}`}
      >
        <Link href="/landing" className="flex items-center gap-3">
          <Image
            src="/logo_transparent.svg"
            alt=""
            className="h-6 w-6 brightness-150 grayscale"
            width={24}
            height={24}
            unoptimized
          />
          <span className="text-[15px] font-medium text-foreground">{siteName}</span>
        </Link>

        <div className="flex items-center gap-6">
          {performanceData ? (
            <div className="num hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden />
              <span>
                {performanceData.networkRequests?.length || 0} requests · {performanceData.domains?.length || 0} domains
              </span>
            </div>
          ) : (
            <span className="num hidden text-xs text-muted-foreground lg:block">Chrome DevTools · Performance</span>
          )}
          <nav className="flex items-center gap-5 text-[13px]">
            <Link href="/articles" className="text-neutral-400 transition-colors hover:text-foreground">
              Articles
            </Link>
            <Link
              href="/how-to-record"
              className="hidden text-neutral-400 transition-colors hover:text-foreground sm:block"
            >
              How to record
            </Link>
            <Link href="/scoring" className="hidden text-neutral-400 transition-colors hover:text-foreground md:block">
              Scoring
            </Link>
            <Link href="/faq" className="hidden text-neutral-400 transition-colors hover:text-foreground md:block">
              FAQ
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
